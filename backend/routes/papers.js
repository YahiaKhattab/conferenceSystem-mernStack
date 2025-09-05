const express = require('express');
const router = express.Router();
const { auth, restrictTo } = require('../middleware/auth');
const Paper = require('../models/Paper');
const Conference = require('../models/Conference');
const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    const filetypes = /pdf/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed!'));
    }
  },
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.post('/', [
  auth,
  restrictTo('author'),
  upload.single('file'),
], async (req, res) => {
  console.log('Received paper submission:', req.body, req.file);

  try {
    if (!req.body.title) {
      return res.status(400).json({ msg: 'Title is required' });
    }
    if (!req.body.conferenceId) {
      return res.status(400).json({ msg: 'Conference ID is required' });
    }

    const conference = await Conference.findById(req.body.conferenceId);
    if (!conference) {
      return res.status(404).json({ msg: 'Conference not found' });
    }

    const currentDate = new Date();
    if (new Date(conference.submissionDeadline) <= currentDate) {
      return res.status(400).json({ msg: 'Submission deadline has passed for this conference' });
    }

    if (!req.file) {
      return res.status(400).json({ msg: 'Paper file (PDF) is required' });
    }

    const paperData = {
      title: req.body.title,
      filePath: req.file.path,
      authors: [req.user.id],
      conferenceId: req.body.conferenceId,
      submittedAt: new Date(),
      createdAt: new Date(),
    };
    console.log('Paper data before saving:', paperData);

    const paper = new Paper(paperData);
    await paper.save();
    res.json({ msg: 'Paper submitted successfully' });
  } catch (err) {
    console.error('Paper submission error:', err.message);
    res.status(500).json({ msg: err.message || 'Server error' });
  }
});

router.get('/conference/:conferenceId', auth, async (req, res) => {
  try {
    const papers = await Paper.find({ conferenceId: req.params.conferenceId })
      .populate('authors', 'name email')
      .populate('conferenceId', 'name');
    res.json(papers);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server error' });
  }
});

router.get('/reviewer/:reviewerId', auth, async (req, res) => {
  try {
    const assignments = await Assignment.find({ reviewer: req.params.reviewerId })
      .populate({
        path: 'paper',
        populate: [
          { path: 'authors', select: 'name email' },
          { path: 'conferenceId', select: 'name' },
        ],
      });
    const papers = assignments.map(assignment => assignment.paper);
    res.json(papers);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;