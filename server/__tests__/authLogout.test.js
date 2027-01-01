const express = require('express');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const request = require('supertest');

jest.mock('../models/User', () => ({
  findById: jest.fn(),
  findOne: jest.fn(),
  updateOne: jest.fn()
}));

jest.mock('../services/emailService', () => ({
  sendVerificationEmail: jest.fn(),
  sendPasswordResetEmail: jest.fn().mockResolvedValue(true)
}));

const User = require('../models/User');
const authRoutes = require('../routes/auth');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/auth', authRoutes);

describe('POST /api/auth/force-logout', () => {
  let tokenVersion;
  const user = {
    _id: 'user-1',
    name: 'Admin User',
    email: 'admin@example.com',
    role: 'admin',
    sessionVersion: 'v1.0.2',
    lastActiveAt: new Date()
  };

  beforeEach(() => {
    tokenVersion = 0;
    User.findById.mockImplementation(() => ({
      select: jest.fn().mockImplementation(async () => ({ ...user, tokenVersion }))
    }));
    User.updateOne.mockImplementation(async (_filter, update) => {
      tokenVersion += update.$inc.tokenVersion;
      return { matchedCount: 1 };
    });
  });

  it('revokes the old token and clears cookies on logout', async () => {
    const token = jwt.sign(
      { id: user._id, tokenVersion },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    const logoutResponse = await request(app)
      .post('/api/auth/force-logout')
      .set('Authorization', `Bearer ${token}`)
      .set('Cookie', `token=${token}`);

    expect(logoutResponse.status).toBe(200);
    expect(User.updateOne).toHaveBeenCalledWith(
      { _id: user._id },
      { $inc: { tokenVersion: 1 } }
    );
    expect(logoutResponse.headers['set-cookie']).toHaveLength(4);

    const protectedResponse = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(protectedResponse.status).toBe(401);
    expect(protectedResponse.body.requiresRelogin).toBe(true);
  });

  it('rejects tokens issued before token-version support', async () => {
    const legacyToken = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${legacyToken}`);

    expect(response.status).toBe(401);
    expect(response.body.requiresRelogin).toBe(true);
  });

  it('does not expose auth secrets from the current-user endpoint', async () => {
    const token = jwt.sign(
      { id: user._id, tokenVersion },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );
    User.findById.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        ...user,
        tokenVersion,
        password: 'hashed-password',
        otpCode: 'hashed-otp',
        passwordResetToken: 'hashed-reset-token'
      })
    });

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.user).not.toHaveProperty('password');
    expect(response.body.user).not.toHaveProperty('otpCode');
    expect(response.body.user).not.toHaveProperty('passwordResetToken');
  });

  it('sends reset links by email without returning the token or revealing account existence', async () => {
    const { sendPasswordResetEmail } = require('../services/emailService');
    const resetUser = {
      email: 'user@example.com',
      createPasswordResetToken: jest.fn().mockReturnValue('one-time-secret'),
      save: jest.fn().mockResolvedValue(true)
    };
    User.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(resetUser);

    const missingAccountResponse = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'missing@example.com' });
    const existingAccountResponse = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: resetUser.email });

    expect(missingAccountResponse.status).toBe(200);
    expect(existingAccountResponse.status).toBe(200);
    expect(existingAccountResponse.body).toEqual(missingAccountResponse.body);
    expect(existingAccountResponse.body).not.toHaveProperty('resetURL');
    expect(JSON.stringify(existingAccountResponse.body)).not.toContain('one-time-secret');
    expect(sendPasswordResetEmail).toHaveBeenCalledWith(
      resetUser.email,
      expect.stringContaining('one-time-secret')
    );
  });

  it('revokes previous sessions when a password is reset', async () => {
    const resetToken = 'one-time-secret';
    const resetUser = {
      _id: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      tokenVersion: 3,
      sessionVersion: 'v1.0.1',
      passwordResetToken: crypto.createHash('sha256').update(resetToken).digest('hex'),
      passwordResetExpires: new Date(Date.now() + 60_000),
      save: jest.fn().mockResolvedValue(true)
    };
    User.findOne.mockResolvedValue(resetUser);

    const response = await request(app)
      .patch(`/api/auth/reset-password/${resetToken}`)
      .send({ password: 'NewPassword123' });

    expect(response.status).toBe(200);
    expect(resetUser.tokenVersion).toBe(4);
    expect(response.body.user).not.toHaveProperty('password');
    expect(response.body.user).not.toHaveProperty('passwordResetToken');
  });
});
