const mongoose = require('mongoose');

const savingsGoalSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true }, // e.g., "Emergency Fund"
  targetAmount: { type: Number, required: true, min: 1 },
  currentAmount: { type: Number, default: 0, min: 0 },
  deadline: { type: Date },
  status: { type: String, enum: ['active', 'completed', 'paused'], default: 'active' },
  category: { type: String, enum: ['emergency', 'vacation', 'education', 'home', 'retirement', 'other'], default: 'other' }
}, { timestamps: true });

// Virtual for percentage completion
savingsGoalSchema.virtual('percentageComplete').get(function() {
  if (this.targetAmount === 0) return 0;
  return Math.min(100, Math.round((this.currentAmount / this.targetAmount) * 100));
});

savingsGoalSchema.set('toJSON', { virtuals: true });
savingsGoalSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('SavingsGoal', savingsGoalSchema);