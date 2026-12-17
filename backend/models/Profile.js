const mongoose = require('mongoose');

const userProfileSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  fullName: { type: String, required: true },
  phoneNumber: { type: String },
  avatar: { type: String, default: '' },
  address: { type: String },
  bio: { type: String },
  studentId: { type: String },
  teacherId: { type: String },
  major: { type: String },
  class: { type: String },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Profile', userProfileSchema);
