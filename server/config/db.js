const mongoose = require('mongoose');

const connectDB = async () => {
  // 🛑 CHECK TEST MODE FIRST - Before ANY connection attempt
  if (process.env.NODE_ENV === 'test') {
    console.warn('⚠️  [TEST MODE] DB connection skipped - using in-memory DB');
    return; 
  }

  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;