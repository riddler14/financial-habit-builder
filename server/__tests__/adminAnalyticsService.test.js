jest.mock('../models/User', () => ({
  countDocuments: jest.fn()
}));
jest.mock('../models/Transaction', () => ({
  aggregate: jest.fn()
}));
jest.mock('../models/Habit', () => ({
  find: jest.fn()
}));
jest.mock('../models/SavingsGoal', () => ({
  find: jest.fn()
}));

const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Habit = require('../models/Habit');
const SavingsGoal = require('../models/SavingsGoal');
const { getPlatformAnalytics } = require('../services/adminAnalyticsService');

describe('platform analytics', () => {
  afterEach(() => jest.clearAllMocks());

  it('counts recent logins and measures habit completions by frequency', async () => {
    User.countDocuments
      .mockResolvedValueOnce(12)
      .mockResolvedValueOnce(4);
    Habit.find.mockResolvedValue([
      {
        frequency: 'daily',
        completionDates: Array.from({ length: 15 }, () => new Date())
      },
      {
        frequency: 'weekly',
        completionDates: [new Date(), new Date()]
      }
    ]);
    SavingsGoal.find.mockResolvedValue([
      { currentAmount: 120, targetAmount: 100 }
    ]);
    Transaction.aggregate.mockResolvedValue([
      { _id: 'income', totalAmount: 4000 },
      { _id: 'expense', totalAmount: 1500 }
    ]);

    const result = await getPlatformAnalytics();

    expect(result.totalUsers).toBe(12);
    expect(result.activeUsers).toBe(4);
    expect(result.habitCompletionRate).toBe(49);
    expect(result.avgGoalProgress).toBe(100);
    expect(result.monthlyIncome).toBe(4000);
    expect(result.monthlyExpense).toBe(1500);
  });
});
