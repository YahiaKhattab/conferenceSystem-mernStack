const express = require('express');
const router = express.Router();
const { auth, restrictTo } = require('../middleware/auth');
const Conference = require('../models/Conference');
const Paper = require('../models/Paper'); 
const Assignment = require('../models/Assignment'); 
const Review = require('../models/Review'); 
const Decision = require('../models/Decision'); 

router.post(
  '/',
  [auth, restrictTo('chair')],
  async (req, res) => {
    const { name, submissionDeadline } = req.body;
    try {
      if (!name || !submissionDeadline) {
        return res.status(400).json({ msg: 'Name and submission deadline are required' });
      }

      const currentDate = new Date();
      const deadline = new Date(submissionDeadline);
      if (deadline <= currentDate) {
        return res.status(400).json({ msg: 'Submission deadline already passed' });
      }

      const conference = new Conference({
        name,
        submissionDeadline: deadline,
        chair: req.user.id,
      });
      await conference.save();
      res.json(conference);
    } catch (err) {
      console.error(err.message);
      res.status(500).json({ msg: 'Server error' });
    }
  }
);

router.get('/', async (req, res) => {
  try {
    const conferences = await Conference.find().populate('chair', 'name email');
    res.json(conferences);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server error' });
  }
});

router.delete('/:id', [auth, restrictTo('chair')], async (req, res) => {
  try {
    const conference = await Conference.findById(req.params.id);
    if (!conference) return res.status(404).json({ msg: 'Conference not found' });

    if (conference.chair.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Only the chair can delete this conference' });
    }

    const papers = await Paper.find({ conferenceId: req.params.id });
    for (const paper of papers) {
      await Assignment.deleteMany({ paperId: paper._id });
      await Review.deleteMany({ paperId: paper._id });
      await Decision.deleteMany({ paperId: paper._id });
      await Paper.findByIdAndDelete(paper._id);
    }

    await Conference.findByIdAndDelete(req.params.id);

    res.json({ msg: 'Conference and related data deleted successfully' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;