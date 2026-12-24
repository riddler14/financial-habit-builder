// 🛑 MANDATORY SAFETY GUARD - MUST BE FIRST EXECUTABLE LINE
if (process.env.NODE_ENV === 'test') {
  console.error('🛑 BLOCKED: Cannot run seed scripts in test mode');
  process.exit(1);
}

const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

// Load env from server folder explicitly
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const WealthSnapshot = require('../models/WealthSnapshot');
const User = require('../models/User');

const seedWealth = async () => {
  try {
    // Double-check NODE_ENV before connecting
    if (process.env.NODE_ENV === 'test') {
      throw new Error('Safety guard failed: Attempted to connect in test mode');
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB Connected');

    // Find admin user (or create one if missing)
    let user = await User.findOne({ email: 'aditya@example.com' });
    if (!user) {
      console.log('⚠️ Admin user not found. Skipping wealth seeding.');
      return;
    }

    // Generate 12 weekly snapshots going back 3 months
    const snapshots = [];
    const now = new Date();
    let baseNetWorth = 15000;
    
    for (let i = 11; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - (i * 7));
      
      // Simulate realistic growth with some volatility
      const growth = Math.random() * 800 - 200; // -$200 to +$600 weekly change
      baseNetWorth += growth;
      
      snapshots.push({
        user: user._id,
        snapshotDate: date,
        totalSavings: baseNetWorth * 0.4,
        totalInvestments: baseNetWorth * 0.35,
        totalAssets: baseNetWorth * 0.95,
        totalLiabilities: baseNetWorth * 0.05,
        netWorth: Math.round(baseNetWorth * 100) / 100
      });
    }

    // Upsert: update existing or insert new
    for (const snap of snapshots) {
      await WealthSnapshot.findOneAndUpdate(
        { user: snap.user, snapshotDate: snap.snapshotDate },
        snap,
        { upsert: true, new: true }
      );
    }

    console.log(`✅ Seeded ${snapshots.length} wealth snapshots for ${user.name}`);
  } catch (err) {
    console.error('❌ Seeding failed:', err);
  } finally {
    mongoose.disconnect();
  }
};

seedWealth();