const Habit = require('../models/Habit');

// Check which habits are due TODAY based on frequency
exports.getDueHabits = async (userId) => {
  const today = new Date();
  const dayOfWeek = today.getDay(); // 0=Sun, 1=Mon...
  const dayOfMonth = today.getDate();
  
  const habits = await Habit.find({ 
    user: userId, 
    status: 'active' 
  });

  return habits.filter(habit => {
    if (habit.frequency === 'daily') return true;
    if (habit.frequency === 'weekly') return dayOfWeek === 1; // Monday
    if (habit.frequency === 'monthly') return dayOfMonth === 1; // 1st of month
    return false;
  });
};