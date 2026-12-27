const express = require('express');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { registerSchema, loginSchema } = require('../utils/validation');
const { sendVerificationEmail } = require('../services/emailService');

const router = express.Router();

// ✅ MUST MATCH MIDDLEWARE & FRONTEND EXACTLY
const CURRENT_SESSION_VERSION = 'v1.0.2'; 

const generateToken = (id) => 
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

const setAuthCookie = (res, token) => {
  // ✅ NUKE ALL POSSIBLE COOKIE VARIANTS FIRST
  const domains = ['', '.onrender.com'];
  const paths = ['/', '/api'];
  
  domains.forEach(domain => {
    paths.forEach(path => {
      res.clearCookie('token', { 
        path, 
        domain: domain || undefined,
        secure: true,
        httpOnly: true,
        sameSite: 'none'
      });
    });
  });

  // ✅ SET FRESH COOKIE WITH EXACT MATCHING ATTRIBUTES
  res.cookie('token', token, {
    httpOnly: true,
    secure: true,
    sameSite: 'none', 
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/'
  });
};

router.get('/me', protect, (req, res) => {
  console.log('🍪 INCOMING COOKIES:', req.headers.cookie);
  console.log('🔑 PARSED TOKEN:', req.cookies.token);
  console.log('👤 DECODED USER:', req.user?._id);
  res.json({ user: req.user });
});

router.post('/register', async (req, res) => {
  try {
    const validated = registerSchema.parse(req.body);
    
    const existingUser = await User.findOne({ email: validated.email });
    if (existingUser) return res.status(400).json({ error: 'User already exists with this email' });

    const user = await User.create(validated);

    const otp = user.generateOTP();
    console.log('🔐 GENERATED OTP FOR REGISTRATION:', otp);
    
    if (!otp) throw new Error('OTP generation returned undefined');
    
    await user.save({ validateBeforeSave: false });
    await sendVerificationEmail(user.email, { otp }); 

    res.status(201).json({ 
      message: 'Registration successful. Please check your email for 6 digit Verification Code.',
      userId: user._id 
    });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: error.errors.map(e => e.message).join(', ') });
    }
    console.error('❌ Registration error:', error.message);
    res.status(500).json({ error: error.message });
  }
});
// @route   POST /api/auth/force-logout
// @route   POST /api/auth/logout
router.post('/logout', (req, res) => {
  // ✅ NUKE ALL POSSIBLE COOKIE VARIANTS SERVER-SIDE
  const variants = [
    { path: '/', domain: undefined },
    { path: '/api', domain: undefined },
    { path: '/', domain: '.onrender.com' },
    { path: '/api', domain: '.onrender.com' }
  ];

  variants.forEach(v => {
    res.clearCookie('token', {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      ...v
    });
  });

  console.log('🚫 LOGOUT: All token cookie variants cleared');
  res.json({ message: 'Logged out successfully' });
});

// Keep /force-logout as alias for backward compatibility
// @route   POST /api/auth/force-logout
router.post('/force-logout', (req, res) => {
  try {
    // ✅ SAFE COOKIE CLEARING - NO CHAINING, NO COMPLEX ATTRIBUTES
    res.clearCookie('token', { path: '/', domain: '.onrender.com' });
    res.clearCookie('token', { path: '/api', domain: '.onrender.com' });
    res.clearCookie('token', { path: '/', domain: undefined });
    res.clearCookie('token', { path: '/api', domain: undefined });
    
    console.log('🚫 FORCE LOGOUT SUCCESS: All token variants cleared');
    return res.status(200).json({ message: 'Session forcefully terminated' });
  } catch (err) {
    console.error('💥 FORCE LOGOUT CRASHED:', err.message);
    // ✅ FAIL-SAFE: STILL RETURN 200 SO FRONTEND CLEARS LOCAL STATE
    return res.status(200).json({ 
      message: 'Logout processed (server error suppressed)',
      warning: 'Please manually clear browser cookies if session persists'
    });
  }
});
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    
    const user = await User.findOne({ 
      email, 
      otpExpiresAt: { $gt: Date.now() } 
    });

    if (!user) return res.status(400).json({ error: 'Invalid or expired OTP' });

    const hashedOtp = crypto.createHash('sha256').update(otp).digest('hex');
    if (user.otpCode !== hashedOtp) {
      return res.status(400).json({ error: 'Incorrect OTP' });
    }

    user.isEmailVerified = true;
    // ✅ SET SESSION VERSION ON VERIFICATION
    user.sessionVersion = CURRENT_SESSION_VERSION;
    user.otpCode = undefined;
    user.otpExpiresAt = undefined;
    await user.save();

    const token = generateToken(user._id);
    setAuthCookie(res, token);

    res.json({ message: 'Email verified successfully', user });
  } catch (err) {
    console.error('❌ OTP verification error:', err.message);
    res.status(500).json({ error: 'Verification failed' });
  }
});

router.post('/resend-otp', async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    
    if (!user || user.isEmailVerified) {
      return res.status(400).json({ error: 'Cannot resend OTP' });
    }

    const otp = user.generateOTP();
    console.log('🔐 RESENT OTP:', otp);
    
    await user.save({ validateBeforeSave: false });
    await sendVerificationEmail(user.email, { otp });
    
    res.json({ message: 'New OTP sent to your email' });
  } catch (err) {
    console.error('❌ Resend OTP error:', err.message);
    res.status(500).json({ error: 'Failed to resend OTP' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const validated = loginSchema.parse(req.body);
    const user = await User.findOne({ email: validated.email });

    if (!user || !(await user.comparePassword(validated.password))) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (!user.isEmailVerified) {
      return res.status(403).json({ 
        error: 'Please verify your email before logging in.' 
      });
    }

    // ✅ SET SESSION VERSION ON EVERY LOGIN
    user.sessionVersion = CURRENT_SESSION_VERSION;
    await user.save();

    const token = generateToken(user._id);
    setAuthCookie(res, token);
    
    console.log('✅ LOGIN SUCCESS - COOKIE SET FOR:', req.headers.origin);

    res.json({
      message: 'Login successful',
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: err.errors.map(e => e.message).join(', ') });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/forgot-password', async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    if (!user) return res.status(404).json({ error: 'No user found with that email' });

    const resetToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    const resetURL = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
    console.log(`🔑 PASSWORD RESET LINK: ${resetURL}`);
    
    res.json({ message: 'Reset link generated (check console in dev)', resetURL });
  } catch (err) {
    res.status(500).json({ error: 'Error generating reset token' });
  }
});

router.patch('/reset-password/:token', async (req, res) => {
  try {
    const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() }
    });

    if (!user) return res.status(400).json({ error: 'Token is invalid or has expired' });

    user.password = req.body.password;
    // ✅ SET SESSION VERSION ON PASSWORD RESET
    user.sessionVersion = CURRENT_SESSION_VERSION;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    const token = generateToken(user._id);
    setAuthCookie(res, token);
    res.json({ message: 'Password updated successfully', user });
  } catch (err) {
    res.status(500).json({ error: 'Error resetting password' });
  }
});



module.exports = router;