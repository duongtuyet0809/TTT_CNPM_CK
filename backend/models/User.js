const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const accountSchema = new mongoose.Schema({
  hoTen: { type: String, required: true, trim: true },
  username: { type: String, required: true, trim: true },
  studentCode: { type: String, trim: true, default: '' },
  email: { type: String, required: true, unique: true, trim: true },
  password: { type: String, required: true },
  role: {
    type: String,
    enum: ['student', 'teacher', 'admin'],
    default: 'student'
  }
}, { timestamps: true });

accountSchema.pre('validate', function () {
  if (!this.hoTen && this.username) {
    this.hoTen = this.username;
  }
  if (!this.username && this.hoTen) {
    this.username = this.hoTen;
  }
});

accountSchema.pre('save', async function () {
  if (!this.isModified('password')) return;

  const saltRounds = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, saltRounds);
});

module.exports = mongoose.model('User', accountSchema);
