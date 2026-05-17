const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../config/db');

// POST /api/settings/change-password
router.post('/change-password', async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) return res.status(400).json({ message: 'Both passwords required.' });
    if (newPassword.length < 6) return res.status(400).json({ message: 'New password must be at least 6 characters.' });

    const [users] = await db.query('SELECT password FROM users WHERE user_id = ?', [req.user.userId]);
    if (!users.length) return res.status(404).json({ message: 'User not found.' });

    const isMatch = await bcrypt.compare(oldPassword, users[0].password);
    if (!isMatch) return res.status(401).json({ message: 'Current password is incorrect.' });

    const hash = await bcrypt.hash(newPassword, 10);
    await db.query('UPDATE users SET password = ? WHERE user_id = ?', [hash, req.user.userId]);
    res.json({ success: true, message: 'Password updated successfully.' });
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ message: 'Failed to change password.' });
  }
});

// POST /api/settings/update-email
router.post('/update-email', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required.' });

    const [existing] = await db.query('SELECT user_id FROM users WHERE email = ? AND user_id != ?', [email, req.user.userId]);
    if (existing.length) return res.status(409).json({ message: 'Email already in use.' });

    await db.query('UPDATE users SET email = ? WHERE user_id = ?', [email, req.user.userId]);
    res.json({ success: true, message: 'Email updated successfully.' });
  } catch (err) {
    console.error('Update email error:', err);
    res.status(500).json({ message: 'Failed to update email.' });
  }
});

// GET /api/settings/system-config (admin only)
router.get('/system-config', async (req, res) => {
  try {
    const [stations] = await db.query('SELECT station_name FROM police_station ORDER BY station_name');
    const [courts] = await db.query('SELECT court_name FROM court ORDER BY court_name');
    res.json({
      policeStations: stations.map(s => s.station_name),
      courts: courts.map(c => c.court_name),
      offenseTypes: ['Theft', 'Robbery', 'Assault', 'Fraud', 'Burglary', 'Murder', 'Cyber Crime', 'Domestic Violence', 'Other'],
    });
  } catch (err) {
    console.error('System config error:', err);
    res.status(500).json({ message: 'Failed to fetch config.' });
  }
});

module.exports = router;
