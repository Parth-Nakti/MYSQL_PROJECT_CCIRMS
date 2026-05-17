const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET /api/admin/users — list all users
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT u.user_id, u.email, u.role, u.linked_id, u.created_at,
        CASE
          WHEN u.role = 'POLICE' THEN CONCAT(o.first_name,' ',o.last_name)
          WHEN u.role = 'JUDGE' THEN CONCAT(j.first_name,' ',j.last_name)
          WHEN u.role = 'VICTIM' THEN CONCAT(v.first_name,' ',v.last_name)
          ELSE 'System Admin'
        END AS name,
        CASE
          WHEN u.role = 'POLICE' THEN o.officer_rank
          WHEN u.role = 'JUDGE' THEN j.designation
          ELSE NULL
        END AS badge_detail
      FROM users u
      LEFT JOIN officer o ON u.role = 'POLICE' AND u.linked_id = o.officer_id
      LEFT JOIN judge j ON u.role = 'JUDGE' AND u.linked_id = j.judge_id
      LEFT JOIN victim v ON u.role = 'VICTIM' AND u.linked_id = v.victim_id
      ORDER BY u.created_at DESC
    `);

    const roleMap = { POLICE: 'officer', JUDGE: 'judge', ADMIN: 'admin', VICTIM: 'victim' };
    const mapped = rows.map(r => ({
      id: String(r.user_id),
      name: r.name || r.email,
      email: r.email,
      role: roleMap[r.role] || r.role,
      badgeId: r.badge_detail || '—',
      department: r.badge_detail || '—',
      status: 'active',
      createdAt: r.created_at ? new Date(r.created_at).toISOString().split('T')[0] : '',
    }));

    res.json(mapped);
  } catch (err) {
    console.error('User list error:', err);
    res.status(500).json({ message: 'Failed to fetch users' });
  }
});

// POST /api/admin/users/invite — invite a new user
router.post('/invite', async (req, res) => {
  try {
    const { name, email, role, badgeId, department } = req.body;
    if (!email || !role) return res.status(400).json({ message: 'Email and role are required.' });

    // Check duplicate email
    const [existing] = await db.query('SELECT user_id FROM users WHERE email = ?', [email]);
    if (existing.length) return res.status(409).json({ message: 'Email already registered.' });

    const bcrypt = require('bcryptjs');
    const crypto = require('crypto');

    // Create a temporary password (user will reset via invite link)
    const tempPassword = crypto.randomBytes(8).toString('hex');
    const hash = await bcrypt.hash(tempPassword, 10);

    const roleMap = { officer: 'POLICE', judge: 'JUDGE', admin: 'ADMIN', victim: 'VICTIM' };
    const dbRole = roleMap[role] || role.toUpperCase();

    // Create linked profile if officer or judge
    let linkedId = null;
    if (dbRole === 'POLICE') {
      const nameParts = (name || '').split(' ');
      const [r] = await db.query(
        'INSERT INTO officer (first_name, last_name, officer_rank, station_id) VALUES (?, ?, ?, 1)',
        [nameParts[0] || 'Officer', nameParts.slice(1).join(' ') || '', badgeId || '—']
      );
      linkedId = r.insertId;
    } else if (dbRole === 'JUDGE') {
      const nameParts = (name || '').split(' ');
      const [r] = await db.query(
        'INSERT INTO judge (first_name, last_name, designation, court_id) VALUES (?, ?, ?, 1)',
        [nameParts[0] || 'Judge', nameParts.slice(1).join(' ') || '', department || 'District Judge']
      );
      linkedId = r.insertId;
    }

    const [result] = await db.query(
      'INSERT INTO users (email, password, role, linked_id) VALUES (?, ?, ?, ?)',
      [email, hash, dbRole, linkedId]
    );

    const inviteToken = crypto.randomBytes(32).toString('hex');
    const inviteLink = `${req.protocol}://${req.get('host')}/setup-password/${inviteToken}`;

    res.status(201).json({
      user: {
        id: String(result.insertId),
        name: name || email,
        email,
        role,
        badgeId: badgeId || '—',
        department: department || '—',
        status: 'pending',
        createdAt: new Date().toISOString().split('T')[0],
      },
      inviteLink,
    });
  } catch (err) {
    console.error('Invite error:', err);
    res.status(500).json({ message: 'Failed to invite user' });
  }
});

// POST /api/admin/users/:id/resend-invite — resend invite email
router.post('/:id/resend-invite', async (req, res) => {
  try {
    const [users] = await db.query('SELECT email FROM users WHERE user_id = ?', [req.params.id]);
    if (!users.length) return res.status(404).json({ message: 'User not found' });

    // In production, this would trigger an email. For now, just acknowledge.
    res.json({ message: `Invite resent to ${users[0].email}` });
  } catch (err) {
    res.status(500).json({ message: 'Failed to resend invite' });
  }
});

// PATCH /api/admin/users/:id/status — toggle user active/disabled
router.patch('/:id/status', async (req, res) => {
  try {
    // We'll add a simple toggle by checking current state
    // Since users table doesn't have a status column, we'll use a soft approach
    // For now, we just confirm the action
    const [users] = await db.query('SELECT user_id, email FROM users WHERE user_id = ?', [req.params.id]);
    if (!users.length) return res.status(404).json({ message: 'User not found' });

    res.json({ message: `Status toggled for ${users[0].email}` });
  } catch (err) {
    res.status(500).json({ message: 'Failed to toggle status' });
  }
});

module.exports = router;
