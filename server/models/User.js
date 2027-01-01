const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 8 },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  isDemo: { type: Boolean, default: false },
  
  passwordResetToken: String,
  passwordResetExpires: Date,
  isEmailVerified: { type: Boolean, default: false },
  emailVerificationToken: String,
  emailVerificationExpires: Date,
  otpCode: String,        // Hashed OTP stored in DB
  otpExpiresAt: Date, 
  // Personal Financial Profile (from User Module)
  financialProfile: {
    monthlyBudget: { type: Number, default: 0 },
    currency: { type: String, default: 'USD' },
    riskTolerance: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' }
  },
  lastActiveAt: Date,
  sessionVersion: { type: String, default: 'v1.0.0' },
  tokenVersion: { type: Number, default: 0 },

  // Income Sources (from User Module)
  incomeSources: [{
    source: { type: String, required: true }, // e.g., "Salary", "Freelance"
    amount: { type: Number, required: true },
    frequency: { type: String, enum: ['weekly', 'bi-weekly', 'monthly'], default: 'monthly' }
  }]
}, { timestamps: true });

// Hash password before saving
// Hash password before saving (FIXED)
// Hash password before saving (FIXED)
// Hash password before saving (Mongoose 8.x Compatible)
userSchema.pre('save', async function() {
  // Only hash if password was modified
  if (!this.isModified('password')) return;
  
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  // Do NOT call next() - Mongoose handles async completion automatically
});
userSchema.methods.generateOTP = function() {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  this.otpCode = crypto.createHash('sha256').update(otp).digest('hex'); // ✅ Uses imported crypto
  this.otpExpiresAt = Date.now() + 10 * 60 * 1000;
  return otp;
};

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};
userSchema.methods.createPasswordResetToken = function() {
  const resetToken = crypto.randomBytes(32).toString('hex');
  
  // Store hashed version in DB (security best practice)
  this.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
  
  // Token expires in 10 minutes
  this.passwordResetExpires = Date.now() + 10 * 60 * 1000;
  
  return resetToken; // Return unhashed token to send to user
};
module.exports = mongoose.model('User', userSchema);