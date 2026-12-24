// Load test env FIRST
process.env.DOTENV_CONFIG_QUIET = 'true';
require('dotenv').config({ path: '.env.test' });
require('dotenv').config({ path: '.env.test' });


const mongoose = require('mongoose');

afterAll(async () => {
  await mongoose.disconnect();
});