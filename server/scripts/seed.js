const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const bcrypt = require('bcryptjs');

// Load env from server folder
dotenv.config({ path: path.join(__dirname, '..', '.env') });

// 🛑 CRITICAL SAFETY GUARD - MUST BE FIRST EXECUTABLE LINE
if (process.env.NODE_ENV === 'test') {
  console.error('🛑 BLOCKED: Cannot run seed scripts in test mode');
  process.exit(1);
}

const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Habit = require('../models/Habit');
const SavingsGoal = require('../models/SavingsGoal');
const WealthSnapshot = require('../models/WealthSnapshot');

const connectDB = require('../config/db');

// ... [rest of your existing seed logic remains identical] ...

async function seedDatabase() {
  try {
    await connectDB();
    
    // Clear existing data (safe for dev ONLY due to guard above)
    console.log('🗑️  Clearing existing data...');
    await Promise.all([
      User.deleteMany({}),
      Transaction.deleteMany({}),
      Habit.deleteMany({}),
      SavingsGoal.deleteMany({}),
      WealthSnapshot.deleteMany({})
    ]);

    // ... [all your user creation, transaction generation, habit seeding, etc.] ...
    
    console.log('\nSEEDING COMPLETED SUCCESSFULLY!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error.message);
    process.exit(1);
  }
}

seedDatabase();