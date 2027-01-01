const mongoose = require('mongoose');

const wealthSnapshotSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  totalSavings: { type: Number, required: true, default: 0 },
  totalInvestments: { type: Number, required: true, default: 0 },
  otherAssets: { type: Number, required: true, default: 0 },
  totalAssets: { type: Number, required: true, default: 0 },
  totalLiabilities: { type: Number, required: true, default: 0 },
  netWorth: { type: Number, required: true }, // Calculated: assets - liabilities
  source: { type: String, enum: ['manual', 'estimated'], default: 'estimated' },
  snapshotDate: { type: Date, required: true, default: Date.now }
}, { timestamps: true });

// Compound index for efficient chart queries
wealthSnapshotSchema.index({ user: 1, snapshotDate: -1 });

module.exports = mongoose.model('WealthSnapshot', wealthSnapshotSchema);