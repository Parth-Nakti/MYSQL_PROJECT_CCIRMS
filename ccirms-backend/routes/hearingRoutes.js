const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET /api/hearing — all hearings with case/court/judge/parties info
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT h.hearing_id, h.hearing_date, h.hearing_type, h.remarks, h.case_id,
             cc.case_type, cc.case_status,
             c.court_name, c.location AS court_location,
             CONCAT(j.first_name,' ',j.last_name) AS judge_name,
             GROUP_CONCAT(DISTINCT CONCAT(v.first_name,' ',v.last_name) SEPARATOR ', ') AS complainant,
             GROUP_CONCAT(DISTINCT CONCAT(a.first_name,' ',a.last_name) SEPARATOR ', ') AS accused
      FROM hearing h
      LEFT JOIN court_case cc ON h.case_id = cc.case_id
      LEFT JOIN court c ON cc.court_id = c.court_id
      LEFT JOIN judge j ON cc.judge_id = j.judge_id
      LEFT JOIN fir f ON cc.fir_id = f.fir_id
      LEFT JOIN fir_victim fv ON f.fir_id = fv.fir_id
      LEFT JOIN victim v ON fv.victim_id = v.victim_id
      LEFT JOIN fir_accused fa ON f.fir_id = fa.fir_id
      LEFT JOIN accused a ON fa.accused_id = a.accused_id
      WHERE h.is_deleted = 0
      GROUP BY h.hearing_id
      ORDER BY h.hearing_date DESC
    `);

    const mapped = rows.map(r => ({
      hearing_id: r.hearing_id,
      hearing_date: r.hearing_date ? new Date(r.hearing_date).toISOString().split('T')[0] : null,
      hearing_type: r.hearing_type,
      remarks: r.remarks,
      case_id: `CC-${r.case_id}`,
      raw_case_id: r.case_id,
      case_type: r.case_type,
      case_status: r.case_status,
      court_name: r.court_name,
      court_location: r.court_location,
      judge_name: r.judge_name,
      complainant: r.complainant || 'State',
      accused: r.accused || 'Unknown',
      parties: `${r.complainant || 'State'} vs. ${r.accused || 'Unknown'}`,
    }));

    res.json(mapped);
  } catch (err) {
    console.error('Hearing list error:', err);
    res.status(500).json({ message: 'Failed to fetch hearings' });
  }
});

// GET /api/hearing/case/:caseId
router.get('/case/:caseId', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM hearing WHERE case_id = ? AND is_deleted = 0 ORDER BY hearing_date DESC',
      [req.params.caseId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch hearings for case' });
  }
});

// POST /api/hearing — schedule new hearing
router.post('/', async (req, res) => {
  try {
    const { case_id, hearing_date, hearing_type, remarks } = req.body;
    const [result] = await db.query(
      'INSERT INTO hearing (hearing_date, hearing_type, remarks, case_id) VALUES (?, ?, ?, ?)',
      [hearing_date, hearing_type, remarks, case_id]
    );
    res.status(201).json({ hearingId: result.insertId, message: 'Hearing scheduled' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to schedule hearing' });
  }
});

// PUT /api/hearing/:id
router.put('/:id', async (req, res) => {
  try {
    const { hearing_date, hearing_type, remarks } = req.body;
    await db.query(
      'UPDATE hearing SET hearing_date = ?, hearing_type = ?, remarks = ? WHERE hearing_id = ?',
      [hearing_date, hearing_type, remarks, req.params.id]
    );
    res.json({ message: 'Hearing updated' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update hearing' });
  }
});

module.exports = router;
