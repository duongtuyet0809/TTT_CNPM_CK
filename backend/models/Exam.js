const mongoose = require('mongoose');

const assessmentSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  classId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Class'
  },
  maxAttempts: {
    type: Number,
    default: 1
  },
  subject: { type: String },
  grade: { type: String },
  durationMinutes: { type: Number },
  passMark: { type: Number, default: 5 },
  randomizeQuestions: { type: Boolean, default: false },
  showAnswersAfterExam: { type: Boolean, default: false },
  status: { type: String, enum: ['Đang diễn ra', 'Đã kết thúc'], default: 'Đang diễn ra' },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  questions: [{
    questionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Question' },
    questionText: { type: String, required: true },
    options: {
      type: [String],
      validate: [v => v.length === 4, 'Phải có đúng 4 đáp án']
    },
    correctOption: { type: Number, required: true, min: 0, max: 3 }
  }],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Exam', assessmentSchema);
