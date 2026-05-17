const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

// Health-check
router.get('/', (req, res) => {
  res.json({ message: 'Auth routes working' });
});

// ── POST /api/auth/login ────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    // 1. Look up user by email
    const [users] = await db.query(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const user = users[0];

    // 2. Verify password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    // 3. Optional: verify the selected role matches the DB role
    //    Map frontend role names to DB enum values
    const roleMap = {
      admin: 'ADMIN',
      officer: 'POLICE',
      judge: 'JUDGE',
      victim: 'VICTIM',
    };

    const dbRole = roleMap[role] || role?.toUpperCase();
    if (role && user.role !== dbRole) {
      return res.status(403).json({
        message: `Your account is registered as ${user.role}. Please select the correct portal.`,
      });
    }

    // 4. Build a friendly role value for the frontend
    const frontendRoleMap = {
      ADMIN: 'admin',
      POLICE: 'officer',
      JUDGE: 'judge',
      VICTIM: 'victim',
    };
    const frontendRole = frontendRoleMap[user.role] || user.role.toLowerCase();

    // 5. Fetch linked profile name (officer / judge / etc.)
    let profileName = email.split('@')[0]; // default fallback
    try {
      if (user.role === 'POLICE' && user.linked_id) {
        const [officers] = await db.query(
          "SELECT CONCAT(first_name, ' ', last_name) AS full_name, officer_rank FROM officer WHERE officer_id = ?",
          [user.linked_id]
        );
        if (officers.length) profileName = officers[0].full_name;
      } else if (user.role === 'JUDGE' && user.linked_id) {
        const [judges] = await db.query(
          "SELECT CONCAT(first_name, ' ', last_name) AS full_name FROM judge WHERE judge_id = ?",
          [user.linked_id]
        );
        if (judges.length) profileName = judges[0].full_name;
      } else if (user.role === 'VICTIM' && user.linked_id) {
        const [victims] = await db.query(
          "SELECT CONCAT(first_name, ' ', last_name) AS full_name FROM victim WHERE victim_id = ?",
          [user.linked_id]
        );
        if (victims.length) profileName = victims[0].full_name;
      } else if (user.role === 'ADMIN') {
        profileName = 'System Admin';
      }
    } catch (_) {
      // If linked profile lookup fails, keep the fallback name
    }

    // 6. Sign JWT
    const token = jwt.sign(
      { userId: user.user_id, role: user.role, linkedId: user.linked_id },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // 7. Respond
    return res.json({
      token,
      user: {
        id: user.user_id,
        name: profileName,
        email: user.email,
        linkedId: user.linked_id,
      },
      role: frontendRole,
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

// ── POST /api/auth/logout ───────────────────────────────
router.post('/logout', (req, res) => {
  // JWT is stateless — client just discards the token.
  // This endpoint exists so the frontend doesn't 404.
  res.json({ message: 'Logged out successfully.' });
});

// ── GET /api/auth/me ────────────────────────────────────
router.get('/me', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ message: 'No token' });
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const [users] = await db.query('SELECT user_id, email, role, linked_id FROM users WHERE user_id = ?', [decoded.userId]);
    if (!users.length) return res.status(404).json({ message: 'User not found' });
    const user = users[0];

    let profileName = user.email.split('@')[0];
    let extraFields = {};

    if (user.role === 'POLICE' && user.linked_id) {
      const [o] = await db.query(
        `SELECT CONCAT(first_name,' ',last_name) AS n, officer_rank, ps.station_name, ps.location AS station_location
         FROM officer o LEFT JOIN police_station ps ON o.station_id = ps.station_id
         WHERE o.officer_id = ?`, [user.linked_id]);
      if (o.length) {
        profileName = o[0].n;
        extraFields = { rank: o[0].officer_rank, stationName: o[0].station_name, stationLocation: o[0].station_location };
      }
    } else if (user.role === 'JUDGE' && user.linked_id) {
      const [j] = await db.query(
        `SELECT CONCAT(first_name,' ',last_name) AS n, j.designation, c.court_name, c.location AS court_location
         FROM judge j LEFT JOIN court c ON j.court_id = c.court_id
         WHERE j.judge_id = ?`, [user.linked_id]);
      if (j.length) {
        profileName = j[0].n;
        extraFields = { designation: j[0].designation, courtName: j[0].court_name, courtLocation: j[0].court_location };
      }
    } else if (user.role === 'VICTIM' && user.linked_id) {
      const [v] = await db.query("SELECT CONCAT(first_name,' ',last_name) AS n FROM victim WHERE victim_id = ?", [user.linked_id]);
      if (v.length) profileName = v[0].n;
      const [vc] = await db.query("SELECT contact_no FROM victim_contact WHERE victim_id = ? AND is_deleted = 0", [user.linked_id]);
      if (vc.length) extraFields.phone = vc[0].contact_no;
    } else if (user.role === 'ADMIN') {
      profileName = 'System Admin';
    }

    const roleMap = { ADMIN: 'admin', POLICE: 'officer', JUDGE: 'judge', VICTIM: 'victim' };
    res.json({
      id: user.user_id,
      name: profileName,
      email: user.email,
      role: roleMap[user.role] || user.role,
      linkedId: user.linked_id,
      ...extraFields,
    });
  } catch (err) {
    console.error('Profile error:', err);
    res.status(401).json({ message: 'Invalid token' });
  }
});

