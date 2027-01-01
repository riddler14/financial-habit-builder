const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '..', '.env') });

if (process.env.NODE_ENV !== 'development') {
  console.error('Demo data can only be seeded with NODE_ENV=development.');
  process.exit(1);
}

const mongoose = require('mongoose');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Habit = require('../models/Habit');
const SavingsGoal = require('../models/SavingsGoal');
const WealthSnapshot = require('../models/WealthSnapshot');
const connectDB = require('../config/db');

const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);
const monthStart = (offset) => {
  const date = new Date();
  date.setUTCDate(1);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCMonth(date.getUTCMonth() - offset);
  return date;
};

async function createDemoUser() {
  const email = process.env.DEMO_USER_EMAIL;
  const password = process.env.DEMO_USER_PASSWORD;
  if (!email || !password) {
    throw new Error('Set DEMO_USER_EMAIL and DEMO_USER_PASSWORD to create a dedicated demo account.');
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    if (!existing.isDemo) throw new Error('Refusing to add demo records to a non-demo user.');
    return existing;
  }

  return User.create({
    name: 'Demo User',
    email,
    password,
    role: 'user',
    isDemo: true,
    isEmailVerified: true
  });
}

async function seedDatabase() {
  await connectDB();
  const user = await createDemoUser();

  if (await Transaction.countDocuments({ user: user._id }) === 0) {
    await Transaction.create([
      { user: user._id, type: 'income', amount: 4200, category: 'salary', source: 'Monthly salary', description: 'Monthly salary', date: daysAgo(4) },
      { user: user._id, type: 'expense', amount: 1450, category: 'rent', description: 'Apartment rent', date: daysAgo(8) },
      { user: user._id, type: 'expense', amount: 186.42, category: 'food', description: 'Weekly groceries', date: daysAgo(3) },
      { user: user._id, type: 'expense', amount: 74.5, category: 'transport', description: 'Transit pass', date: daysAgo(2) },
      { user: user._id, type: 'income', amount: 320, category: 'freelance', source: 'Freelance design', description: 'Project payment', date: daysAgo(1) }
    ]);
  }

  if (await Habit.countDocuments({ user: user._id }) === 0) {
    const dailyDates = Array.from({ length: 10 }, (_, index) => daysAgo(index));
    const weeklyDates = Array.from({ length: 4 }, (_, index) => daysAgo(index * 7));
    await Habit.create([
      {
        user: user._id,
        name: 'Review daily spending',
        frequency: 'daily',
        status: 'active',
        streak: dailyDates.length,
        lastCompleted: dailyDates[0],
        completionDates: dailyDates
      },
      {
        user: user._id,
        name: 'Check weekly budget',
        frequency: 'weekly',
        status: 'active',
        streak: weeklyDates.length,
        lastCompleted: weeklyDates[0],
        completionDates: weeklyDates
      }
    ]);
  }

  if (await SavingsGoal.countDocuments({ user: user._id }) === 0) {
    await SavingsGoal.create([
      { user: user._id, name: 'Emergency fund', targetAmount: 5000, currentAmount: 1850, category: 'emergency' },
      { user: user._id, name: 'Summer trip', targetAmount: 2200, currentAmount: 640, category: 'vacation' }
    ]);
  }

  if (await WealthSnapshot.countDocuments({ user: user._id, source: 'manual' }) === 0) {
    const balances = [
      { totalSavings: 1150, totalInvestments: 620, otherAssets: 100, totalLiabilities: 480 },
      { totalSavings: 1420, totalInvestments: 670, otherAssets: 100, totalLiabilities: 460 },
      { totalSavings: 1850, totalInvestments: 730, otherAssets: 100, totalLiabilities: 430 }
    ];
    await WealthSnapshot.create(balances.map((snapshot, index) => {
      const totalAssets = snapshot.totalSavings + snapshot.totalInvestments + snapshot.otherAssets;
      return {
        user: user._id,
        ...snapshot,
        totalAssets,
        netWorth: totalAssets - snapshot.totalLiabilities,
        snapshotDate: monthStart(2 - index),
        source: 'manual'
      };
    }));
  }

  console.log('Demo data seeded without deleting or overwriting existing user records.');
}

seedDatabase()
  .catch((error) => {
    console.error('Demo seeding failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });