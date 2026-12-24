const express = require('express');
const WealthSnapshot = require('../models/WealthSnapshot');
const Transaction = require('../models/Transaction');
const SavingsGoal = require('../models/SavingsGoal');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// GET net worth growth chart data (last 12 weeks)
router.get('/growth', async (req, res) => {
  try {
    const snapshots = await WealthSnapshot.find({ user: req.user._id })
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
    const { totalSavings, totalInvestments, totalAssets, totalLiabilities } = req.body;
    
    if (totalSavings === undefined || totalInvestments === undefined) {
      return res.status(400).json({ error: 'Savings and investments required' });
    }

    const netWorth = (totalAssets || 0) - (totalLiabilities || 0);
    
    const snapshot = await WealthSnapshot.findOneAndUpdate(
      { user: req.user._id, snapshotDate: new Date() },
      { 
        totalSavings, 
        totalInvestments, 
        totalAssets: totalAssets || (totalSavings + totalInvestments),
        totalLiabilities: totalLiabilities || 0,
        netWorth 
      },
      { upsert: true, new: true }
    );

    res.status(201).json(snapshot);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;