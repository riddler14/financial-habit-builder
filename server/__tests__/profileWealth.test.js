const express = require('express');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');
const request = require('supertest');

jest.mock('../models/User', () => ({
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  updateOne: jest.fn().mockResolvedValue({ matchedCount: 1 })
}));
jest.mock('../models/WealthSnapshot', () => ({
  findOneAndUpdate: jest.fn()
}));

const User = require('../models/User');
const WealthSnapshot = require('../models/WealthSnapshot');
const profileRoutes = require('../routes/profile');
const wealthRoutes = require('../routes/wealth');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';

const user = {
  _id: 'user-1',
  sessionVersion: 'v1.0.2',
  tokenVersion: 0,
  lastActiveAt: new Date(),
  financialProfile: { monthlyBudget: 1200, currency: 'USD', riskTolerance: 'medium' },
  incomeSources: []
};
const token = jwt.sign(
  { id: user._id, tokenVersion: user.tokenVersion },
  process.env.JWT_SECRET,
  { expiresIn: '1h' }
);

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/profile', profileRoutes);
app.use('/api/wealth', wealthRoutes);

describe('profile and manual wealth APIs', () => {
  beforeEach(() => {
    User.findById.mockReturnValue({
      select: jest.fn().mockResolvedValue(user)
    });
    User.findByIdAndUpdate.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        ...user,
        financialProfile: { monthlyBudget: 1800, currency: 'USD', riskTolerance: 'low' },
        incomeSources: [{ source: 'Salary', amount: 4200, frequency: 'monthly' }]
      })
    });
    WealthSnapshot.findOneAndUpdate.mockImplementation(async (filter, update) => ({
      ...filter,
      ...update
    }));
  });

  afterEach(() => jest.clearAllMocks());

  it('saves a validated profile and regular income sources', async () => {
    const response = await request(app)
      .put('/api/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        financialProfile: { monthlyBudget: 1800, currency: 'USD', riskTolerance: 'low' },
        incomeSources: [{ source: 'Salary', amount: 4200, frequency: 'monthly' }]
      });

    expect(response.status).toBe(200);
    expect(response.body.incomeSources[0].source).toBe('Salary');
    expect(User.findByIdAndUpdate).toHaveBeenCalledWith(
      user._id,
      expect.objectContaining({ $set: expect.any(Object) }),
      { new: true, runValidators: true }
    );
  });

  it('rejects invalid profile values', async () => {
    const response = await request(app)
      .put('/api/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        financialProfile: { monthlyBudget: -1, currency: 'USD', riskTolerance: 'low' },
        incomeSources: []
      });

    expect(response.status).toBe(400);
  });

  it('calculates net worth from explicitly entered balances', async () => {
    const response = await request(app)
      .post('/api/wealth/snapshot')
      .set('Authorization', `Bearer ${token}`)
      .send({
        totalSavings: 1000,
        totalInvestments: 500,
        otherAssets: 200,
        totalLiabilities: 300
      });

    expect(response.status).toBe(201);
    expect(response.body.totalAssets).toBe(1700);
    expect(response.body.netWorth).toBe(1400);
    expect(response.body.source).toBe('manual');
  });

  it('rejects negative balances without writing a snapshot', async () => {
    const response = await request(app)
      .post('/api/wealth/snapshot')
      .set('Authorization', `Bearer ${token}`)
      .send({
        totalSavings: -1,
        totalInvestments: 500,
        otherAssets: 200,
        totalLiabilities: 300
      });

    expect(response.status).toBe(400);
    expect(WealthSnapshot.findOneAndUpdate).not.toHaveBeenCalled();
  });
});
