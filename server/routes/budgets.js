const express = require('express');
const Budget = require('../models/Budget');
const Transaction = require('../models/Transaction');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// GET all budgets for current month
router.get('/', async (req, res) => {
  try {
    const currentMonth = new Date().toISOString().slice(0, 7); // "2026-12"
    const budgets = await Budget.find({ user: req.user._id, month: currentMonth });
    
    // Calculate actual spending per category
    const startDate = new Date(currentMonth + '-01');
    const spending = await Transaction.aggregate([
      { $match: { 
          user: req.user._id, 
          type: 'expense', 
          date: { $gte: startDate } 
      }},
      { $group: { _id: '$category', spent: { $sum: '$amount' } } }
    ]);
    
    const spendingMap = {};
    spending.forEach(s => spendingMap[s._id] = s.spent);
    
    // Merge budgets with actual spending
    const result = budgets.map(b => ({
      ...b.toObject(),
      spent: spendingMap[b.category] || 0,
      remaining: Math.max(0, b.monthlyLimit - (spendingMap[b.category] || 0)),
      percentUsed: Math.min(100, ((spendingMap[b.category] || 0) / b.monthlyLimit) * 100)
    }));
    
    res.json(result);
  } catch (err) {
    console.error('GET /budgets error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST/PUT create or update budget
router.post('/', async (req, res) => {
  try {
    const { category, monthlyLimit } = req.body;
    const currentMonth = new Date().toISOString().slice(0, 7);
    
    if (!category || !monthlyLimit || monthlyLimit <= 0) {
      return res.status(400).json({ error: 'Valid category and limit required' });
    }
    
    const budget = await Budget.findOneAndUpdate(
      { user: req.user._id, category, month: currentMonth },
      { monthlyLimit },
      { upsert: true, new: true, runValidators: true }
    );
    
    res.status(201).json(budget);
  } catch (err) {
    console.error('POST /budgets error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;