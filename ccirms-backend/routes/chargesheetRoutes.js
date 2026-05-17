const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET /api/chargesheet/evidence-log — all chargesheets (evidence log view)
router.get('/evidence-log', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT cs.chargesheet_id, cs.fir_id, cs.filing_date, cs.charges_description,
             f.crime_type, f.crime_location,
             CONCAT(o.first_name,' ',o.last_name) AS officer_name,
             o.officer_rank
      FROM chargesheet cs
      LEFT JOIN fir f ON cs.fir_id = f.fir_id
      LEFT JOIN officer o ON cs.officer_id = o.officer_id
      WHERE cs.is_deleted = 0
      ORDER BY cs.filing_date DESC
    `);

    const mapped = rows.map(r => ({
      chargesheet_id: `CS-${r.chargesheet_id}`,
      fir_id: r.fir_id,
      crime_type: r.crime_type,
      crime_location: r.crime_location,
      charges_description: r.charges_description,
      filing_date: r.filing_date ? new Date(r.filing_date).toISOString().split('T')[0] : null,
      officer_name: r.officer_name,
      officer_rank: r.officer_rank,
    }));

    res.json(mapped);
  } catch (err) {
    console.error('Evidence log error:', err);
    res.status(500).json({ message: 'Failed to fetch evidence log' });
  }
});

module.exports = router;
