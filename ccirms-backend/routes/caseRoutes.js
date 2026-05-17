const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET /api/case/heatmap — crime location data for heatmap
router.get('/heatmap', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT f.fir_id, f.crime_type, f.crime_location, f.fir_date, f.latitude, f.longitude,
             CASE
               WHEN jd.verdict IS NOT NULL THEN 'closed'
               WHEN cs.chargesheet_id IS NOT NULL THEN 'chargesheet-filed'
               ELSE 'pending'
             END AS status
      FROM fir f
      LEFT JOIN chargesheet cs ON f.fir_id = cs.fir_id
      LEFT JOIN court_case cc ON f.fir_id = cc.fir_id
      LEFT JOIN judgement jd ON cc.case_id = jd.case_id
      WHERE f.is_deleted = 0
      ORDER BY f.fir_date DESC
    `);
    res.json(rows.map(r => ({
      id: r.fir_id,
      crimeType: r.crime_type,
      location: r.crime_location,
      date: r.fir_date,
      lat: r.latitude ? parseFloat(r.latitude) : null,
      lng: r.longitude ? parseFloat(r.longitude) : null,
      status: r.status,
    })));
  } catch (err) {
    console.error('Heatmap error:', err);
    res.status(500).json({ message: 'Failed to fetch heatmap data' });
  }
});

// GET /api/case — list all court cases
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT cc.case_id, cc.filing_date, cc.case_type, cc.case_status, cc.fir_id, cc.created_at,
             c.court_name, c.location AS court_location,
             CONCAT(j.first_name,' ',j.last_name) AS judge,
             GROUP_CONCAT(DISTINCT CONCAT(v.first_name,' ',v.last_name) SEPARATOR ', ') AS petitioner,
             GROUP_CONCAT(DISTINCT CONCAT(a.first_name,' ',a.last_name) SEPARATOR ', ') AS respondent,
             (SELECT COUNT(*) FROM hearing h WHERE h.case_id = cc.case_id AND h.is_deleted = 0) AS hearing_count,
             (SELECT MAX(h2.hearing_date) FROM hearing h2 WHERE h2.case_id = cc.case_id AND h2.is_deleted = 0) AS latest_hearing,
             (SELECT MIN(h3.hearing_date) FROM hearing h3 WHERE h3.case_id = cc.case_id AND h3.is_deleted = 0 AND h3.hearing_date >= CURDATE()) AS next_hearing
      FROM court_case cc
      LEFT JOIN court c ON cc.court_id = c.court_id
      LEFT JOIN judge j ON cc.judge_id = j.judge_id
      LEFT JOIN fir f ON cc.fir_id = f.fir_id
      LEFT JOIN fir_victim fv ON f.fir_id = fv.fir_id
      LEFT JOIN victim v ON fv.victim_id = v.victim_id
      LEFT JOIN fir_accused fa ON f.fir_id = fa.fir_id
      LEFT JOIN accused a ON fa.accused_id = a.accused_id
      WHERE cc.is_deleted = 0
      GROUP BY cc.case_id
      ORDER BY cc.created_at DESC, cc.case_id DESC
    `);

    const mapped = rows.map(r => ({
      id: String(r.case_id),
      cnr: `MHPU${String(r.case_id).padStart(8,'0')}`,
      type: r.case_type,
      parties: `${r.petitioner || 'State'} vs. ${r.respondent || 'Unknown'}`,
      judge: r.judge || 'Unassigned',
      status: r.case_status,
      courtName: r.court_name,
      filingDate: r.filing_date,
      createdAt: r.created_at,
      firId: r.fir_id,
      hearingCount: r.hearing_count || 0,
      latestHearing: r.latest_hearing ? new Date(r.latest_hearing).toISOString().split('T')[0] : null,
      nextHearing: r.next_hearing ? new Date(r.next_hearing).toISOString().split('T')[0] : null,
    }));

    res.json(mapped);
  } catch (err) {
    console.error('Case list error:', err);
    res.status(500).json({ message: 'Failed to fetch cases' });
  }
});

// GET /api/case/:id
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT cc.*, c.court_name, CONCAT(j.first_name,' ',j.last_name) AS judge_name,
             j.designation
      FROM court_case cc
      LEFT JOIN court c ON cc.court_id = c.court_id
      LEFT JOIN judge j ON cc.judge_id = j.judge_id
      WHERE cc.case_id = ? AND cc.is_deleted = 0
    `, [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Case not found' });
    const r = rows[0];
    res.json({
      id: String(r.case_id),
      cnr: `MHPU${String(r.case_id).padStart(8,'0')}`,
      type: r.case_type,
      status: r.case_status,
      judge: r.judge_name,
      courtName: r.court_name,
      firId: r.fir_id,
      filingDate: r.filing_date,
    });
  } catch (err) {
    console.error('Case detail error:', err);
    res.status(500).json({ message: 'Failed to fetch case' });
  }
});

// PATCH /api/case/:id/status
router.patch('/:id/status', async (req, res) => {
  try {
    await db.query('UPDATE court_case SET case_status = ? WHERE case_id = ?', [req.body.status, req.params.id]);
    res.json({ message: 'Status updated' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update status' });
  }
});

// POST /api/case — register a new court case
router.post('/', async (req, res) => {
  try {
    const { firId, caseType, courtId, judgeId } = req.body;

    if (!firId || !caseType) {
      return res.status(400).json({ message: 'FIR ID and Case Type are required.' });
    }

    // Check FIR exists and has a chargesheet
    const [firCheck] = await db.query(
      'SELECT f.fir_id FROM fir f JOIN chargesheet cs ON f.fir_id = cs.fir_id WHERE f.fir_id = ? AND f.is_deleted = 0',
      [firId]
    );
    if (!firCheck.length) {
      return res.status(400).json({ message: 'FIR not found or chargesheet not filed yet.' });
    }

    // Check if case already exists for this FIR
    const [existingCase] = await db.query(
      'SELECT case_id FROM court_case WHERE fir_id = ? AND is_deleted = 0',
      [firId]
    );
    if (existingCase.length) {
      return res.status(409).json({ message: `Case already registered for this FIR (Case ID: ${existingCase[0].case_id}).` });
    }

    const [result] = await db.query(
      'INSERT INTO court_case (filing_date, case_type, case_status, fir_id, court_id, judge_id) VALUES (NOW(), ?, ?, ?, ?, ?)',
      [caseType, 'Pending', firId, courtId || null, judgeId || null]
    );

    res.status(201).json({
      caseId: result.insertId,
      cnr: `MHPU${String(result.insertId).padStart(8, '0')}`,
      message: 'Case registered successfully.',
    });
  } catch (err) {
    console.error('Create case error:', err);
    res.status(500).json({ message: 'Failed to register case.' });
  }
});

module.exports = router;
