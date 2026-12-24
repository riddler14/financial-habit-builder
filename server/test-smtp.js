require('dotenv').config();
const nodemailer = require('nodemailer');

console.log('🔍 Testing SMTP Config...');
console.log('USER:', process.env.EMAIL_USER);
console.log('PASS LENGTH:', process.env.EMAIL_APP_PASS?.length || 'MISSING');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_APP_PASS
  }
});

transporter.verify((error) => {
  if (error) {
    console.error('❌ FAILED:', error.message);
    if (error.message.includes('Invalid login')) {
      console.log('💡 FIX: Regenerate App Password at myaccount.google.com/apppasswords');
    } else if (error.message.includes('connect ECONNREFUSED')) {
      console.log('💡 FIX: Check firewall/antivirus blocking port 587');
    }
  } else {
    console.log('✅ SUCCESS: SMTP connected!');
    // Send test email to yourself
    transporter.sendMail({
      from: `"Test" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_USER,
      subject: 'FinHabit SMTP Test',
      text: 'Verification emails should now work!'
    }).then(() => console.log('📧 Test email sent!')).catch(e => console.error(e));
  }
});