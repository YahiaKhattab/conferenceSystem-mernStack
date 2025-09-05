const mongoose = require('mongoose');

const decisionSchema = new mongoose.Schema({
  paperId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Paper',
    required: true,
  },
  status: {
    type: String,
    enum: ['accepted', 'rejected'],
    required: true,
  },
  chairId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Decision', decisionSchema);