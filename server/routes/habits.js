const express = require('express');
const Habit = require('../models/Habit');
const { protect } = require('../middleware/auth');
const { habitSchema } = require('../utils/validation');
const { getDueHabits } = require('../services/reminderService');
const { calculateStreak, samePeriod } = require('../utils/habitSchedule');
const router = express.Router();
router.use(protect);

// GET all habits for user
router.get('/', async (req, res) => {
  try {
    const habits = await Habit.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(habits);
  } catch (err) {
    console.error('GET /habits error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST create habit
router.post('/', async (req, res) => {
  try {
    const validated = habitSchema.parse(req.body);
    const habit = await Habit.create({ ...validated, user: req.user._id });
    res.status(201).json(habit);
  } catch (err) {
    if (err.name === 'ZodError' && Array.isArray(err.errors)) {
      return res.status(400).json({ error: err.errors.map(e => e.message).join(', ') });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT toggle completion (updates streak)
router.put('/:id/toggle', async (req, res) => {
  try {
    const habit = await Habit.findOne({ _id: req.params.id, user: req.user._id });
    if (!habit) return res.status(404).json({ error: 'Habit not found' });
    if (habit.status !== 'active') {
      return res.status(400).json({ error: 'Paused habits cannot be completed' });
    }

    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const completedToday = habit.lastCompleted?.toISOString().split('T')[0] === today;
    const completedThisPeriod = habit.lastCompleted &&
      samePeriod(habit.lastCompleted, now, habit.frequency);

    if (completedThisPeriod && !completedToday) {
      return res.status(409).json({ error: 'This habit is already complete for this period' });
    }

    if (completedToday) {
      habit.completionDates = habit.completionDates.filter(
        d => d.toISOString().split('T')[0] !== today
      );
      habit.streak = calculateStreak(habit.completionDates, habit.frequency);
      habit.lastCompleted = [...habit.completionDates]
        .sort((a, b) => b - a)[0] || null;
    } else {
      habit.completionDates.push(now);
      habit.streak = calculateStreak(habit.completionDates, habit.frequency);
      habit.lastCompleted = now;
    }

    await habit.save();
    res.json(habit);
  } catch (err) {
    console.error('Toggle error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE habit
router.delete('/:id', async (req, res) => {
  try {
    const habit = await Habit.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!habit) return res.status(404).json({ error: 'Not found' });
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});
router.get('/reminders', protect, async (req, res) => {
  try {
    const dueHabits = await getDueHabits(req.user._id);
    
    // Format for frontend notification display
    const reminders = dueHabits.map(h => ({
      id: h._id,
      name: h.name,
      frequency: h.frequency,
      streak: h.streak,
      message: h.frequency === 'daily'
        ? `Complete "${h.name}" today to maintain your streak.`
        : `Complete your ${h.frequency} habit "${h.name}" to maintain your streak.`
    }));

    res.json(reminders);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch reminders' });
  }
});
module.exports = router;