const express = require('express');
const SavingsGoal = require('../models/SavingsGoal');
const { protect } = require('../middleware/auth');
const { savingsGoalSchema } = require('../utils/validation');

const router = express.Router();
router.use(protect);

// GET all goals
router.get('/', async (req, res) => {
  try {
    const goals = await SavingsGoal.find({ user: req.user._id }).sort({ deadline: 1 });
    res.json(goals);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST create goal
router.post('/', async (req, res) => {
  try {
    const validated = savingsGoalSchema.parse(req.body);
    const goal = await SavingsGoal.create({ ...validated, user: req.user._id });
    res.status(201).json(goal);
  } catch (err) {
    if (err.name === 'ZodError' && Array.isArray(err.errors)) {
      return res.status(400).json({ error: err.errors.map(e => e.message).join(', ') });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT update progress (add funds)
router.put('/:id/contribute', async (req, res) => {
  try {
    const { amount } = req.body;
    if (!amount || amount <= 0) return res.status(400).json({ error: 'Valid amount required' });

    const goal = await SavingsGoal.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $inc: { currentAmount: amount } },
      { new: true }
    );
    if (!goal) return res.status(404).json({ error: 'Goal not found' });
    res.json(goal);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE goal
router.delete('/:id', async (req, res) => {
  try {
    const goal = await SavingsGoal.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!goal) return res.status(404).json({ error: 'Not found' });
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;