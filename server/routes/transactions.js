const express = require('express');
const Transaction = require('../models/Transaction');
const WealthSnapshot = require('../models/WealthSnapshot');
const { protect } = require('../middleware/auth');
const { transactionSchema, transactionUpdateSchema } = require('../utils/validation');

const router = express.Router();
router.use(protect);

// HELPER: Auto-generate wealth snapshot based on current DB state
const updateWealthSnapshot = async (userId) => {
  try {
    const [incomeRes, expenseRes] = await Promise.all([
      Transaction.aggregate([
        { $match: { user: userId, type: 'income' } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Transaction.aggregate([
        { $match: { user: userId, type: 'expense' } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ])
    ]);

    const totalIncome = incomeRes[0]?.total || 0;
    const totalExpense = expenseRes[0]?.total || 0;
    const netSavings = totalIncome - totalExpense;

    const totalSavings = Math.max(0, netSavings * 0.7); 
    const totalInvestments = totalIncome * 0.2; 
    const totalLiabilities = Math.max(0, totalExpense - (totalIncome * 0.5)); 
    
    await WealthSnapshot.findOneAndUpdate(
      { user: userId, snapshotDate: new Date() },
      {
        totalSavings,
        totalInvestments,
        totalAssets: totalSavings + totalInvestments,
        totalLiabilities,
        netWorth: totalSavings + totalInvestments - totalLiabilities
      },
      { upsert: true, new: true }
    );
  } catch (err) {
    console.error('Auto-wealth snapshot failed:', err);
  }
};

// NEW HELPER: Detect recurring transaction patterns
const detectRecurringPatterns = async (userId) => {
  try {
    const now = new Date();
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 6, 1);
    
    const transactions = await Transaction.find({
      user: userId,
      type: 'expense',
      date: { $gte: sixMonthsAgo }
    }).sort({ date: 1 });

    const patterns = {};
    
    transactions.forEach(tx => {
      // Composite key to avoid false positives
      const key = `${tx.description?.toLowerCase().trim()}|${tx.category}|${Math.round(tx.amount)}`;
      if (!patterns[key]) {
        patterns[key] = { 
          description: tx.description, 
          category: tx.category, 
          amount: tx.amount, 
          dates: [], 
          count: 0 
        };
      }
      patterns[key].dates.push(new Date(tx.date));
      patterns[key].count++;
    });

    const recurring = [];
    Object.values(patterns).forEach(p => {
      if (p.count < 2) return;
      
      // Calculate average interval between transactions
      let totalDays = 0;
      for (let i = 1; i < p.dates.length; i++) {
        totalDays += (p.dates[i] - p.dates[i-1]) / (1000 * 60 * 60 * 24);
      }
      const avgInterval = Math.round(totalDays / (p.dates.length - 1));
      
      // Check consistency (±3 days variance)
      const isConsistent = p.dates.every((d, i) => {
        if (i === 0) return true;
        const actual = (d - p.dates[i-1]) / (1000 * 60 * 60 * 24);
        return Math.abs(actual - avgInterval) <= 3;
      });
      
      // Map to common financial cycles
      if (isConsistent && [7, 14, 30, 90, 365].some(cycle => Math.abs(avgInterval - cycle) <= 5)) {
        recurring.push({
          description: p.description,
          category: p.category,
          amount: p.amount,
          frequency: avgInterval <= 10 ? 'weekly' : avgInterval <= 20 ? 'biweekly' : avgInterval <= 40 ? 'monthly' : 'quarterly',
          nextDue: new Date(p.dates[p.dates.length - 1].getTime() + avgInterval * 86400000)
        });
      }
    });

    return recurring.sort((a, b) => a.nextDue - b.nextDue);
  } catch (err) {
    console.error('Recurring detection error:', err);
    return [];
  }
};

// GET all transactions + RECURRING SUGGESTIONS
router.get('/', async (req, res) => {
  try {
    const { type, category, startDate, endDate, page = 1, limit = 20 } = req.query;
    const filter = { user: req.user._id };
    if (type) filter.type = type;
    if (category) filter.category = category;
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }
    
    // Run transactions query and pattern detection in parallel
    const [transactions, total, recurring] = await Promise.all([
      Transaction.find(filter).sort({ date: -1 }).skip((page - 1) * limit).limit(parseInt(limit)),
      Transaction.countDocuments(filter),
      detectRecurringPatterns(req.user._id)
    ]);
    
    res.json({ 
      transactions, 
      pagination: { currentPage: parseInt(page), totalPages: Math.ceil(total / limit), totalItems: total },
      recurringSuggestions: recurring // NEW FIELD
    });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// POST create transaction + AUTO SNAPSHOT
router.post('/', async (req, res) => {
  try {
    const validated = transactionSchema.parse(req.body);
    const transaction = await Transaction.create({ ...validated, user: req.user._id });
    await updateWealthSnapshot(req.user._id);
    res.status(201).json(transaction);
  } catch (error) {
    if (error.name === 'ZodError') return res.status(400).json({ error: error.errors.map(e => e.message).join(', ') });
    res.status(500).json({ error: error.message });
  }
});

// GET summary for charts
router.get('/summary', async (req, res) => {
  try {
    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    const summary = await Transaction.aggregate([
      { $match: { user: req.user._id, date: { $gte: startDate } } },
      { $group: { _id: { type: '$type', category: '$category' }, totalAmount: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { '_id.type': 1, totalAmount: -1 } }
    ]);
    res.json(summary);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// PUT update transaction + AUTO SNAPSHOT
router.put('/:id', async (req, res) => {
  try {
    const validated = transactionUpdateSchema.parse(req.body);
    const transaction = await Transaction.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id }, 
      validated, 
      { new: true, runValidators: true }
    );
    
    if (!transaction) return res.status(404).json({ error: 'Transaction not found' });
    await updateWealthSnapshot(req.user._id);
    res.json(transaction);
  } catch (err) {
    if (err.name === 'ZodError' && Array.isArray(err.errors)) {
      return res.status(400).json({ error: err.errors.map(e => e.message).join(', ') });
    }
    console.error('PUT /transactions/:id error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE transaction + AUTO SNAPSHOT
router.delete('/:id', async (req, res) => {
  try {
    const transaction = await Transaction.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!transaction) return res.status(404).json({ error: 'Not found' });
    await updateWealthSnapshot(req.user._id);
    res.json({ message: 'Deleted' });
  } catch (error) { res.status(500).json({ error: error.message }); }
});
// ADD THIS ROUTE at the bottom of transactions.js (before module.exports)

router.get('/export', async (req, res) => {
  try {
    const { format = 'csv', startDate, endDate } = req.query;
    
    // Build filter with optional date range
    const filter = { user: req.user._id };
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }

    const transactions = await Transaction.find(filter).sort({ date: -1 });

    if (format === 'csv') {
      // Generate CSV content
      const headers = ['Date', 'Type', 'Category', 'Description', 'Amount'];
      const rows = transactions.map(t => [
        new Date(t.date).toISOString().split('T')[0],
        t.type,
        t.category,
        `"${(t.description || '').replace(/"/g, '""')}"`, // Escape quotes
        t.amount.toFixed(2)
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map(r => r.join(','))
      ].join('\n');

      // Set response headers for file download
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=finhabit_transactions_${new Date().toISOString().split('T')[0]}.csv`);
      return res.send(csvContent);
    }

    // Fallback for other formats (future-proofing)
    res.status(400).json({ error: 'Only CSV format is currently supported' });
  } catch (err) {
    console.error('Export error:', err);
    res.status(500).json({ error: 'Failed to generate export' });
  }
});


module.exports = router;