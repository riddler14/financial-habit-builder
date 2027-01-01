const express = require('express');
const WealthSnapshot = require('../models/WealthSnapshot');
const { protect } = require('../middleware/auth');
const { wealthSnapshotSchema } = require('../utils/validation');

const router = express.Router();
router.use(protect);

// GET net worth growth chart data (last 12 weeks)
router.get('/growth', async (req, res) => {
  try {
    const snapshots = await WealthSnapshot.find({ user: req.user._id, source: 'manual' })
      .sort({ snapshotDate: -1 })
      .limit(52); // Last year of weekly data
    
    res.json(snapshots.reverse()); // Chronological order for charts
  } catch (err) {
    console.error('GET /wealth/growth error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST create/update wealth snapshot (call after major transactions)
router.post('/snapshot', async (req, res) => {
  try {
    const validated = wealthSnapshotSchema.parse(req.body);
    const snapshotDate = new Date();
    snapshotDate.setUTCHours(0, 0, 0, 0);
    const totalAssets = validated.totalSavings + validated.totalInvestments + validated.otherAssets;
    const netWorth = totalAssets - validated.totalLiabilities;
    
    const snapshot = await WealthSnapshot.findOneAndUpdate(
      { user: req.user._id, snapshotDate, source: 'manual' },
      {
        ...validated,
        totalAssets,
        netWorth,
        source: 'manual'
      },
      { upsert: true, new: true, runValidators: true }
    );

    res.status(201).json(snapshot);
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: err.issues.map(issue => issue.message).join(', ') });
    }
    console.error('POST /wealth/snapshot error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;