jest.mock('../models/Habit', () => ({
  find: jest.fn()
}));

const Habit = require('../models/Habit');
const { getDueHabits } = require('../services/reminderService');
const { calculateStreak } = require('../utils/habitSchedule');

describe('habit schedule', () => {
  afterEach(() => {
    jest.useRealTimers();
    jest.clearAllMocks();
  });

  it('starts a daily streak over after a missed day', () => {
    expect(calculateStreak([
      new Date('2027-01-01T12:00:00Z'),
      new Date('2027-01-02T12:00:00Z'),
      new Date('2027-01-04T12:00:00Z')
    ], 'daily')).toBe(1);
  });

  it('keeps a weekly streak across consecutive weeks', () => {
    expect(calculateStreak([
      new Date('2026-12-21T12:00:00Z'),
      new Date('2026-12-28T12:00:00Z'),
      new Date('2027-01-04T12:00:00Z')
    ], 'weekly')).toBe(3);
  });

  it('reminds for incomplete habits throughout their current period', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2027-01-05T12:00:00Z'));
    Habit.find.mockResolvedValue([
      { _id: 'daily-due', frequency: 'daily', lastCompleted: new Date('2027-01-04T12:00:00Z') },
      { _id: 'daily-done', frequency: 'daily', lastCompleted: new Date('2027-01-05T09:00:00Z') },
      { _id: 'weekly-done', frequency: 'weekly', lastCompleted: new Date('2027-01-04T09:00:00Z') },
      { _id: 'weekly-due', frequency: 'weekly', lastCompleted: new Date('2026-12-28T09:00:00Z') },
      { _id: 'monthly-done', frequency: 'monthly', lastCompleted: new Date('2027-01-01T09:00:00Z') },
      { _id: 'monthly-due', frequency: 'monthly', lastCompleted: new Date('2026-12-01T09:00:00Z') }
    ]);

    const dueHabits = await getDueHabits('user-1');

    expect(dueHabits.map(habit => habit._id)).toEqual(['daily-due', 'weekly-due', 'monthly-due']);
    expect(Habit.find).toHaveBeenCalledWith({
      user: 'user-1',
      $or: [
        { status: 'active' },
        { status: { $exists: false } }
      ]
    });
  });
});
