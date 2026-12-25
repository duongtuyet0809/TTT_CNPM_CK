const mongoose = require('mongoose');

const questionBankSchema = new mongoose.Schema({
  subject: { type: String, required: true },
  grade: { type: String, required: true },
  topic: { type: String, trim: true, default: '' },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium'
  },
  content: { type: String, required: true },
  options: [
    {
      key: { type: String, required: true },
      text: { type: String, required: true }
    }
  ],
  correctAnswer: { type: String, required: true },
  explanation: { type: String },
  source: {
    type: String,
    enum: ['manual', 'import'],
    default: 'manual'
  },
  importedAt: { type: Date, default: null },
  batchId: { type: String, trim: true, default: '' },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Question', questionBankSchema);
