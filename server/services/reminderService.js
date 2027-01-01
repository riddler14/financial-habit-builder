const Habit = require('../models/Habit');
const { samePeriod } = require('../utils/habitSchedule');

// Keep uncompleted habits visible for the full period in which they are due.
exports.getDueHabits = async (userId) => {
  const today = new Date();

  const habits = await Habit.find({ 
    user: userId, 
    $or: [
      { status: 'active' },
      { status: { $exists: false } }
    ]
  });

  return habits.filter(habit => {
    return !habit.lastCompleted || !samePeriod(habit.lastCompleted, today, habit.frequency);
  });
};