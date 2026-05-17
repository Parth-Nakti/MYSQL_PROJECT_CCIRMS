const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET /api/victims — list all victims
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT v.victim_id, v.first_name, v.last_name, v.age, v.gender, v.address,
             GROUP_CONCAT(DISTINCT vc.contact_no SEPARATOR ', ') AS contact_no,
             GROUP_CONCAT(DISTINCT f.fir_id SEPARATOR ',') AS fir_ids
      FROM victim v
      LEFT JOIN victim_contact vc ON v.victim_id = vc.victim_id
      LEFT JOIN fir_victim fv ON v.victim_id = fv.victim_id
      LEFT JOIN fir f ON fv.fir_id = f.fir_id AND f.is_deleted = 0
      WHERE v.is_deleted = 0
      GROUP BY v.victim_id
      ORDER BY v.created_at DESC
    `);
    res.json(rows.map(r => ({
      id: r.victim_id,
      name: `${r.first_name} ${r.last_name}`,
      age: r.age,
      gender: r.gender,
      address: r.address,
      phone: r.contact_no || '—',
      firIds: r.fir_ids ? r.fir_ids.split(',').map(Number) : [],
    })));
  } catch (err) {
    console.error('Victim list error:', err);
    res.status(500).json({ message: 'Failed to fetch victims' });
  }
});

// GET /api/victims/my-case — full case summary for logged-in victim (JWT-based)
// Must be defined BEFORE /:id to avoid Express treating 'my-case' as an id
router.get('/my-case', async (req, res) => {
  try {
    const victimId = req.user?.linkedId;
    if (!victimId) return res.status(400).json({ message: 'No victim linked to this account.' });

    // All FIRs linked to this victim
    const [firs] = await db.query(`
      SELECT f.fir_id, f.fir_date, f.crime_type, f.crime_location, f.description, f.station_id
      FROM fir_victim fv
      JOIN fir f ON fv.fir_id = f.fir_id AND f.is_deleted = 0
      WHERE fv.victim_id = ?
      ORDER BY f.fir_date DESC
    `, [victimId]);

    if (!firs.length) {
      return res.json({ firs: [], timeline: [], contacts: { officer: null, station: null, court: null }, currentStage: 'No FIR Filed', nextHearing: null });
    }

    const timeline = [];
    let contacts = { officer: null, station: null, court: null };
    let nextHearing = null;
    let currentStage = 'FIR Registered';
    const firList = [];

    for (const fir of firs) {
      firList.push({
        id: fir.fir_id,
        firNumber: `FIR/${new Date(fir.fir_date).getFullYear()}/${String(fir.fir_id).padStart(6, '0')}`,
        date: new Date(fir.fir_date).toLocaleDateString('en-IN'),
        crimeType: fir.crime_type,
        location: fir.crime_location,
        description: fir.description,
      });

      timeline.push({
        stage: 'FIR Registered', date: new Date(fir.fir_date).toLocaleDateString('en-IN'),
        detail: `${fir.crime_type} reported at ${fir.crime_location || 'Unknown'}`,
        official: 'Police', status: 'COMPLETED',
      });

      // Chargesheet + officer
      const [cs] = await db.query(`
        SELECT cs.chargesheet_id, cs.filing_date,
               CONCAT(o.first_name,' ',o.last_name) AS officer_name, o.officer_rank,
               oc.contact_no AS officer_phone
        FROM chargesheet cs
        LEFT JOIN officer o ON cs.officer_id = o.officer_id
        LEFT JOIN officer_contact oc ON o.officer_id = oc.officer_id AND oc.is_deleted = 0
        WHERE cs.fir_id = ? AND cs.is_deleted = 0
      `, [fir.fir_id]);

      if (cs.length) {
        currentStage = 'Chargesheet Filed';
        timeline.push({
          stage: 'Chargesheet Filed',
          date: cs[0].filing_date ? new Date(cs[0].filing_date).toLocaleDateString('en-IN') : '—',
          detail: `Filed by ${cs[0].officer_rank || ''} ${cs[0].officer_name || 'Unknown'}`,
          official: cs[0].officer_name || 'Police', status: 'COMPLETED',
        });
        contacts.officer = { name: cs[0].officer_name, rank: cs[0].officer_rank, phone: cs[0].officer_phone || null };
      }

      // Police station
      if (fir.station_id) {
        const [stRows] = await db.query(`
          SELECT ps.station_name, ps.location, psc.contact_no
          FROM police_station ps
          LEFT JOIN police_station_contact psc ON ps.station_id = psc.station_id AND psc.is_deleted = 0
          WHERE ps.station_id = ?
        `, [fir.station_id]);
        if (stRows.length) {
          contacts.station = { name: stRows[0].station_name, location: stRows[0].location, phone: stRows[0].contact_no || null };
        }
      }

      // Court case
      const [cc] = await db.query(`
        SELECT cc.case_id, cc.filing_date, cc.case_status, cc.case_type,
               c.court_name, c.location AS court_location,
               CONCAT(j.first_name,' ',j.last_name) AS judge_name
        FROM court_case cc
        LEFT JOIN court c ON cc.court_id = c.court_id
        LEFT JOIN judge j ON cc.judge_id = j.judge_id
        WHERE cc.fir_id = ? AND cc.is_deleted = 0
      `, [fir.fir_id]);

      if (cc.length) {
        currentStage = 'Case Filed in Court';
        timeline.push({
          stage: 'Case Filed',
          date: cc[0].filing_date ? new Date(cc[0].filing_date).toLocaleDateString('en-IN') : '—',
          detail: `${cc[0].case_type} case at ${cc[0].court_name || 'Court'}, Judge: ${cc[0].judge_name || 'TBD'}`,
          official: cc[0].judge_name || 'Court', status: 'COMPLETED',
        });
        contacts.court = { name: cc[0].court_name, location: cc[0].court_location };

        // Hearings
        const [hearings] = await db.query(
          'SELECT hearing_date, hearing_type FROM hearing WHERE case_id = ? AND is_deleted = 0 ORDER BY hearing_date ASC',
          [cc[0].case_id]
        );
        for (const h of hearings) {
          currentStage = 'Hearings';
          const isPast = new Date(h.hearing_date) <= new Date();
          timeline.push({
            stage: 'Hearing', date: new Date(h.hearing_date).toLocaleDateString('en-IN'),
            detail: h.hearing_type || 'Court Hearing',
            official: cc[0].judge_name || 'Court', status: isPast ? 'COMPLETED' : 'UPCOMING',
          });
          if (!isPast && !nextHearing) {
            nextHearing = new Date(h.hearing_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
          }
        }

        // Judgement
        const [jd] = await db.query(
          'SELECT verdict, punishment, judgement_date FROM judgement WHERE case_id = ? AND is_deleted = 0',
          [cc[0].case_id]
        );
        if (jd.length && jd[0].verdict && jd[0].verdict !== 'Pending') {
          currentStage = 'Judgement Delivered';
          timeline.push({
            stage: 'Judgement', date: jd[0].judgement_date ? new Date(jd[0].judgement_date).toLocaleDateString('en-IN') : '—',
            detail: `Verdict: ${jd[0].verdict}${jd[0].punishment ? ' — ' + jd[0].punishment : ''}`,
            official: cc[0].judge_name || 'Court', status: 'COMPLETED',
          });
        }
      }
    }

    res.json({ firs: firList, timeline, contacts, currentStage, nextHearing });
  } catch (err) {
    console.error('Victim my-case error:', err);
    res.status(500).json({ message: 'Failed to fetch case data.' });
  }
});

// GET /api/victims/:id — single victim profile
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM victim WHERE victim_id = ? AND is_deleted = 0',
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Victim not found' });
    const v = rows[0];

    const [contacts] = await db.query(
      'SELECT contact_no FROM victim_contact WHERE victim_id = ? AND is_deleted = 0',
      [req.params.id]
    );

    // Get linked FIRs
    const [firs] = await db.query(`
      SELECT f.fir_id, f.fir_date, f.crime_type, f.crime_location, f.description
      FROM fir_victim fv
      JOIN fir f ON fv.fir_id = f.fir_id AND f.is_deleted = 0
      WHERE fv.victim_id = ?
      ORDER BY f.fir_date DESC
    `, [req.params.id]);

    res.json({
      id: v.victim_id,
      name: `${v.first_name} ${v.last_name}`,
      age: v.age,
      gender: v.gender,
      address: v.address,
      phones: contacts.map(c => c.contact_no),
      firs: firs.map(f => ({
        id: f.fir_id,
        firNumber: `FIR/${new Date(f.fir_date).getFullYear()}/${String(f.fir_id).padStart(6, '0')}`,
        date: new Date(f.fir_date).toLocaleDateString('en-IN'),
        crimeType: f.crime_type,
        location: f.crime_location,
        description: f.description,
      })),
    });
  } catch (err) {
    console.error('Victim detail error:', err);
    res.status(500).json({ message: 'Failed to fetch victim' });
  }
});

// GET /api/victims/:id/timeline — case timeline for a victim
router.get('/:id/timeline', async (req, res) => {
  try {
    const events = [];

    // FIRs
    const [firs] = await db.query(`
      SELECT f.fir_id, f.fir_date, f.crime_type, f.description,
             CONCAT(o.first_name,' ',o.last_name) AS officer_name
      FROM fir_victim fv
      JOIN fir f ON fv.fir_id = f.fir_id AND f.is_deleted = 0
      LEFT JOIN chargesheet cs ON f.fir_id = cs.fir_id
      LEFT JOIN officer o ON cs.officer_id = o.officer_id
      WHERE fv.victim_id = ?
    `, [req.params.id]);

    for (const f of firs) {
      events.push({
        stage: 'FIR Registered',
        date: new Date(f.fir_date).toLocaleDateString('en-IN'),
        detail: `${f.crime_type} — ${f.description || ''}`,
        official: f.officer_name || 'Station Officer',
        status: 'COMPLETED',
      });

      // Chargesheet for this FIR
      const [cs] = await db.query(`
        SELECT cs.filing_date, cs.charges_description, CONCAT(o.first_name,' ',o.last_name) AS officer
        FROM chargesheet cs
        LEFT JOIN officer o ON cs.officer_id = o.officer_id
        WHERE cs.fir_id = ? AND cs.is_deleted = 0
      `, [f.fir_id]);
      if (cs.length) {
        events.push({
          stage: 'Chargesheet Filed',
          date: new Date(cs[0].filing_date).toLocaleDateString('en-IN'),
          detail: cs[0].charges_description,
          official: cs[0].officer || '—',
          status: 'COMPLETED',
        });
      }

      // Court case
      const [cc] = await db.query(`
        SELECT cc.case_id, cc.filing_date, cc.case_status, c.court_name,
               CONCAT(j.first_name,' ',j.last_name) AS judge
        FROM court_case cc
        LEFT JOIN court c ON cc.court_id = c.court_id
        LEFT JOIN judge j ON cc.judge_id = j.judge_id
        WHERE cc.fir_id = ? AND cc.is_deleted = 0
      `, [f.fir_id]);
      if (cc.length) {
        events.push({
          stage: 'Case Filed',
          date: new Date(cc[0].filing_date).toLocaleDateString('en-IN'),
          detail: `Filed in ${cc[0].court_name || 'Court'}. Status: ${cc[0].case_status}`,
          official: cc[0].judge || 'Registry',
          status: 'COMPLETED',
        });

        // Hearings
        const [hearings] = await db.query(`
          SELECT hearing_date, hearing_type, remarks
          FROM hearing WHERE case_id = ? AND is_deleted = 0
          ORDER BY hearing_date DESC LIMIT 3
        `, [cc[0].case_id]);
        if (hearings.length) {
          events.push({
            stage: 'Hearings',
            date: new Date(hearings[0].hearing_date).toLocaleDateString('en-IN'),
            detail: `${hearings.length} hearing(s). Latest: ${hearings[0].hearing_type} — ${hearings[0].remarks || 'No remarks'}`,
            official: cc[0].judge || '—',
            status: 'IN PROGRESS',
          });
        }

        // Judgement
        const [jdg] = await db.query(
          'SELECT verdict, punishment, judgement_date FROM judgement WHERE case_id = ? AND is_deleted = 0',
          [cc[0].case_id]
        );
        if (jdg.length && jdg[0].verdict) {
          events.push({
            stage: 'Judgement',
            date: new Date(jdg[0].judgement_date).toLocaleDateString('en-IN'),
            detail: `Verdict: ${jdg[0].verdict}. ${jdg[0].punishment || ''}`,
            official: cc[0].judge || '—',
            status: 'COMPLETED',
          });
        }
      }
    }

    res.json(events);
  } catch (err) {
    console.error('Victim timeline error:', err);
    res.status(500).json({ message: 'Failed to fetch timeline' });
  }
});

// GET /api/victims/:id/contacts — case contacts for a victim
router.get('/:id/contacts', async (req, res) => {
  try {
    // Get the first linked FIR for this victim
    const [firLinks] = await db.query(`
      SELECT f.fir_id, f.station_id
      FROM fir_victim fv
      JOIN fir f ON fv.fir_id = f.fir_id AND f.is_deleted = 0
      WHERE fv.victim_id = ?
      ORDER BY f.fir_date DESC LIMIT 1
    `, [req.params.id]);

    const contacts = { officer: null, station: null, court: null };

    if (firLinks.length) {
      const fir = firLinks[0];

      // Investigating officer (from chargesheet)
      const [officerRows] = await db.query(`
        SELECT o.officer_id, CONCAT(o.first_name,' ',o.last_name) AS name, o.officer_rank,
               oc.contact_no
        FROM chargesheet cs
        JOIN officer o ON cs.officer_id = o.officer_id
        LEFT JOIN officer_contact oc ON o.officer_id = oc.officer_id AND oc.is_deleted = 0
        WHERE cs.fir_id = ? AND cs.is_deleted = 0
        LIMIT 1
      `, [fir.fir_id]);

      if (officerRows.length) {
        contacts.officer = {
          name: officerRows[0].name,
          rank: officerRows[0].officer_rank,
          phone: officerRows[0].contact_no || null,
        };
      }

      // Police station
      if (fir.station_id) {
        const [stationRows] = await db.query(`
          SELECT ps.station_name, ps.location, psc.contact_no
          FROM police_station ps
          LEFT JOIN police_station_contact psc ON ps.station_id = psc.station_id AND psc.is_deleted = 0
          WHERE ps.station_id = ?
        `, [fir.station_id]);

        if (stationRows.length) {
          contacts.station = {
            name: stationRows[0].station_name,
            location: stationRows[0].location,
            phone: stationRows[0].contact_no || null,
          };
        }
      }

      // Court (via court_case)
      const [courtRows] = await db.query(`
        SELECT c.court_name, c.location
        FROM court_case cc
        JOIN court c ON cc.court_id = c.court_id
        WHERE cc.fir_id = ? AND cc.is_deleted = 0
        LIMIT 1
      `, [fir.fir_id]);

      if (courtRows.length) {
        contacts.court = {
          name: courtRows[0].court_name,
          location: courtRows[0].location,
        };
      }
    }

    res.json(contacts);
  } catch (err) {
    console.error('Victim contacts error:', err);
    res.status(500).json({ message: 'Failed to fetch contacts' });
  }
});

module.exports = router;
