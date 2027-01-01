const express = require('express');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { profileSchema } = require('../utils/validation');

const router = express.Router();
router.use(protect);

router.get('/', (req, res) => {
  res.json({
    financialProfile: req.user.financialProfile,
    incomeSources: req.user.incomeSources
  });
});

router.put('/', async (req, res) => {
  try {
    const validated = profileSchema.parse(req.body);
    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          financialProfile: validated.financialProfile,
          incomeSources: validated.incomeSources
        }
      },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json({
      financialProfile: user.financialProfile,
      incomeSources: user.incomeSources
    });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: err.issues.map(issue => issue.message).join(', ') });
    }
    console.error('Failed to update financial profile:', err);
    return res.status(500).json({ error: 'Failed to update financial profile' });
  }
});

module.exports = router;
