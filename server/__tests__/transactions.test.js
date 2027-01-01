require('dotenv').config({ path: '.env.test' });

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../index'); 

// 🛑 MOCK TRANSACTION MODEL
// 🛑 FIXED: No out-of-scope variable references in mock factory
jest.mock('../models/Transaction', () => ({
  find: jest.fn().mockResolvedValue([]),
  create: jest.fn().mockImplementation((data) => Promise.resolve({ 
    _id: 'mock-transaction-id-' + Date.now(), // ✅ Safe: no mongoose dependency
    ...data 
  })),
}));

jest.mock('../models/WealthSnapshot', () => ({
  find: jest.fn().mockResolvedValue([]),
  findOneAndUpdate: jest.fn().mockResolvedValue({}),
}));

jest.mock('../models/User', () => {
  console.log('✅ USER MODEL MOCK ACTIVATED');
  return {
    findById: jest.fn().mockImplementation((id) => {
      console.log(`🔍 User.findById called with: ${id}`);
      // ✅ COMPLETE USER OBJECT - Match ALL fields your auth middleware checks
      const mockUser = {
        _id: id || 'mock-user-id',
        name: 'Test User',
        email: 'test@example.com',
        role: 'user',
        sessionVersion: 'v1.0.2',
        tokenVersion: 0,
        password: '$2b$12$mockedhashedpasswordhere', // ← Add if middleware compares passwords
        isActive: true,         // ← Add if middleware checks account status
        __v: 0                  // ← Add if middleware checks version key
      };
      
      // 🧪 TEST MODE BYPASS FOR SECONDARY CHECKS
      if (process.env.NODE_ENV === 'test') {
        mockUser.verifyPassword = jest.fn().mockResolvedValue(true); // ← If using bcrypt.compare
      }
      
      return {
        select: jest.fn().mockResolvedValue(mockUser)
      };
    }),
    updateOne: jest.fn().mockResolvedValue({ matchedCount: 1 }),
    create: jest.fn().mockResolvedValue({
      _id: 'mock-user-id',
      name: 'Test User',
      email: 'test@example.com',
      role: 'user'
    })
  };
});
// Add this at the TOP of transactions.test.js, after all mocks
const originalConsoleError = console.error;
console.error = (...args) => {
  if (args.some(a => typeof a === 'string' && (a.includes('401') || a.includes('Unauthorized') || a.includes('jwt')))) {
    originalConsoleError('🔍 AUTH DEBUG:', ...args);
  }
};
const { connectTestDB, disconnectTestDB, getTestUserToken } = require('./helpers/helpers');

let token;
let mockUserId;

beforeAll(async () => {
  await connectTestDB();
  // Generate token with a consistent mock ID
  mockUserId = new mongoose.Types.ObjectId().toString();
  token = await getTestUserToken(mockUserId);
});

afterAll(async () => {
  await disconnectTestDB();
});

describe('POST /api/transactions', () => {
it('should create a transaction', async () => {
  const res = await request(app)
    .post('/api/transactions')
    .set('Authorization', `Bearer ${token}`) // ✅ Keep Bearer header
    .set('Cookie', [`token=${token}`])       // ✅ Also send as cookie
    .send({ 
      type: 'expense', 
      amount: 50, 
      category: 'food', 
      date: new Date().toISOString()
    });
    
  expect(res.status).toBe(201);
  expect(res.body.amount).toBe(50);
});
});