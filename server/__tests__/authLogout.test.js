const express = require('express');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');
const request = require('supertest');

jest.mock('../models/User', () => ({
  findById: jest.fn(),
  updateOne: jest.fn()
}));

jest.mock('../services/emailService', () => ({
  sendVerificationEmail: jest.fn()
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
    sessionVersion: 'v1.0.2'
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
});
