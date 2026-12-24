require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

// 🛑 SAFETY GUARD: Prevent running in test environment
if (process.env.NODE_ENV === 'test') {
  console.error('🛑 BLOCKED: Cannot run scripts in test mode');
  process.exit(1);
}

const promoteAdmin = async () => {
  try {
    // Connect to your Cloud Atlas DB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB Atlas');

    // REPLACE THIS with the email of the user you want to make admin
    const targetEmail = 'adityaguddad12@gmail.com'; 
    
    const user = await User.findOneAndUpdate(
      { email: targetEmail },
      { role: 'admin' },
      { new: true } // Return the updated document
    );

    if (user) {
      console.log(`🚀 SUCCESS: ${user.name} is now an Admin!`);
      console.log(`   Email: ${user.email}`);
      console.log(`   Role: ${user.role}`);
    } else {
      console.log(`❌ User with email '${targetEmail}' not found.`);
      console.log('   Tip: Register a new user first, then run this script.');
    }

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
};

promoteAdmin();