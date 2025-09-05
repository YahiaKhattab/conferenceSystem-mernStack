const express = require('express');
const router = express.Router();
const Assignment = require('../models/Assignment');
const Paper = require('../models/Paper');
const { auth, restrictTo } = require('../middleware/auth');

router.post('/', [auth, restrictTo('chair')], async (req, res) => {
  const { paperId, reviewerId } = req.body;
  try {
    const paper = await Paper.findById(paperId);
    if (!paper) return res.status(404).json({ msg: 'Paper not found' });

    if (paper.authors.some(author => author.toString() === req.user.id)) {
      return res.status(403).json({ msg: 'A chair cannot assign reviewers to their own paper' });
    }
    if (paper.authors.some(author => author.toString() === reviewerId)) {
      return res.status(403).json({ msg: 'Cannot assign a reviewer who is an author of the paper' });
    }

    const existingAssignment = await Assignment.findOne({ paperId, reviewerId });
    if (existingAssignment) {
      return res.status(400).json({ msg: 'Paper already assigned to this reviewer' });
    }

    const assignment = new Assignment({ paperId, reviewerId });
    await assignment.save();
    res.json({ msg: 'Assignment created successfully' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server error' });
  }
});

router.get('/paper/:paperId', auth, async (req, res) => {
  try {
    const assignments = await Assignment.find({ paperId: req.params.paperId })
      .populate('reviewerId', 'name email');
    res.json(assignments);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server error' });
  }
});

router.get('/reviewer/:reviewerId', auth, async (req, res) => {
  try {
    const assignments = await Assignment.find({ reviewerId: req.params.reviewerId })
      .populate({
        path: 'paperId',
        select: 'title conferenceId',
        populate: {
          path: 'conferenceId',
          select: 'name', // Optionally populate conference name for display
        },
      })
      .populate('reviewerId', 'name email');
    res.json(assignments);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server error' });
  }
});

router.delete('/paper/:paperId', [auth, restrictTo('chair')], async (req, res) => {
  try {
    const paper = await Paper.findById(req.params.paperId);
    if (!paper) return res.status(404).json({ msg: 'Paper not found' });

    const conference = await Conference.findById(paper.conferenceId);
    if (conference.chair.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Only the chair can delete assignments for this paper' });
    }

    await Assignment.deleteMany({ paperId: req.params.paperId });
    res.json({ msg: 'Assignments deleted successfully' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;