module.exports = {
  testEnvironment: 'node',
  setupFilesAfterEnv: ['./jest.setup.js'],
  testTimeout: 30000,
  verbose: true,
  // 🛑 EXCLUDE HELPER FILES FROM TEST DISCOVERY
  testPathIgnorePatterns: ['/helpers/'] 
};