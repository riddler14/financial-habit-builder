const mongoose = require('mongoose');

const budgetSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  category: { 
    type: String, 
    enum: ['food', 'transport', 'rent', 'utilities', 'entertainment', 'healthcare', 'other'],
    required: true 
  },
  monthlyLimit: { type: Number, required: true, min: 0 },
  month: { type: String, required: true }, // Format: "2026-12"
}, { timestamps: true });

// Prevent duplicate budgets for same user/category/month
budgetSchema.index({ user: 1, category: 1, month: 1 }, { unique: true });

module.exports = mongoose.model('Budget', budgetSchema);