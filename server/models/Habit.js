const mongoose = require('mongoose');

const habitSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  frequency: { type: String, enum: ['daily', 'weekly', 'monthly'], default: 'daily' },
  status: { type: String, enum: ['active', 'paused'], default: 'active' },
  streak: { type: Number, default: 0 },
  lastCompleted: Date,
  targetAmount: Number,
  completionDates: [{ type: Date }] // NEW FIELD FOR HEATMAP
}, { timestamps: true });

habitSchema.index({ user: 1, status: 1 });

module.exports = mongoose.model('Habit', habitSchema);