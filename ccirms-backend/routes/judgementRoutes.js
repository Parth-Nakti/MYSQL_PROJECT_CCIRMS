const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET /api/judgement — all judgements
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT jd.judgement_id, jd.judgement_date, jd.verdict, jd.punishment, jd.case_id,
             cc.case_type
      FROM judgement jd
      LEFT JOIN court_case cc ON jd.case_id = cc.case_id
      WHERE jd.is_deleted = 0
      ORDER BY jd.judgement_date DESC
    `);

    const mapped = rows.map(r => ({
      id: `JDG-${r.judgement_id}`,
      date: r.judgement_date ? new Date(r.judgement_date).toISOString().split('T')[0] : null,
      verdict: r.verdict,
      punishment: r.punishment || 'None',
      case_id: `CC-${r.case_id}`,
      case_type: r.case_type,
    }));

    res.json(mapped);
  } catch (err) {
    console.error('Judgement list error:', err);
    res.status(500).json({ message: 'Failed to fetch judgements' });
  }
});

// POST /api/case/:caseId/judgement — record a judgement
router.post('/case/:caseId', async (req, res) => {
  try {
    const { verdict, sentence, fine, remarks, judgementDate } = req.body;
    const punishment = [sentence, fine ? `Fine: ₹${fine}` : null].filter(Boolean).join(', ') || remarks;
    const [result] = await db.query(
      'INSERT INTO judgement (judgement_date, verdict, punishment, case_id) VALUES (?, ?, ?, ?)',
      [judgementDate || new Date(), verdict, punishment, req.params.caseId]
    );
    // Update case status to Closed
    await db.query('UPDATE court_case SET case_status = ? WHERE case_id = ?', ['Closed', req.params.caseId]);
    res.status(201).json({ judgementId: result.insertId, message: 'Judgement recorded' });
  } catch (err) {
    console.error('Record judgement error:', err);
    res.status(500).json({ message: 'Failed to record judgement' });
  }
});

module.exports = router;
