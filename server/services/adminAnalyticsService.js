const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Habit = require('../models/Habit');
const SavingsGoal = require('../models/SavingsGoal');

/**
 * Calculates core platform KPIs for Admin Dashboard
 */
exports.getPlatformAnalytics = async () => {
  const totalUsers = await User.countDocuments();
  
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const activeUsers = await User.countDocuments({ lastActiveAt: { $gte: thirtyDaysAgo } });

  const activeHabitFilter = {
    $or: [
      { status: 'active' },
      { status: { $exists: false } }
    ]
  };
  const habits = await Habit.find(activeHabitFilter);
  const expectedCompletions = habits.reduce((total, habit) => {
    if (habit.frequency === 'daily') return total + 30;
    if (habit.frequency === 'weekly') return total + 5;
    return total + 1;
  }, 0);
  const completedCompletions = habits.reduce((total, habit) => {
    return total + (habit.completionDates || []).filter(date => date >= thirtyDaysAgo).length;
  }, 0);
  const habitCompletionRate = expectedCompletions
    ? Math.round(Math.min(100, completedCompletions / expectedCompletions * 100))
    : 0;

  // 3. Average Savings Goal Progress
  const goals = await SavingsGoal.find({ status: 'active' });
  let totalProgress = 0;
  if (goals.length > 0) {
    goals.forEach(g => {
      totalProgress += Math.min(100, (g.currentAmount / g.targetAmount) * 100);
    });
  }
  const avgGoalProgress = goals.length ? Math.round(totalProgress / goals.length) : 0;

  // 4. Monthly Financial Activity
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  const monthlyStats = await Transaction.aggregate([
    { $match: { date: { $gte: startOfMonth } } },
    { $group: { _id: '$type', totalAmount: { $sum: '$amount' } } }
  ]);

  return {
    totalUsers,
    activeUsers,
    habitCompletionRate,
    avgGoalProgress,
    monthlyIncome: monthlyStats.find(s => s._id === 'income')?.totalAmount || 0,
    monthlyExpense: monthlyStats.find(s => s._id === 'expense')?.totalAmount || 0
  };
};

/**
 * Generates CSV content for "Generate Analytics Reports" requirement
 */
exports.generateAnalyticsCSV = (stats) => {
  const headers = ['Metric', 'Value'];
  const rows = [
    ['Total Users', stats.totalUsers],
    ['Users Active in Last 30 Days', stats.activeUsers],
    ['Habit Completion Rate (%)', stats.habitCompletionRate],
    ['Avg Savings Goal Progress (%)', stats.avgGoalProgress],
    ['Monthly Income (Unconverted)', stats.monthlyIncome],
    ['Monthly Expenses (Unconverted)', stats.monthlyExpense],
    ['Net Monthly Cashflow (Unconverted)', stats.monthlyIncome - stats.monthlyExpense],
    ['Report Generated On', new Date().toISOString()]
  ];

  return [
    headers.join(','),
    ...rows.map(row => row.join(','))
  ].join('\n');
};