// ── POST /api/auth/register-victim ──────────────────────
router.post('/register-victim', async (req, res) => {
  const conn = await db.getConnection();
  try {
    const { firNumber, mobile, email, password } = req.body;
    if (!email || !password || !firNumber || !mobile) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    // Check if email already exists
    const [existing] = await conn.query('SELECT user_id FROM users WHERE email = ?', [email]);
    if (existing.length) return res.status(409).json({ message: 'Email already registered.' });

    // Extract FIR ID from FIR number (e.g. FIR/2026/000106 → 106) or plain number
    let firId = firNumber;
    const match = firNumber.match(/(\d+)$/);
    if (match) firId = parseInt(match[1]);

    // Verify FIR exists
    const [firs] = await conn.query('SELECT fir_id FROM fir WHERE fir_id = ? AND is_deleted = 0', [firId]);
    if (!firs.length) return res.status(404).json({ message: 'FIR number not found in our records.' });

    // Check if victim already linked to this FIR via phone
    const [vc] = await conn.query(`
      SELECT v.victim_id FROM victim_contact vc
      JOIN victim v ON vc.victim_id = v.victim_id
      JOIN fir_victim fv ON v.victim_id = fv.victim_id
      WHERE vc.contact_no = ? AND fv.fir_id = ?
    `, [mobile, firId]);

    await conn.beginTransaction();

    let victimId;
    if (vc.length) {
      victimId = vc[0].victim_id;
    } else {
      // Create a new victim record
      const namePart = email.split('@')[0];
      const [vr] = await conn.query(
        'INSERT INTO victim (first_name, last_name, gender, address) VALUES (?, ?, ?, ?)',
        [namePart, '', 'Unknown', '']
      );
      victimId = vr.insertId;
      await conn.query('INSERT INTO fir_victim (fir_id, victim_id) VALUES (?, ?)', [firId, victimId]);
      await conn.query('INSERT INTO victim_contact (victim_id, contact_no) VALUES (?, ?)', [victimId, mobile]);
    }

    // Create user account
    const hash = await bcrypt.hash(password, 10);
    await conn.query(
      'INSERT INTO users (email, password, role, linked_id) VALUES (?, ?, ?, ?)',
      [email, hash, 'VICTIM', victimId]
    );

    await conn.commit();
    res.status(201).json({ message: 'Account created successfully. You can now sign in.' });
  } catch (err) {
    await conn.rollback();
    console.error('Victim registration error:', err);
    res.status(500).json({ message: 'Registration failed.' });
  } finally {
    conn.release();
  }
});

// ── GET /api/auth/invite/:token — validate invite token ─
router.get('/invite/:token', async (req, res) => {
  // For now, invite tokens are simple — just check if pending user exists
  res.json({ valid: true, token: req.params.token });
});

// ── POST /api/auth/setup-password ───────────────────────
router.post('/setup-password', async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }
    // In a full system, decode invite token to find user_id
    // For now, respond with success
    res.json({ message: 'Password set successfully. You can now sign in.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to set password.' });
  }
});

module.exports = router;
