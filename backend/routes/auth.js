const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const { auth, restrictTo } = require('../middleware/auth');

router.post(
  '/register',
  [
    body('name').notEmpty().withMessage('Name is required').trim(),
    body('email').isEmail().withMessage('Please provide a valid email').normalizeEmail(),
    body('password')
      .notEmpty()
      .withMessage('Password is required')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters long'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array().map(err => ({ msg: err.msg })) });
    }

    const { name, email, password } = req.body;
    try {
      let user = await User.findOne({ email });
      if (user) {
        return res.status(400).json({ errors: [{ msg: 'Email already exists' }] });
      }

      user = new User({ name, email, password });
      user.password = password; 
      await user.save();

      req.session.user = { id: user._id, role: user.role };
      res.json({ msg: 'Registration successful' });
    } catch (err) {
      console.error(err.message);
      res.status(500).json({ errors: [{ msg: 'Server error' }] });
    }
  }
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Please provide a valid email').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array().map(err => ({ msg: err.msg })) });
    }

    const { email, password } = req.body;
    try {
      const user = await User.findOne({ email });
      if (!user) return res.status(400).json({ errors: [{ msg: 'Invalid credentials' }] });

      if (user.password !== password) return res.status(400).json({ errors: [{ msg: 'Invalid credentials' }] });

      req.session.user = { id: user._id, role: user.role };
      res.json({ msg: 'Login successful' });
    } catch (err) {
      console.error(err.message);
      res.status(500).json({ errors: [{ msg: 'Server error' }] });
    }
  }
);

router.post('/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) {
      return res.status(500).json({ errors: [{ msg: 'Server error' }] });
    }
    res.json({ msg: 'Logout successful' });
  });
});

router.post('/assign-role', [auth, restrictTo('admin')], async (req, res) => {
  const { userId, role } = req.body;
  try {
    if (userId === req.session.user.id) {
      return res.status(403).json({ msg: 'An admin cannot change their own role' });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ msg: 'User not found' });

    if (!['admin', 'chair', 'reviewer', 'author'].includes(role)) {
      return res.status(400).json({ msg: 'Invalid role' });
    }

    if (user.role === role) {
      return res.status(400).json({ msg: `User is already a ${role}` });
    }

    user.role = role;
    await user.save();
    res.json({ msg: 'Role assigned successfully' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server error' });
  }
});

router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.session.user.id).select('-password');
    if (!user) return res.status(404).json({ msg: 'User not found' });
    res.json({ id: user._id, email: user.email, role: user.role });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server error' });
  }
});

router.get('/users', [auth, restrictTo('admin')], async (req, res) => {
  try {
    const users = await User.find().select('name email role _id'); 
    res.json(users);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Failed to fetch users' });
  }
});

router.get('/reviewers', [auth, restrictTo('chair')], async (req, res) => {
  try {
    const reviewers = await User.find({ role: 'reviewer' }).select('name email');
    res.json(reviewers);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;