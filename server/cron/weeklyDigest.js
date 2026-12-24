const cron = require('node-cron');
const { sendWeeklyDigest } = require('../services/emailService');

// Run every Monday at 9:00 AM local time
cron.schedule('0 9 * * 1', async () => {
  console.log('Triggering weekly financial digest...');
  try {
    await sendWeeklyDigest();
    console.log('Weekly digest completed');
  } catch (err) {
    console.error('Weekly digest failed:', err);
  }
}, { scheduled: true, timezone: process.env.TZ || 'Asia/Kolkata' });

console.log('📅 Weekly digest cron registered (Mondays @ 9AM)');