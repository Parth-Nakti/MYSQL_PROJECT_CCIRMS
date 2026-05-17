const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET /api/accused/search?name=... — search accused by name with criminal history
router.get('/search', async (req, res) => {
  try {
    const { name } = req.query;
    if (!name || name.length < 2) return res.json([]);

    const [rows] = await db.query(`
      SELECT a.accused_id, a.first_name, a.last_name, a.age, a.gender, a.address,
             COUNT(ch.history_id) AS past_offenses,
             GROUP_CONCAT(ch.details SEPARATOR ' | ') AS offense_details
      FROM accused a
      LEFT JOIN criminal_history ch ON a.accused_id = ch.accused_id AND ch.is_deleted = 0
      WHERE a.is_deleted = 0
        AND (a.first_name LIKE ? OR a.last_name LIKE ? OR CONCAT(a.first_name, ' ', a.last_name) LIKE ?)
      GROUP BY a.accused_id
      ORDER BY past_offenses DESC
      LIMIT 10
    `, [`%${name}%`, `%${name}%`, `%${name}%`]);

    res.json(rows.map(r => ({
      id: r.accused_id,
      name: `${r.first_name} ${r.last_name}`,
      age: r.age || '—',
      gender: r.gender || '—',
      address: r.address || '—',
      pastOffenses: r.past_offenses,
      offenseDetails: r.offense_details || 'No prior record',
    })));
  } catch (err) {
    console.error('Accused search error:', err);
    res.status(500).json({ message: 'Search failed' });
  }
});

// GET /api/accused/:id — accused profile with criminal history and linked FIRs
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM accused WHERE accused_id = ? AND is_deleted = 0', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Accused not found' });
    const acc = rows[0];

    // Criminal history
    const [history] = await db.query(
      'SELECT * FROM criminal_history WHERE accused_id = ? AND is_deleted = 0 ORDER BY created_at DESC',
      [req.params.id]
    );

    // Associated FIRs
    const [firs] = await db.query(`
      SELECT f.fir_id, f.fir_date, f.crime_type,
             CASE
               WHEN jd.verdict IS NOT NULL THEN 'Closed'
               WHEN cs.chargesheet_id IS NOT NULL THEN 'Charge-sheeted'
               ELSE 'Investigation'
             END AS status
      FROM fir_accused fa
      JOIN fir f ON fa.fir_id = f.fir_id
      LEFT JOIN chargesheet cs ON f.fir_id = cs.fir_id
      LEFT JOIN court_case cc ON f.fir_id = cc.fir_id
      LEFT JOIN judgement jd ON cc.case_id = jd.case_id
      WHERE fa.accused_id = ? AND f.is_deleted = 0
    `, [req.params.id]);

    res.json({
      id: String(acc.accused_id),
      name: `${acc.first_name} ${acc.last_name}`,
      status: firs.some(f => f.status === 'Investigation') ? 'Wanted' : 'Arrested',
      details: {
        age: acc.age ? String(acc.age) : 'Unknown',
        gender: acc.gender || 'Unknown',
        address: acc.address || 'Unknown',
      },
      associatedFIRs: firs.map(f => ({
        id: `FIR/${new Date(f.fir_date).getFullYear()}/${String(f.fir_id).padStart(6,'0')}`,
        date: new Date(f.fir_date).toISOString().split('T')[0],
        type: f.crime_type,
        status: f.status,
        firId: f.fir_id,
      })),
      criminalHistory: history.map(h => ({
        date: new Date(h.created_at).toISOString().split('T')[0],
        event: h.details,
      })),
    });
  } catch (err) {
    console.error('Accused profile error:', err);
    res.status(500).json({ message: 'Failed to fetch accused profile' });
  }
});

module.exports = router;
