const express = require('express');
const router = express.Router();
const { auth, restrictTo } = require('../middleware/auth');
const Review = require('../models/Review');
const Paper = require('../models/Paper');
const { body, validationResult } = require('express-validator');

router.post('/', [
  auth,
  restrictTo('reviewer'),
  body('paperId').notEmpty().isMongoId(),
  body('conferenceId').notEmpty().isMongoId(),
  body('reviewerId').notEmpty().isMongoId(),
  body('review').notEmpty().trim(),
  body('score').isInt({ min: 0, max: 10 }),
], async (req, res) => {
  console.log('Received review data:', req.body);
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ msg: errors.array().map(err => `${err.path}: ${err.msg}`).join(', ') });
  }
  try {
    const { paperId, conferenceId, reviewerId, review, score } = req.body;

    if (reviewerId !== req.user.id) {
      return res.status(403).json({ msg: 'Reviewer ID does not match authenticated user' });
    }

    const paper = await Paper.findById(paperId);
    if (!paper) return res.status(404).json({ msg: 'Paper not found' });
    if (paper.authors.some(author => author.toString() === req.user.id)) {
      return res.status(403).json({ msg: 'A reviewer cannot review their own paper' });
    }

    const existingReview = await Review.findOne({ paperId, reviewerId });
    if (existingReview) {
      return res.status(400).json({ msg: 'You have already submitted a review for this paper' });
    }

    const newReview = new Review({
      paperId,
      conferenceId,
      reviewerId,
      review,
      score,
    });
    await newReview.save();
    res.json({ msg: 'Review submitted successfully' });
  } catch (err) {
    console.error('Review submission error:', err.message);
    res.status(500).json({ msg: 'Server error' });
  }
});

router.get('/paper/:paperId', auth, async (req, res) => {
  console.log('Fetching reviews for paperId:', req.params.paperId);
  try {
    const reviews = await Review.find({ paperId: req.params.paperId })
      .populate('reviewerId', 'name email');
    console.log('Found reviews:', reviews);
    if (!reviews) {
      return res.status(404).json({ msg: 'No reviews found for this paper' });
    }
    res.json(reviews);
  } catch (err) {
    console.error('Fetch reviews error:', err.message);
    res.status(500).json({ msg: 'Server error' });
  }
});

router.delete('/paper/:paperId', [auth, restrictTo('chair')], async (req, res) => {
  try {
    const paper = await Paper.findById(req.params.paperId);
    if (!paper) return res.status(404).json({ msg: 'Paper not found' });

    const conference = await Conference.findById(paper.conferenceId);
    if (conference.chair.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Only the chair can delete reviews for this paper' });
    }

    await Review.deleteMany({ paperId: req.params.paperId });
    res.json({ msg: 'Reviews deleted successfully' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;