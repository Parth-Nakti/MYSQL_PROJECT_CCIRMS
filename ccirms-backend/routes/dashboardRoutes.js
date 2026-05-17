const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET /api/dashboard/police — dashboard summary stats
router.get('/police', async (req, res) => {
  try {
    const [[{totalFIR}]] = await db.query('SELECT COUNT(*) AS totalFIR FROM fir WHERE is_deleted = 0');
    const [[{pendingFIR}]] = await db.query(`
      SELECT COUNT(*) AS pendingFIR FROM fir f
      WHERE f.is_deleted = 0
      AND f.fir_id NOT IN (SELECT fir_id FROM chargesheet WHERE is_deleted = 0)
    `);
    const [[{chargeSheeted}]] = await db.query('SELECT COUNT(*) AS chargeSheeted FROM chargesheet WHERE is_deleted = 0');
    const [[{activeCases}]] = await db.query("SELECT COUNT(*) AS activeCases FROM court_case WHERE case_status IN ('Ongoing','Pending') AND is_deleted = 0");

    // Recent FIRs for table
    const [recentFirs] = await db.query(`
      SELECT f.fir_id, f.fir_date, f.crime_type, f.crime_location,
             GROUP_CONCAT(DISTINCT CONCAT(v.first_name,' ',v.last_name)) AS complainant,
             CASE
               WHEN cs.chargesheet_id IS NOT NULL THEN 'chargesheet-filed'
               ELSE 'pending'
             END AS status
      FROM fir f
      LEFT JOIN fir_victim fv ON f.fir_id = fv.fir_id
      LEFT JOIN victim v ON fv.victim_id = v.victim_id
      LEFT JOIN chargesheet cs ON f.fir_id = cs.fir_id
      WHERE f.is_deleted = 0
      GROUP BY f.fir_id
      ORDER BY f.fir_date DESC LIMIT 5
    `);

    // Crime type breakdown
    const [crimeBreakdown] = await db.query(
      'SELECT crime_type, COUNT(*) AS count FROM fir WHERE is_deleted = 0 GROUP BY crime_type'
    );

    res.json({
      metrics: {
        totalFIR: String(totalFIR),
        pendingFIR: String(pendingFIR),
        chargeSheeted: String(chargeSheeted),
        activeCases: String(activeCases),
      },
      recentFirs: recentFirs.map(r => ({
        id: String(r.fir_id),
        firNumber: `FIR/${new Date(r.fir_date).getFullYear()}/${String(r.fir_id).padStart(6,'0')}`,
        date: new Date(r.fir_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
        crimeType: r.crime_type,
        complainant: r.complainant || 'Unknown',
        status: r.status,
        crimeLocation: r.crime_location,
      })),
      crimeBreakdown,
    });
  } catch (err) {
    console.error('Police dashboard error:', err);
    res.status(500).json({ message: 'Failed to fetch dashboard data' });
  }
});

// GET /api/dashboard/court — court dashboard summary
router.get('/court', async (req, res) => {
  try {
    const [[{activeCases}]] = await db.query("SELECT COUNT(*) AS activeCases FROM court_case WHERE case_status IN ('Ongoing','Pending') AND is_deleted = 0");
    const [[{pendingJudgements}]] = await db.query("SELECT COUNT(*) AS pendingJudgements FROM judgement WHERE verdict = 'Pending' AND is_deleted = 0");
    const [[{totalCases}]] = await db.query('SELECT COUNT(*) AS totalCases FROM court_case WHERE is_deleted = 0');
    const [[{disposed}]] = await db.query("SELECT COUNT(*) AS disposed FROM court_case WHERE case_status = 'Closed' AND is_deleted = 0");
    const clearanceRate = totalCases > 0 ? Math.round((disposed / totalCases) * 100) : 0;

    // Fetch court name for the logged-in judge
    let courtName = 'District Court';
    if (req.user && req.user.linkedId) {
      const [courtResult] = await db.query(`
        SELECT c.court_name 
        FROM judge j 
        JOIN court c ON j.court_id = c.court_id 
        WHERE j.judge_id = ?
      `, [req.user.linkedId]);
      if (courtResult.length > 0) {
        courtName = courtResult[0].court_name;
      }
    }

    // Today's hearings (or upcoming)
    const [hearings] = await db.query(`
      SELECT h.hearing_id, h.hearing_date, h.hearing_type, h.case_id,
             cc.case_type, cc.case_status,
             CONCAT(j.first_name,' ',j.last_name) AS judge_name,
             GROUP_CONCAT(DISTINCT CONCAT(v.first_name,' ',v.last_name) SEPARATOR ', ') AS petitioner,
             GROUP_CONCAT(DISTINCT CONCAT(a.first_name,' ',a.last_name) SEPARATOR ', ') AS respondent
      FROM hearing h
      LEFT JOIN court_case cc ON h.case_id = cc.case_id
      LEFT JOIN judge j ON cc.judge_id = j.judge_id
      LEFT JOIN fir f ON cc.fir_id = f.fir_id
      LEFT JOIN fir_victim fv ON f.fir_id = fv.fir_id
      LEFT JOIN victim v ON fv.victim_id = v.victim_id
      LEFT JOIN fir_accused fa ON f.fir_id = fa.fir_id
      LEFT JOIN accused a ON fa.accused_id = a.accused_id
      WHERE h.is_deleted = 0
      GROUP BY h.hearing_id
      ORDER BY h.hearing_date DESC LIMIT 5
    `);

    // Detail lists for card expansion
    const [activeCasesList] = await db.query(`
      SELECT cc.case_id, cc.case_type, cc.case_status, cc.filing_date,
             CONCAT(j.first_name,' ',j.last_name) AS judge,
             GROUP_CONCAT(DISTINCT CONCAT(v.first_name,' ',v.last_name) SEPARATOR ', ') AS petitioner,
             GROUP_CONCAT(DISTINCT CONCAT(a.first_name,' ',a.last_name) SEPARATOR ', ') AS respondent
      FROM court_case cc
      LEFT JOIN judge j ON cc.judge_id = j.judge_id
      LEFT JOIN fir f ON cc.fir_id = f.fir_id
      LEFT JOIN fir_victim fv ON f.fir_id = fv.fir_id
      LEFT JOIN victim v ON fv.victim_id = v.victim_id
      LEFT JOIN fir_accused fa ON f.fir_id = fa.fir_id
      LEFT JOIN accused a ON fa.accused_id = a.accused_id
      WHERE cc.case_status IN ('Ongoing','Pending') AND cc.is_deleted = 0
      GROUP BY cc.case_id
      ORDER BY cc.filing_date DESC LIMIT 10
    `);

    const [pendingJudgementsList] = await db.query(`
      SELECT jd.judgement_id, jd.case_id, cc.case_type, cc.filing_date,
             CONCAT(j.first_name,' ',j.last_name) AS judge,
             GROUP_CONCAT(DISTINCT CONCAT(v.first_name,' ',v.last_name) SEPARATOR ', ') AS petitioner,
             GROUP_CONCAT(DISTINCT CONCAT(a.first_name,' ',a.last_name) SEPARATOR ', ') AS respondent
      FROM judgement jd
      JOIN court_case cc ON jd.case_id = cc.case_id
      LEFT JOIN judge j ON cc.judge_id = j.judge_id
      LEFT JOIN fir f ON cc.fir_id = f.fir_id
      LEFT JOIN fir_victim fv ON f.fir_id = fv.fir_id
      LEFT JOIN victim v ON fv.victim_id = v.victim_id
      LEFT JOIN fir_accused fa ON f.fir_id = fa.fir_id
      LEFT JOIN accused a ON fa.accused_id = a.accused_id
      WHERE jd.verdict = 'Pending' AND jd.is_deleted = 0
      GROUP BY jd.judgement_id
      ORDER BY cc.filing_date DESC LIMIT 10
    `);

    res.json({
      metrics: {
        activeCases: String(activeCases),
        pendingJudgements: String(pendingJudgements),
        clearanceRate: `${clearanceRate}%`,
        courtName: courtName,
        totalCases: String(totalCases),
        disposed: String(disposed),
      },
      activeCasesList: activeCasesList.map(c => ({
        id: String(c.case_id),
        cnr: `MHPU${String(c.case_id).padStart(8,'0')}`,
        type: c.case_type,
        status: c.case_status,
        parties: `${c.petitioner || 'State'} vs. ${c.respondent || 'Unknown'}`,
        judge: c.judge || 'Unassigned',
        filingDate: c.filing_date ? new Date(c.filing_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—',
      })),
      pendingJudgementsList: pendingJudgementsList.map(p => ({
        id: String(p.case_id),
        cnr: `MHPU${String(p.case_id).padStart(8,'0')}`,
        type: p.case_type,
        parties: `${p.petitioner || 'State'} vs. ${p.respondent || 'Unknown'}`,
        judge: p.judge || 'Unassigned',
        filingDate: p.filing_date ? new Date(p.filing_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—',
      })),
      hearings: hearings.map(h => ({
        id: String(h.hearing_id),
        time: new Date(h.hearing_date).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        caseNumber: `CC-${h.case_id}`,
        parties: `${h.petitioner || 'State'} vs. ${h.respondent || 'Unknown'}`,
        type: h.case_type,
        status: h.case_status === 'Ongoing' ? 'In Progress' : 'Scheduled',
      })),
    });
  } catch (err) {
    console.error('Court dashboard error:', err);
    res.status(500).json({ message: 'Failed to fetch court dashboard' });
  }
});

// GET /api/dashboard/admin — admin overview
router.get('/admin', async (req, res) => {
  try {
    const [[{totalUsers}]] = await db.query('SELECT COUNT(*) AS totalUsers FROM users');
    const [[{totalFIR}]] = await db.query('SELECT COUNT(*) AS totalFIR FROM fir WHERE is_deleted = 0');
    const [[{pendingHearings}]] = await db.query("SELECT COUNT(*) AS pendingHearings FROM hearing WHERE is_deleted = 0");
    
    // Crime type distribution for charts
    const [crimeData] = await db.query(`
      SELECT crime_type, COUNT(*) AS count,
             MONTH(fir_date) AS month
      FROM fir WHERE is_deleted = 0
      GROUP BY crime_type, MONTH(fir_date)
      ORDER BY month
    `);

    // Case status distribution for pie chart
    const [caseDistribution] = await db.query(`
      SELECT case_status AS name, COUNT(*) AS value
      FROM court_case WHERE is_deleted = 0
      GROUP BY case_status
    `);

    // Detail lists for card expansion
    const [recentUsers] = await db.query(`
      SELECT u.user_id, u.email, u.role, u.status,
             CASE
               WHEN u.role = 'POLICE' THEN (SELECT CONCAT(first_name,' ',last_name) FROM officer WHERE officer_id = u.linked_id)
               WHEN u.role = 'JUDGE' THEN (SELECT CONCAT(first_name,' ',last_name) FROM judge WHERE judge_id = u.linked_id)
               WHEN u.role = 'VICTIM' THEN (SELECT CONCAT(first_name,' ',last_name) FROM victim WHERE victim_id = u.linked_id)
               ELSE 'System Admin'
             END AS name
      FROM users u
      ORDER BY u.user_id DESC LIMIT 10
    `);

    const [recentFIRs] = await db.query(`
      SELECT f.fir_id, f.fir_date, f.crime_type, f.crime_location,
             GROUP_CONCAT(DISTINCT CONCAT(v.first_name,' ',v.last_name)) AS complainant,
             CASE
               WHEN cs.chargesheet_id IS NOT NULL THEN 'chargesheet-filed'
               ELSE 'pending'
             END AS status
      FROM fir f
      LEFT JOIN fir_victim fv ON f.fir_id = fv.fir_id
      LEFT JOIN victim v ON fv.victim_id = v.victim_id
      LEFT JOIN chargesheet cs ON f.fir_id = cs.fir_id
      WHERE f.is_deleted = 0
      GROUP BY f.fir_id
      ORDER BY f.fir_date DESC LIMIT 8
    `);

    const [upcomingHearings] = await db.query(`
      SELECT h.hearing_id, h.hearing_date, h.hearing_type, h.case_id,
             cc.case_type,
             CONCAT(j.first_name,' ',j.last_name) AS judge
      FROM hearing h
      LEFT JOIN court_case cc ON h.case_id = cc.case_id
      LEFT JOIN judge j ON cc.judge_id = j.judge_id
      WHERE h.is_deleted = 0
      ORDER BY h.hearing_date DESC LIMIT 8
    `);

    res.json({
      metrics: {
        totalUsers: String(totalUsers),
        totalFIR: String(totalFIR),
        pendingHearings: String(pendingHearings),
        uptime: '99.9%',
      },
      crimeData,
      caseDistribution,
      recentUsers: recentUsers.map(u => ({
        id: u.user_id,
        name: u.name || u.email.split('@')[0],
        email: u.email,
        role: u.role,
        status: u.status || 'ACTIVE',
      })),
      recentFIRs: recentFIRs.map(f => ({
        id: String(f.fir_id),
        firNumber: `FIR/${new Date(f.fir_date).getFullYear()}/${String(f.fir_id).padStart(6,'0')}`,
        date: new Date(f.fir_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
        crimeType: f.crime_type,
        complainant: f.complainant || 'Unknown',
        location: f.crime_location,
        status: f.status,
      })),
      upcomingHearings: upcomingHearings.map(h => ({
        id: String(h.hearing_id),
        date: new Date(h.hearing_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
        time: new Date(h.hearing_date).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        caseId: `CC-${h.case_id}`,
        type: h.hearing_type || h.case_type,
        judge: h.judge || 'Unassigned',
      })),
    });
  } catch (err) {
    console.error('Admin dashboard error:', err);
    res.status(500).json({ message: 'Failed to fetch admin dashboard' });
  }
});

module.exports = router;
