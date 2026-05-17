const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET /api/officers — list all officers with station info
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT o.officer_id, o.first_name, o.last_name, o.officer_rank,
             ps.station_name, ps.location AS station_location, ps.station_id
      FROM officer o
      LEFT JOIN police_station ps ON o.station_id = ps.station_id
      WHERE o.is_deleted = 0
      ORDER BY o.officer_rank, o.first_name
    `);
    res.json(rows.map(r => ({
      id: r.officer_id,
      name: `${r.first_name} ${r.last_name}`,
      rank: r.officer_rank,
      stationId: r.station_id,
      stationName: r.station_name || '—',
      stationLocation: r.station_location || '—',
    })));
  } catch (err) {
    console.error('Officer list error:', err);
    res.status(500).json({ message: 'Failed to fetch officers' });
  }
});

// GET /api/officers/:id — single officer profile
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT o.*, ps.station_name, ps.location AS station_location
      FROM officer o
      LEFT JOIN police_station ps ON o.station_id = ps.station_id
      WHERE o.officer_id = ? AND o.is_deleted = 0
    `, [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Officer not found' });
    const o = rows[0];

    // Cases handled (via chargesheets)
    const [cases] = await db.query(`
      SELECT f.fir_id, f.crime_type, f.fir_date
      FROM chargesheet cs
      JOIN fir f ON cs.fir_id = f.fir_id AND f.is_deleted = 0
      WHERE cs.officer_id = ? AND cs.is_deleted = 0
      ORDER BY f.fir_date DESC
    `, [req.params.id]);

    res.json({
      id: o.officer_id,
      name: `${o.first_name} ${o.last_name}`,
      rank: o.officer_rank,
      stationName: o.station_name,
      stationLocation: o.station_location,
      casesHandled: cases.length,
      recentCases: cases.slice(0, 5).map(c => ({
        firId: c.fir_id,
        firNumber: `FIR/${new Date(c.fir_date).getFullYear()}/${String(c.fir_id).padStart(6, '0')}`,
        crimeType: c.crime_type,
        date: new Date(c.fir_date).toLocaleDateString('en-IN'),
      })),
    });
  } catch (err) {
    console.error('Officer detail error:', err);
    res.status(500).json({ message: 'Failed to fetch officer' });
  }
});

// GET /api/officers/stations — list all police stations
router.get('/stations/list', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT ps.station_id, ps.station_name, ps.location,
             COUNT(o.officer_id) AS officer_count
      FROM police_station ps
      LEFT JOIN officer o ON ps.station_id = o.station_id AND o.is_deleted = 0
      GROUP BY ps.station_id
      ORDER BY ps.station_name
    `);
    res.json(rows);
  } catch (err) {
    console.error('Station list error:', err);
    res.status(500).json({ message: 'Failed to fetch stations' });
  }
});

module.exports = router;
