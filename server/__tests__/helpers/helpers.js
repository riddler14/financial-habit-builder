const jwt = require('jsonwebtoken');

// 🛑 ZERO DB DEPENDENCY - Pure Unit Test Setup
module.exports = {
  connectTestDB: async () => {
    console.log('🧪 [MOCK] Skipping real DB connection - using mocked Mongoose');
    // No actual connection needed
  },

  disconnectTestDB: async () => {
    console.log('🧪 [MOCK] Cleanup complete');
    // Nothing to disconnect
  },

  clearDB: async () => {
    // In-memory state reset if needed
  },

// In helpers.js
getTestUserToken: async () => {
  return jwt.sign(
    { id: 'mock-user-id', role: 'user', tokenVersion: 0 }, // ← Must be identical string
    process.env.JWT_SECRET || 'test-secret', 
    { expiresIn: '1h' }
  );
}
};