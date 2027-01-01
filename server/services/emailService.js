const nodemailer = require('nodemailer');
const Transaction = require('../models/Transaction');
const Habit = require('../models/Habit');
const User = require('../models/User');

// ✅ REUSABLE GMAIL TRANSPORTER
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_APP_PASS
  }
});

transporter.verify((error) => {
  if (error) console.error('❌ Gmail SMTP connection failed:', error.message);
  else console.log('✅ Gmail SMTP ready for sending emails');
});

/**
 * Unified email sender supporting both OTP and Link verification
 * @param {string} toEmail - Recipient email
 * @param {object} options - Either { otp: '123456' } OR { verifyUrl: 'https://...' }
 */
exports.sendVerificationEmail = async (toEmail, options) => {
  try {
    let subject, html;

    if (options?.otp) {
      // ✅ OTP EMAIL TEMPLATE
      subject = 'Your FinHabit Verification Code';
      html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; text-align: center;">
          <h2 style="color: #2563eb;">FinHabit Verification</h2>
          <p>Please use the following 6-digit code to verify your account:</p>
          <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0; font-size: 32px; letter-spacing: 8px; font-weight: bold; color: #2563eb;">
            ${options.otp}
          </div>
          <p style="color: #6b7280; font-size: 14px;">This code expires in 10 minutes.</p>
        </div>
      `;
    } else if (options?.verifyUrl) {
      // ✅ LINK-BASED EMAIL TEMPLATE (For password resets)
      subject = 'Verify Your FinHabit Account';
      html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #2563eb;">Welcome to FinHabit! 🎉</h2>
          <p>Please verify your email address to activate your account.</p>
          <a href="${options.verifyUrl}" 
             style="display: inline-block; background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; margin: 20px 0;">
            Verify Email Address
          </a>
          <p style="color: #6b7280; font-size: 14px; margin-top: 20px;">
            Link expires in 24 hours. If button fails:<br/>
            <span style="word-break: break-all; color: #2563eb;">${options.verifyUrl}</span>
          </p>
        </div>
      `;
    } else {
      throw new Error('Either otp or verifyUrl must be provided');
    }

    await transporter.sendMail({
      from: `"FinHabit" <${process.env.EMAIL_USER}>`,
      to: toEmail,
      subject,
      html
    });

    console.log(`✅ Verification email sent to ${toEmail}`);
    return true;
  } catch (err) {
    console.error('❌ Verification email failed:', err.message);
    return false;
  }
};

exports.sendPasswordResetEmail = async (toEmail, resetUrl) => {
  try {
    await transporter.sendMail({
      from: `"FinHabit" <${process.env.EMAIL_USER}>`,
      to: toEmail,
      subject: 'Reset your FinHabit password',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #2563eb;">Password reset</h2>
          <p>Use the link below to choose a new password. This link expires in 10 minutes.</p>
          <a href="${resetUrl}" style="display: inline-block; background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; margin: 20px 0;">
            Reset password
          </a>
        </div>
      `
    });
    return true;
  } catch (err) {
    console.error('Password reset email failed:', err.message);
    return false;
  }
};

// ✅ WEEKLY DIGEST (Unchanged)
const generateDigestHTML = (userName, metrics) => `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
    <h2 style="color: #2563eb;">FinHabit Weekly Summary</h2>
    <p>Hi ${userName}, here's your financial snapshot for the week:</p>
    
    <div style="background: #f9fafb; padding: 15px; border-radius: 8px; margin: 20px 0;">
      <h3 style="margin-top: 0;">💰 Spending Overview</h3>
      <p>Total Expenses: <strong>$${metrics.totalExpenses.toFixed(2)}</strong></p>
      <p>Top Category: <strong>${metrics.topCategory || 'N/A'}</strong> ($${metrics.topCategoryAmount?.toFixed(2) || '0'})</p>
    </div>

    <div style="background: #f0fdf4; padding: 15px; border-radius: 8px; margin: 20px 0;">
      <h3 style="margin-top: 0; color: #16a34a;">🔥 Habit Streaks</h3>
      ${metrics.habits.map(h => `
        <p style="margin: 5px 0;">${h.name}: <strong>${h.streak} day streak</strong></p>
      `).join('')}
      ${metrics.habits.length === 0 ? '<p>No active habits yet.</p>' : ''}
    </div>

    <p style="color: #6b7280; font-size: 12px; margin-top: 30px;">
      You received this because you're subscribed to FinHabit updates. 
      <a href="${process.env.FRONTEND_URL}/settings" style="color: #2563eb;">Manage preferences</a>
    </p>
  </div>
`;

exports.sendWeeklyDigest = async () => {
  try {
    const users = await User.find({ role: { $ne: 'admin' } });
    
    for (const user of users) {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      
      const [expenses, habits] = await Promise.all([
        Transaction.aggregate([
          { $match: { user: user._id, type: 'expense', date: { $gte: sevenDaysAgo } } },
          { $group: { _id: '$category', total: { $sum: '$amount' } } },
          { $sort: { total: -1 } }
        ]),
        Habit.find({ user: user._id }).sort({ streak: -1 }).limit(3)
      ]);

      const totalExpenses = expenses.reduce((sum, e) => sum + e.total, 0);
      const topCategory = expenses[0];
      
      const html = generateDigestHTML(user.name, {
        totalExpenses,
        topCategory: topCategory?._id,
        topCategoryAmount: topCategory?.total,
        habits: habits.map(h => ({ name: h.name, streak: h.streak }))
      });

      await transporter.sendMail({
        from: `"FinHabit" <${process.env.EMAIL_USER}>`,
        to: user.email,
        subject: `Your Weekly Financial Summary 📊`,
        html
      });
      
      console.log(`✅ Digest sent to ${user.email}`);
    }
  } catch (err) {
    console.error('❌ Email digest failed:', err);
  }
};