const express = require('express');
const User = require('../models/User');
const { protect, restrictTo } = require('../middleware/auth');
const { getPlatformAnalytics, generateAnalyticsCSV } = require('../services/adminAnalyticsService');

const router = express.Router();

// Apply admin middleware to ALL routes in this file
router.use(protect, restrictTo('admin'));

// ✅ GET Platform KPIs (Uses centralized service)
router.get('/analytics', async (req, res) => {
  try {
    const stats = await getPlatformAnalytics();
    res.json(stats);
  } catch (err) {
    console.error('GET /admin/analytics error:', err);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

// ✅ NEW: Export Analytics as CSV (Satisfies "Generate analytics reports")
router.get('/analytics/export', async (req, res) => {
  try {
    const stats = await getPlatformAnalytics();
    const csv = generateAnalyticsCSV(stats);
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=finhabit_report_${new Date().toISOString().split('T')[0]}.csv`);
    res.send(csv);
  } catch (err) {
    console.error('Export error:', err);
    res.status(500).json({ error: 'Failed to generate report' });
  }
});

// GET All Users (For management table)
router.get('/users', async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE User (Admin action)
router.delete('/users/:id', async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;