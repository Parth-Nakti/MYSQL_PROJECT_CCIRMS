const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET /api/fir — list all FIRs with victim/accused/station info
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT f.fir_id, f.fir_date, f.description, f.crime_type, f.crime_date,
             f.crime_location, f.station_id,
             ps.station_name,
             GROUP_CONCAT(DISTINCT CONCAT(v.first_name,' ',v.last_name) SEPARATOR ', ') AS complainant,
             GROUP_CONCAT(DISTINCT CONCAT(a.first_name,' ',a.last_name) SEPARATOR ', ') AS accused,
             MAX(CONCAT(o.first_name,' ',o.last_name)) AS officer,
             MAX(o.officer_rank) AS officer_rank,
             CASE
               WHEN MAX(j.verdict) IS NOT NULL THEN 'closed'
               WHEN MAX(cs.chargesheet_id) IS NOT NULL THEN 'chargesheet-filed'
               WHEN MAX(cc.case_id) IS NOT NULL THEN 'active'
               ELSE 'pending'
             END AS status
      FROM fir f
      LEFT JOIN police_station ps ON f.station_id = ps.station_id
      LEFT JOIN fir_victim fv ON f.fir_id = fv.fir_id
      LEFT JOIN victim v ON fv.victim_id = v.victim_id
      LEFT JOIN fir_accused fa ON f.fir_id = fa.fir_id
      LEFT JOIN accused a ON fa.accused_id = a.accused_id
      LEFT JOIN chargesheet cs ON f.fir_id = cs.fir_id
      LEFT JOIN officer o ON cs.officer_id = o.officer_id
      LEFT JOIN court_case cc ON f.fir_id = cc.fir_id
      LEFT JOIN judgement j ON cc.case_id = j.case_id
      WHERE f.is_deleted = 0
      GROUP BY f.fir_id
      ORDER BY f.fir_date DESC
    `);

    const mapped = rows.map(r => ({
      id: String(r.fir_id),
      firNumber: `FIR/${new Date(r.fir_date).getFullYear()}/${String(r.fir_id).padStart(6,'0')}`,
      date: new Date(r.fir_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      crimeType: r.crime_type,
      complainant: r.complainant || 'Unknown',
      accused: r.accused || 'Unknown',
      officer: r.officer || 'Unassigned',
      officerRank: r.officer_rank || '',
      status: r.status,
      description: r.description,
      crimeLocation: r.crime_location,
      stationName: r.station_name,
    }));

    res.json(mapped);
  } catch (err) {
    console.error('FIR list error:', err);
    res.status(500).json({ message: 'Failed to fetch FIRs' });
  }
});

// GET /api/fir/:id — single FIR with full details
router.get('/:id', async (req, res) => {
  try {
    const [firs] = await db.query(`
      SELECT f.*, ps.station_name
      FROM fir f
      LEFT JOIN police_station ps ON f.station_id = ps.station_id
      WHERE f.fir_id = ? AND f.is_deleted = 0
    `, [req.params.id]);

    if (!firs.length) return res.status(404).json({ message: 'FIR not found' });
    const fir = firs[0];

    // Victims
    const [victims] = await db.query(`
      SELECT v.*, vc.contact_no
      FROM fir_victim fv
      JOIN victim v ON fv.victim_id = v.victim_id
      LEFT JOIN victim_contact vc ON v.victim_id = vc.victim_id
      WHERE fv.fir_id = ?
    `, [req.params.id]);

    // Accused
    const [accused] = await db.query(`
      SELECT a.*
      FROM fir_accused fa
      JOIN accused a ON fa.accused_id = a.accused_id
      WHERE fa.fir_id = ?
    `, [req.params.id]);

    // Chargesheet
    const [chargesheets] = await db.query(`
      SELECT cs.*, CONCAT(o.first_name,' ',o.last_name) AS officer_name, o.officer_rank
      FROM chargesheet cs
      LEFT JOIN officer o ON cs.officer_id = o.officer_id
      WHERE cs.fir_id = ?
    `, [req.params.id]);

    // Court case & judgement
    const [cases] = await db.query(`
      SELECT cc.*, c.court_name, CONCAT(j.first_name,' ',j.last_name) AS judge_name,
             jd.verdict, jd.punishment, jd.judgement_date
      FROM court_case cc
      LEFT JOIN court c ON cc.court_id = c.court_id
      LEFT JOIN judge j ON cc.judge_id = j.judge_id
      LEFT JOIN judgement jd ON cc.case_id = jd.case_id
      WHERE cc.fir_id = ?
    `, [req.params.id]);

    let status = 'pending';
    if (cases.length && cases[0].verdict) status = 'closed';
    else if (chargesheets.length) status = 'chargesheet-filed';
    else if (cases.length) status = 'active';

    res.json({
      firNumber: `FIR/${new Date(fir.fir_date).getFullYear()}/${String(fir.fir_id).padStart(6,'0')}`,
      dateFiled: new Date(fir.fir_date).toLocaleString('en-IN'),
      status,
      crimeType: fir.crime_type,
      description: fir.description,
      stationName: fir.station_name,
      complainant: victims.length ? {
        name: `${victims[0].first_name} ${victims[0].last_name}`,
        phone: victims[0].contact_no || 'N/A',
        address: victims[0].address || 'N/A',
      } : { name: 'Unknown', phone: 'N/A', address: 'N/A' },
      incidentDetails: {
        date: new Date(fir.crime_date).toLocaleString('en-IN'),
        location: fir.crime_location,
        narrative: fir.description,
      },
      investigatingOfficer: chargesheets.length
        ? `${chargesheets[0].officer_name} (${chargesheets[0].officer_rank})`
        : 'Not assigned',
      accused: accused.map(a => ({
        id: String(a.accused_id),
        name: `${a.first_name} ${a.last_name}`,
        status: 'Identified',
        description: `${a.gender}, Age ${a.age}, ${a.address}`,
      })),
      evidence: chargesheets.map(cs => ({
        id: `CS-${cs.chargesheet_id}`,
        type: 'Chargesheet',
        description: cs.charges_description,
        date: new Date(cs.filing_date).toLocaleDateString('en-IN'),
      })),
      courtCase: cases.length ? cases[0] : null,
    });
  } catch (err) {
    console.error('FIR detail error:', err);
    res.status(500).json({ message: 'Failed to fetch FIR details' });
  }
});

// POST /api/fir — create new FIR with victim + accused
router.post('/', async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { crimeType, crimeDate, crimeLocation, description, stationId,
            complainantFirst, complainantLast, complainantPhone, complainantAddress, complainantGender,
            accusedFirst, accusedLast, accusedAge, accusedGender, accusedAddress } = req.body;

    // 1. Create FIR
    const [firResult] = await conn.query(
      'INSERT INTO fir (fir_date, description, crime_type, crime_date, crime_location, station_id) VALUES (NOW(), ?, ?, ?, ?, ?)',
      [description, crimeType || 'General', crimeDate || new Date(), crimeLocation, stationId || 1]
    );
    const firId = firResult.insertId;

    // 2. Create Victim (complainant)
    if (complainantFirst) {
      const [vResult] = await conn.query(
        'INSERT INTO victim (first_name, last_name, gender, address) VALUES (?, ?, ?, ?)',
        [complainantFirst, complainantLast || '', complainantGender || 'Unknown', complainantAddress || '']
      );
      await conn.query('INSERT INTO fir_victim (fir_id, victim_id) VALUES (?, ?)', [firId, vResult.insertId]);
      if (complainantPhone) {
        await conn.query('INSERT INTO victim_contact (victim_id, contact_no) VALUES (?, ?)', [vResult.insertId, complainantPhone]);
      }
    }

    // 3. Create Accused (if provided)
    if (accusedFirst) {
      const [aResult] = await conn.query(
        'INSERT INTO accused (first_name, last_name, age, gender, address) VALUES (?, ?, ?, ?, ?)',
        [accusedFirst, accusedLast || '', accusedAge || null, accusedGender || 'Unknown', accusedAddress || '']
      );
      await conn.query('INSERT INTO fir_accused (fir_id, accused_id) VALUES (?, ?)', [firId, aResult.insertId]);
    }

    await conn.commit();
    const firNumber = `FIR/${new Date().getFullYear()}/${String(firId).padStart(6, '0')}`;
    res.status(201).json({ firId, firNumber, message: 'FIR registered successfully' });
  } catch (err) {
    await conn.rollback();
    console.error('FIR create error:', err);
    res.status(500).json({ message: 'Failed to create FIR' });
  } finally {
    conn.release();
  }
});

// POST /api/fir/check-duplicate
router.post('/check-duplicate', async (req, res) => {
  try {
    const { complainantName, location, date } = req.body;
    const [rows] = await db.query(
      'SELECT fir_id FROM fir WHERE crime_location = ? AND crime_date = ? AND is_deleted = 0 LIMIT 1',
      [location, date]
    );
    res.json({ duplicate: rows.length > 0, existingFirId: rows[0]?.fir_id || null });
  } catch (err) {
    res.status(500).json({ message: 'Duplicate check failed' });
  }
});

// PUT /api/fir/:id — update FIR
router.put('/:id', async (req, res) => {
  try {
    const { crimeType, crimeDate, crimeLocation, description, status } = req.body;
    const fields = [];
    const values = [];

    if (crimeType)    { fields.push('crime_type = ?');    values.push(crimeType); }
    if (crimeDate)    { fields.push('crime_date = ?');    values.push(crimeDate); }
    if (crimeLocation){ fields.push('crime_location = ?');values.push(crimeLocation); }
    if (description)  { fields.push('description = ?');   values.push(description); }

    if (fields.length === 0) return res.status(400).json({ message: 'No fields to update' });

    values.push(req.params.id);
    await db.query(`UPDATE fir SET ${fields.join(', ')} WHERE fir_id = ? AND is_deleted = 0`, values);
    res.json({ message: 'FIR updated successfully' });
  } catch (err) {
    console.error('FIR update error:', err);
    res.status(500).json({ message: 'Failed to update FIR' });
  }
});

// POST /api/fir/:id/chargesheet — file chargesheet for a FIR
router.post('/:id/chargesheet', async (req, res) => {
  try {
    const firId = req.params.id;
    const { chargesDescription, filingDate } = req.body;

    // Use the logged-in officer's linked_id, fallback to officer_id 1
    const officerId = req.user?.linkedId || 1;

    // Verify FIR exists
    const [firs] = await db.query('SELECT fir_id FROM fir WHERE fir_id = ? AND is_deleted = 0', [firId]);
    if (!firs.length) return res.status(404).json({ message: 'FIR not found' });

    // Check if chargesheet already exists
    const [existing] = await db.query('SELECT chargesheet_id FROM chargesheet WHERE fir_id = ? AND is_deleted = 0', [firId]);
    if (existing.length) return res.status(409).json({ message: 'Chargesheet already filed for this FIR' });

    const [result] = await db.query(
      'INSERT INTO chargesheet (fir_id, officer_id, charges_description, filing_date) VALUES (?, ?, ?, ?)',
      [firId, officerId, chargesDescription, filingDate || new Date()]
    );

    res.status(201).json({
      chargesheetId: result.insertId,
      message: 'Chargesheet filed successfully',
    });
  } catch (err) {
    console.error('Chargesheet error:', err);
    res.status(500).json({ message: 'Failed to file chargesheet' });
  }
});

module.exports = router;
