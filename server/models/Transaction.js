const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['income', 'expense'], required: true },
  amount: { type: Number, required: true, min: 0 },
  category: { 
    type: String, 
    required: true,
    enum: ['food', 'transport', 'rent', 'utilities', 'entertainment', 'healthcare', 'salary', 'freelance', 'investment', 'other']
  },
  description: { type: String, trim: true, maxlength: 200 },
  date: { type: Date, required: true, default: Date.now },
  source: { type: String } // Optional: links to incomeSources or custom label
}, { timestamps: true });

// Index for fast dashboard queries
transactionSchema.index({ user: 1, date: -1 });
transactionSchema.index({ user: 1, type: 1, date: -1 });

module.exports = mongoose.model('Transaction', transactionSchema);