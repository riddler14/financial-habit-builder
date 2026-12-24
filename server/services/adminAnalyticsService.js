const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Habit = require('../models/Habit');
const SavingsGoal = require('../models/SavingsGoal');

/**
 * Calculates core platform KPIs for Admin Dashboard
 */
exports.getPlatformAnalytics = async () => {
  const totalUsers = await User.countDocuments();
  
  // 1. Active Users (Registered in last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const activeUsers = await User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } });

  // 2. Habit Completion Rate (Completed in last 48h / Total Active Habits)
  const twoDaysAgo = new Date();
  twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
  const totalHabits = await Habit.countDocuments({ status: 'active' });
  const completedHabits = await Habit.countDocuments({ 
    status: 'active',
    lastCompleted: { $gte: twoDaysAgo } 
  });
  const habitCompletionRate = totalHabits ? Math.round((completedHabits / totalHabits) * 100) : 0;

  // 3. Average Savings Goal Progress
  const goals = await SavingsGoal.find({ status: 'active' });
  let totalProgress = 0;
  if (goals.length > 0) {
    goals.forEach(g => {
      totalProgress += (g.currentAmount / g.targetAmount) * 100;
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
    ['Active Users (Last 30 Days)', stats.activeUsers],
    ['Habit Completion Rate (%)', stats.habitCompletionRate],
    ['Avg Savings Goal Progress (%)', stats.avgGoalProgress],
    ['Monthly Income', stats.monthlyIncome],
    ['Monthly Expenses', stats.monthlyExpense],
    ['Net Monthly Cashflow', stats.monthlyIncome - stats.monthlyExpense],
    ['Report Generated On', new Date().toISOString()]
  ];

  return [
    headers.join(','),
    ...rows.map(row => row.join(','))
  ].join('\n');
};