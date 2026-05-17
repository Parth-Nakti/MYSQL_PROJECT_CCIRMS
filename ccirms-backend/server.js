require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./config/db');

const app = express();

// Middleware
app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:3000'], credentials: true }));
app.use(express.json());

// Auth Middleware
const { authenticate, authorize } = require('./middleware/auth');

// Public Routes (no auth required)
app.use('/api/auth', require('./routes/authRoutes'));

// Protected Routes (JWT required)
app.use('/api/fir', authenticate, require('./routes/firRoutes'));
app.use('/api/case', authenticate, require('./routes/caseRoutes'));
app.use('/api/hearing', authenticate, require('./routes/hearingRoutes'));
app.use('/api/judgement', authenticate, require('./routes/judgementRoutes'));
app.use('/api/chargesheet', authenticate, require('./routes/chargesheetRoutes'));
app.use('/api/dashboard', authenticate, require('./routes/dashboardRoutes'));
app.use('/api/admin/users', authenticate, authorize('ADMIN'), require('./routes/adminRoutes'));
app.use('/api/victims', authenticate, require('./routes/victimRoutes'));
app.use('/api/accused', authenticate, require('./routes/accusedRoutes'));
app.use('/api/officers', authenticate, require('./routes/officerRoutes'));
app.use('/api/settings', authenticate, require('./routes/settingsRoutes'));

// Basic health check route
app.get('/api/health', (req, res) => {
  res.json({ message: 'CCIRMS Backend is running smoothly!' });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
