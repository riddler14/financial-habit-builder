const express = require('express');
const router = express.Router();
const Feedback = require('../models/Feedback');
const { protect, restrictTo } = require('../middleware/auth');

// User submits feedback
router.post('/', protect, async (req, res) => {
  try {
    const { subject, message } = req.body;
    const feedback = await Feedback.create({ 
      user: req.user._id, 
      subject, 
      message 
    });
    res.status(201).json(feedback);
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit feedback' });
  }
});

// Admin views all feedback
router.get('/admin/all', protect, restrictTo('admin'), async (req, res) => {
  try {
    const feedbacks = await Feedback.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 });
    res.json(feedbacks);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch feedback' });
  }
});

// Admin updates status/response
router.patch('/admin/:id', protect, restrictTo('admin'), async (req, res) => {
  try {
    const { status, adminResponse } = req.body;
    const feedback = await Feedback.findByIdAndUpdate(
      req.params.id,
      { status, adminResponse },
      { new: true }
    );
    if (!feedback) return res.status(404).json({ error: 'Feedback not found' });
    res.json(feedback);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update feedback' });
  }
});
router.get('/my-feedback', protect, async (req, res) => {
  try {
    const feedbacks = await Feedback.find({ user: req.user._id })
      .sort({ createdAt: -1 });
    res.json(feedbacks);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch your feedback' });
  }
});
module.exports = router;