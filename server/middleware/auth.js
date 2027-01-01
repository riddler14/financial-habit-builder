const jwt = require('jsonwebtoken');
const User = require('../models/User');

const CURRENT_SESSION_VERSION = 'v1.0.2'; 

// Protect routes - verify JWT token
exports.protect = async (req, res, next) => {
  let token;
  
  if (req.cookies?.token) {
    token = req.cookies.token;
  } else if (req.headers.authorization?.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ error: 'Not authorized, no token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select(
      '-password -otpCode -otpExpiresAt -emailVerificationToken -emailVerificationExpires -passwordResetToken -passwordResetExpires'
    );
    
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    if (!Number.isInteger(decoded.tokenVersion) ||
        decoded.tokenVersion !== (user.tokenVersion ?? 0)) {
      return res.status(401).json({
        error: 'Session has been signed out. Please log in again.',
        requiresRelogin: true
      });
    }

    // ✅ SERVER-SIDE SESSION VERSION CHECK
    if (user.sessionVersion !== CURRENT_SESSION_VERSION) {
      console.log(`🚫 BLOCKED STALE SESSION: ${user.email} (has ${user.sessionVersion}, needs ${CURRENT_SESSION_VERSION})`);
      return res.status(401).json({ 
        error: 'Session expired due to application update. Please log in again.',
        requiresRelogin: true 
      });
    }

    const activityCutoff = new Date(Date.now() - 15 * 60 * 1000);
    if (!user.lastActiveAt || user.lastActiveAt < activityCutoff) {
      try {
        await User.updateOne(
          {
            _id: user._id,
            $or: [
              { lastActiveAt: { $exists: false } },
              { lastActiveAt: { $lt: activityCutoff } }
            ]
          },
          { $set: { lastActiveAt: new Date() } }
        );
      } catch (activityError) {
        console.error('Failed to update user activity timestamp:', activityError);
      }
    }
    
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Not authorized, token invalid' });
  }
};

// Restrict access to specific roles
exports.restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        error: 'You do not have permission to perform this action' 
      });
    }
    next();
  };
};