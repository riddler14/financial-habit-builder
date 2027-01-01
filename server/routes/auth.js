const express = require('express');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { registerSchema, loginSchema } = require('../utils/validation');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../services/emailService');

const router = express.Router();

// ✅ MUST MATCH MIDDLEWARE & FRONTEND EXACTLY
const CURRENT_SESSION_VERSION = 'v1.0.2'; 

const generateToken = (user) =>
  jwt.sign(
    { id: user._id, tokenVersion: user.tokenVersion ?? 0 },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

const serializeUser = (user) => {
  const serialized = typeof user.toObject === 'function' ? user.toObject() : { ...user };
  [
    'password',
    'otpCode',
    'otpExpiresAt',
    'emailVerificationToken',
    'emailVerificationExpires',
    'passwordResetToken',
    'passwordResetExpires'
  ].forEach((field) => delete serialized[field]);
  return serialized;
};

const clearAuthCookies = (res) => {
  const variants = [
    { path: '/' },
    { path: '/api' },
    { path: '/', domain: '.onrender.com' },
    { path: '/api', domain: '.onrender.com' }
  ];

  variants.forEach((variant) => {
    res.clearCookie('token', {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      ...variant
    });
  });
};

const setAuthCookie = (res, token) => {
  clearAuthCookies(res);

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
  res.json({ user: serializeUser(req.user) });
});

router.post('/register', async (req, res) => {
  try {
    const validated = registerSchema.parse(req.body);
    
    const existingUser = await User.findOne({ email: validated.email });
    if (existingUser) return res.status(400).json({ error: 'User already exists with this email' });

    const user = await User.create(validated);

    const otp = user.generateOTP();
    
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
const logout = async (req, res) => {
  clearAuthCookies(res);

  try {
    const tokens = [
      req.cookies?.token,
      req.headers.authorization?.startsWith('Bearer ')
        ? req.headers.authorization.slice(7)
        : null
    ].filter(Boolean);
    const userIds = new Set();

    for (const token of tokens) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (decoded.id) userIds.add(decoded.id);
      } catch (err) {
        if (!['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(err.name)) {
          throw err;
        }
      }
    }

    for (const id of userIds) {
      await User.updateOne({ _id: id }, { $inc: { tokenVersion: 1 } });
    }

    return res.status(200).json({ message: 'Logged out successfully' });
  } catch (err) {
    console.error('Logout failed to invalidate the session:', err.message);
    return res.status(500).json({ error: 'Failed to invalidate session' });
  }
};

router.post('/logout', logout);
router.post('/force-logout', logout);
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
    user.lastActiveAt = new Date();
    // ✅ SET SESSION VERSION ON VERIFICATION
    user.sessionVersion = CURRENT_SESSION_VERSION;
    user.otpCode = undefined;
    user.otpExpiresAt = undefined;
    await user.save();

    const token = generateToken(user);
    setAuthCookie(res, token);

    res.json({ message: 'Email verified successfully', user: serializeUser(user) });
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
    user.lastActiveAt = new Date();
    await user.save();

    const token = generateToken(user);
    setAuthCookie(res, token);
    
    console.log('✅ LOGIN SUCCESS - COOKIE SET FOR:', req.headers.origin);

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        financialProfile: user.financialProfile
      }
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
    const message = 'If an account exists for that email, password reset instructions will be sent.';
    const user = await User.findOne({ email: req.body.email });
    if (!user) return res.json({ message });

    const resetToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    const resetURL = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
    const emailSent = await sendPasswordResetEmail(user.email, resetURL);
    if (!emailSent) console.error('Password reset instructions could not be delivered.');

    res.json({ message });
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
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    user.sessionVersion = CURRENT_SESSION_VERSION;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    const token = generateToken(user);
    setAuthCookie(res, token);
    res.json({ message: 'Password updated successfully', user: serializeUser(user) });
  } catch (err) {
    res.status(500).json({ error: 'Error resetting password' });
  }
});



module.exports = router;