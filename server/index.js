require('dotenv').config(); // ✅ MUST BE FIRST LINE

const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const cron = require('node-cron');
const { sendWeeklyDigest } = require('./services/emailService');

dotenv.config();

// Load ALL models BEFORE connecting to DB
require('./models/User');
require('./models/Transaction');
require('./models/Habit');
require('./models/SavingsGoal');
require('./models/WealthSnapshot');
require('./models/Budget');
console.log('All models loaded');

// ✅ SINGLE CONDITIONAL DB CONNECTION
const connectDB = require('./config/db');
if (process.env.NODE_ENV !== 'test') {
  connectDB();
} else {
  console.log('🧪 Test mode: Skipping production DB connection');
}

const app = express();

// Body parsers MUST come BEFORE routes
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));
// REPLACE THIS LINE:
// app.use(cors({ origin: 'https://financial-habit-builder-1d557a3c5-aditya-bb26.vercel.app', credentials: true }));

// WITH THIS DYNAMIC CONFIGURATION:
const allowedOrigins = [
  process.env.FRONTEND_URL, // Production URL from env vars
  /^https:\/\/.*\.vercel\.app$/ // Regex matching ALL Vercel previews
];

app.use(cors({
  origin: (origin, callback) => {
    const allowedOrigins = [
      'https://financial-habit-builder-one.vercel.app',
      /^https:\/\/[a-zA-Z0-9-]+\.vercel\.app$/
    ];
    
    // ✅ ALLOW REQUESTS WITH NO ORIGIN (e.g., Postman, mobile apps)
    if (!origin) return callback(null, true);
    
    const isAllowed = allowedOrigins.some(allowed => 
      typeof allowed === 'string' ? allowed === origin : allowed.test(origin)
    );
    
    if (isAllowed) {
      callback(null, true);
    } else {
      console.warn(`🚫 CORS BLOCKED: ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true, // ✅ MANDATORY
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(cookieParser());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Financial Habit Builder API is running' });
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/transactions', require('./routes/transactions'));
app.use('/api/habits', require('./routes/habits'));
app.use('/api/savings-goals', require('./routes/savingsGoals'));
app.use('/api/wealth', require('./routes/wealth'));
app.use('/api/budgets', require('./routes/budgets'));
app.use('/api/profile', require('./routes/profile'));

app.use('/api/admin', require('./routes/admin'));

app.use('/api/feedback', require('./routes/feedback'));
// 🛑 BLOCK ALL SIDE EFFECTS IN TEST MODE
if (process.env.NODE_ENV !== 'test') {
  // Schedule weekly digest
  cron.schedule('0 9 * * 0', () => {
    console.log('⏰ Running weekly email digest...');
    sendWeeklyDigest();
  });

  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`🚀 Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });
} else {
  console.log('🧪 Test mode: Cron and server disabled');
}

// ✅ ALWAYS EXPORT APP FOR TESTING
module.exports = app;