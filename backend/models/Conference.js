const mongoose = require('mongoose');

const conferenceSchema = new mongoose.Schema({
  name: { type: String, required: true },
  submissionDeadline: { type: Date, required: true }, 
  chair: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Conference', conferenceSchema);