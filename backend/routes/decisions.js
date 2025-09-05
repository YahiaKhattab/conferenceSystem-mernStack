const express = require('express');
const router = express.Router();
const { auth, restrictTo } = require('../middleware/auth');
const Decision = require('../models/Decision');
const Paper = require('../models/Paper');
const Review = require('../models/Review');
const nodemailer = require('nodemailer');
const { body, validationResult } = require('express-validator');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Fetch decisions for a list of paper IDs 
router.post('/bulk', [auth, restrictTo('chair')], async (req, res) => {
  console.log('Received bulk decision request with body:', req.body);
  try {
    const { paperIds } = req.body;
    if (!Array.isArray(paperIds) || paperIds.length === 0) {
      console.log('Invalid paperIds:', paperIds);
      return res.status(400).json({ msg: 'Paper IDs must be a non-empty array' });
    }
    const decisions = await Decision.find({ paperId: { $in: paperIds } });
    console.log('Found decisions:', decisions);
    res.json(decisions);
  } catch (err) {
    console.error('Fetch decisions error:', err.message);
    res.status(500).json({ msg: 'Server error' });
  }
});

router.post('/', [
  auth,
  restrictTo('chair'),
  body('paperId').notEmpty().isMongoId(),
  body('status').notEmpty().isIn(['accepted', 'rejected']),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ msg: errors.array().map(err => err.msg).join(', ') });
  }

  const { paperId, status } = req.body;
  try {
    const existingDecision = await Decision.findOne({ paperId });
    if (existingDecision) {
      return res.status(400).json({ msg: 'A decision has already been made for this paper' });
    }

    console.log('Fetching paper with ID:', paperId);
    const paper = await Paper.findById(paperId).populate('authors', 'email name');
    console.log('Paper after population:', paper);
    if (!paper) return res.status(404).json({ msg: 'Paper not found' });

    if (!paper.authors || paper.authors.length === 0) {
      return res.status(400).json({ msg: 'Paper has no associated authors' });
    }

    const reviewCount = await Review.countDocuments({ paperId });
    if (reviewCount < 2) {
      return res.status(400).json({ msg: 'At least 2 reviews are required before making a decision' });
    }

    if (paper.authors.some(author => author._id.toString() === req.user.id)) {
      return res.status(403).json({ msg: 'A chair cannot make a decision on their own paper' });
    }

    const decision = new Decision({
      paperId,
      status,
      chairId: req.user.id,
    });
    await decision.save();

    const reviews = await Review.find({ paperId }).populate('reviewerId', 'name');
    const comments = reviews.map(review => ({
      reviewer: review.reviewerId.name,
      score: review.score,
      comments: review.review,
    }));

    // Use the first author as the corresponding author
    const correspondingAuthor = paper.authors[0];
    if (!correspondingAuthor || !correspondingAuthor.email) {
      console.log('Author email not found. Corresponding author:', correspondingAuthor);
      return res.status(400).json({ msg: 'Cannot send notification: Author email not found' });
    }

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: correspondingAuthor.email,
      subject: `Paper Decision: ${paper.title}`,
      text: `Dear ${correspondingAuthor.name || correspondingAuthor.email},\n\nYour paper "${paper.title}" has been ${status}.\n\nReviewer Comments:\n${comments.length > 0 ? comments.map(c => `Reviewer: ${c.reviewer}, Score: ${c.score}, Comments: ${c.comments}`).join('\n') : 'No reviews available.'}\n\nBest regards,\nConference Chair`,
    };

    await transporter.sendMail(mailOptions);
    console.log('Email would be sent:', mailOptions);
    res.json({ msg: 'Decision made and email sent' });
  } catch (err) {
    console.error('Decision submission error:', err.message);
    res.status(400).json({ msg: 'Decision submission failed: ' + err.message });
  }
});

router.delete('/paper/:paperId', [auth, restrictTo('chair')], async (req, res) => {
  try {
    const paper = await Paper.findById(req.params.paperId);
    if (!paper) return res.status(404).json({ msg: 'Paper not found' });

    const conference = await Conference.findById(paper.conferenceId);
    if (conference.chair.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Only the chair can delete decisions for this paper' });
    }

    await Decision.deleteMany({ paperId: req.params.paperId });
    res.json({ msg: 'Decisions deleted successfully' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;