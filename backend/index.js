const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const initDatabaseConnection = require('./config/database');
const User = require('./models/User');
const Profile = require('./models/Profile');
const Question = require('./models/Question');
const Exam = require('./models/Exam');
const Result = require('./models/Result');
const Class = require('./models/Class');
const AuditLog = require('./models/AuditLog');

const classroomRouter = require('./routes/classroomRouter');
const adminRouter = require('./routes/adminRouter');
const activityLogRouter = require('./routes/activityLogRouter');

const serverApp = express();
const serverPort = process.env.PORT || 5001;

initDatabaseConnection();

serverApp.use(cors());
serverApp.use(express.json());
serverApp.use('/api/classes', classroomRouter);
serverApp.use('/api/admin', adminRouter);
serverApp.use('/api/audit-log', activityLogRouter);

const verifyAccessRole = (allowedRoles = []) => {
  return (req, res, next) => {
    const bearerHeader = req.headers.authorization;
    if (!bearerHeader) {
      return res.status(401).json({ message: 'Bạn cần đăng nhập' });
    }

    const jwtToken = bearerHeader.split(' ')[1];
    try {
      const tokenPayload = jwt.verify(jwtToken, process.env.JWT_SECRET || 'secretkey');
      if (allowedRoles.length && !allowedRoles.includes(tokenPayload.role)) {
        return res.status(403).json({ message: 'Không có quyền truy cập' });
      }
      req.user = tokenPayload;
      return next();
    } catch {
      return res.status(401).json({ message: 'Token không hợp lệ' });
    }
  };
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STUDENT_CODE_PATTERN = /^[a-zA-Z0-9]+$/;
const VALID_ANSWER_KEYS = ['A', 'B', 'C', 'D'];
const ANSWER_KEY_TO_INDEX = { A: 0, B: 1, C: 2, D: 3 };

const validateQuestionPayload = (payload = {}) => {
  const content = String(payload.content || '').trim();
  if (!content) {
    return { error: 'Vui lòng nhập nội dung câu hỏi' };
  }

  const rawOptions = Array.isArray(payload.options) ? payload.options : [];
  if (rawOptions.length !== 4) {
    return { error: 'Câu hỏi phải có đầy đủ 4 phương án A, B, C, D' };
  }

  const normalizedOptions = VALID_ANSWER_KEYS.map((key, idx) => {
    const opt = rawOptions[idx] || {};
    const text = String(opt.text ?? '').trim();
    return { key, text };
  });

  if (normalizedOptions.some((opt) => !opt.text)) {
    return { error: 'Vui lòng nhập đầy đủ cả 4 phương án A, B, C, D' };
  }

  const correctAnswer = String(payload.correctAnswer || '').trim().toUpperCase();
  if (!VALID_ANSWER_KEYS.includes(correctAnswer)) {
    return { error: 'Vui lòng chọn đáp án đúng hợp lệ (A, B, C hoặc D)' };
  }

  return {
    normalized: {
      subject: String(payload.subject || 'Toán').trim() || 'Toán',
      grade: String(payload.grade || '12').trim() || '12',
      topic: String(payload.topic || '').trim(),
      difficulty: ['easy', 'medium', 'hard'].includes(payload.difficulty) ? payload.difficulty : 'medium',
      content,
      options: normalizedOptions,
      correctAnswer,
      explanation: String(payload.explanation || '').trim()
    }
  };
};

// --- 1. ĐĂNG KÝ ---
serverApp.post('/api/auth/register', async (req, res) => {
  try {
    const { hoTen, username, email, password, role, fullName, phoneNumber, studentCode, studentId, ...extraProfileFields } = req.body;
    const resolvedHoTen = (hoTen || fullName || username || '').trim();
    if (!resolvedHoTen) {
      return res.status(400).json({ message: 'Vui lòng nhập họ và tên' });
    }

    const trimmedEmail = String(email || '').trim();
    if (!trimmedEmail || !EMAIL_PATTERN.test(trimmedEmail)) {
      return res.status(400).json({ message: 'Email không đúng định dạng' });
    }

    const trimmedPassword = String(password || '').trim();
    if (!trimmedPassword) {
      return res.status(400).json({ message: 'Vui lòng nhập mật khẩu' });
    }

    const resolvedStudentCode = String(studentCode || studentId || '').trim();
    if (resolvedStudentCode && !STUDENT_CODE_PATTERN.test(resolvedStudentCode)) {
      return res.status(400).json({ message: 'Mã sinh viên không được chứa ký tự đặc biệt' });
    }

    const foundAccount = await User.findOne({ email: trimmedEmail });
    if (foundAccount) {
      return res.status(400).json({ message: 'Email đã tồn tại' });
    }

    const pendingAccount = new User({
      hoTen: resolvedHoTen,
      username: (username || resolvedHoTen).trim(),
      studentCode: resolvedStudentCode,
      email: trimmedEmail,
      password: trimmedPassword,
      role
    });
    const createdAccount = await pendingAccount.save();

    const createdProfile = new Profile({
      user: createdAccount._id,
      fullName: resolvedHoTen,
      studentId: resolvedStudentCode,
      phoneNumber,
      ...extraProfileFields
    });
    await createdProfile.save();

    return res.status(201).json({ message: 'Đăng ký tài khoản và hồ sơ thành công' });
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi server', error: err.message });
  }
});

// --- 1b. ĐĂNG KÝ HÀNG LOẠT TỪ EXCEL (DÀNH CHO ADMIN) ---
serverApp.post('/api/auth/bulk-register', async (req, res) => {
  try {
    const { users } = req.body;
    if (!Array.isArray(users) || users.length === 0) {
      return res.status(400).json({ message: 'Danh sách dữ liệu trống.' });
    }

    let createdTotal = 0;
    let skippedTotal = 0;

    for (const item of users) {
      try {
        const resolvedHoTen = (item.hoTen || item.fullName || item.username || '').trim();
        if (!resolvedHoTen || !item.email || !item.password) {
          skippedTotal++;
          continue;
        }

        const duplicateAccount = await User.findOne({ email: item.email });
        if (duplicateAccount) {
          skippedTotal++;
          continue;
        }

        const pendingAccount = new User({
          hoTen: resolvedHoTen,
          username: (item.username || resolvedHoTen).trim(),
          email: item.email,
          password: item.password.toString(),
          role: item.role || 'student'
        });
        const createdAccount = await pendingAccount.save();

        const createdProfile = new Profile({
          user: createdAccount._id,
          fullName: resolvedHoTen
        });
        await createdProfile.save();

        createdTotal++;
      } catch {
        skippedTotal++;
      }
    }

    return res.status(201).json({
      message: `Thêm hàng loạt hoàn tất! Tạo thành công: ${createdTotal} tài khoản. Bỏ qua trùng lặp/lỗi: ${skippedTotal} tài khoản.`
    });
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi server khi import dữ liệu', error: err.message });
  }
});

// --- 2. LẤY THÔNG TIN CÁ NHÂN ---
serverApp.get('/api/profile/me', verifyAccessRole(), async (req, res) => {
  try {
    const profileDoc = await Profile.findOne({ user: req.user.id })
      .populate('user', ['hoTen', 'username', 'email', 'role']);

    if (!profileDoc) {
      const accountDoc = await User.findById(req.user.id).select('hoTen username email role');
      if (!accountDoc) {
        return res.status(404).json({ message: 'Không tìm thấy hồ sơ' });
      }
      const displayName = accountDoc.hoTen || accountDoc.username;
      return res.json({
        user: {
          _id: accountDoc._id,
          hoTen: displayName,
          name: displayName,
          username: accountDoc.username,
          email: accountDoc.email,
          role: accountDoc.role
        },
        fullName: displayName,
        phoneNumber: ''
      });
    }

    const responseObj = profileDoc.toObject();
    if (responseObj.user) {
      const displayName = responseObj.user.hoTen || responseObj.user.username || responseObj.fullName;
      responseObj.user.hoTen = displayName;
      responseObj.user.name = displayName;
    }
    return res.json(responseObj);
  } catch {
    return res.status(500).json({ message: 'Lỗi server' });
  }
});

// --- 3. CẬP NHẬT THÔNG TIN CÁ NHÂN ---
serverApp.put('/api/profile/me', verifyAccessRole(), async (req, res) => {
  try {
    const { hoTen, name, fullName, password, ...profileUpdates } = req.body;
    const nextHoTen = (hoTen || fullName || name || '').trim();

    const accountDoc = await User.findById(req.user.id);
    if (!accountDoc) {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản' });
    }

    if (nextHoTen) {
      accountDoc.hoTen = nextHoTen;
      accountDoc.username = nextHoTen;
      profileUpdates.fullName = nextHoTen;
    }
    if (password && password.trim() !== '') {
      accountDoc.password = password;
    }
    await accountDoc.save();

    const updatedProfile = await Profile.findOneAndUpdate(
      { user: req.user.id },
      { $set: { ...profileUpdates, updatedAt: new Date() } },
      { new: true, upsert: true }
    );

    const displayName = accountDoc.hoTen || accountDoc.username;
    return res.json({
      message: 'Cập nhật thành công',
      profile: updatedProfile,
      user: {
        id: accountDoc._id,
        name: displayName,
        hoTen: displayName,
        email: accountDoc.email,
        role: accountDoc.role
      }
    });
  } catch {
    return res.status(500).json({ message: 'Lỗi cập nhật hồ sơ' });
  }
});

// --- 4. ĐĂNG NHẬP ---
serverApp.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;
    const trimmedEmail = String(email || '').trim();
    const trimmedPassword = String(password || '').trim();

    if (!trimmedEmail || !trimmedPassword) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ tài khoản và mật khẩu' });
    }

    const account = await User.findOne({ email: trimmedEmail });
    if (!account) {
      return res.status(400).json({ message: 'Tài khoản không tồn tại. Vui lòng kiểm tra lại email!' });
    }
    if (role && account.role !== role) {
      return res.status(403).json({ message: 'Tài khoản không thuộc vai trò đã chọn. Vui lòng chọn đúng vai trò!' });
    }

    const passwordMatched = await bcrypt.compare(trimmedPassword, account.password);
    if (!passwordMatched) {
      return res.status(400).json({ message: 'Mật khẩu không chính xác. Vui lòng thử lại!' });
    }

    const displayName = account.hoTen || account.username;

    const jwtToken = jwt.sign(
      { id: account._id, role: account.role },
      process.env.JWT_SECRET || 'secretkey',
      { expiresIn: '1d' }
    );

    const loginActivity = new AuditLog({
      user: displayName,
      action: 'Đăng nhập',
      detail: `Người dùng ${displayName} (Vai trò: ${account.role}) đã đăng nhập vào hệ thống thành công.`,
      time: new Date()
    });
    await loginActivity.save();

    return res.json({
      token: jwtToken,
      user: {
        id: account._id,
        name: displayName,
        hoTen: displayName,
        email: account.email,
        role: account.role
      }
    });
  } catch {
    if (!res.headersSent) {
      return res.status(500).json({ message: 'Lỗi server' });
    }
    return undefined;
  }
});

// --- 5. QUẢN LÝ CÂU HỎI ---
serverApp.post('/api/questions', async (req, res) => {
  try {
    const { error, normalized } = validateQuestionPayload(req.body);
    if (error) {
      return res.status(400).json({ message: error });
    }

    const questionSource = req.body.source === 'import' ? 'import' : 'manual';
    const pendingQuestion = new Question({
      ...normalized,
      source: questionSource,
      importedAt: questionSource === 'import' ? (req.body.importedAt || new Date()) : null,
      batchId: questionSource === 'import' ? String(req.body.batchId || '').trim() : '',
      author: req.body.author
    });
    const createdQuestion = await pendingQuestion.save();
    return res.status(201).json(createdQuestion);
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi khi tạo câu hỏi', error: err.message });
  }
});

serverApp.get('/api/questions', async (req, res) => {
  try {
    const { subject, grade, difficulty, topic, source, batchId, search } = req.query;
    const andConditions = [];

    if (subject) andConditions.push({ subject });
    if (grade) andConditions.push({ grade });
    if (difficulty) andConditions.push({ difficulty });
    if (topic) andConditions.push({ topic });
    if (batchId) andConditions.push({ batchId });
    if (source === 'import') {
      andConditions.push({ source: 'import' });
    } else if (source === 'manual') {
      andConditions.push({
        $or: [{ source: 'manual' }, { source: { $exists: false } }, { source: null }]
      });
    }
    if (search && String(search).trim()) {
      const regex = { $regex: String(search).trim(), $options: 'i' };
      andConditions.push({
        $or: [{ content: regex }, { subject: regex }, { grade: regex }, { topic: regex }]
      });
    }

    const queryFilter = andConditions.length > 0 ? { $and: andConditions } : {};
    const questionList = await Question.find(queryFilter).sort({ createdAt: -1 });
    return res.json(questionList);
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi khi lấy danh sách', error: err.message });
  }
});

serverApp.put('/api/questions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { error, normalized } = validateQuestionPayload(req.body);
    if (error) {
      return res.status(400).json({ message: error });
    }

    const existingQuestion = await Question.findById(id);
    if (!existingQuestion) {
      return res.status(404).json({ message: 'Không tìm thấy câu hỏi cần sửa' });
    }

    const previousContent = existingQuestion.content;
    const previousAnswer = existingQuestion.correctAnswer;

    existingQuestion.subject = normalized.subject;
    existingQuestion.grade = normalized.grade;
    existingQuestion.topic = normalized.topic;
    existingQuestion.difficulty = normalized.difficulty;
    existingQuestion.content = normalized.content;
    existingQuestion.options = normalized.options;
    existingQuestion.correctAnswer = normalized.correctAnswer;
    existingQuestion.explanation = normalized.explanation;

    const updatedQuestion = await existingQuestion.save();

    // Đồng bộ câu hỏi trong các đề thi đã sử dụng câu hỏi này
    const affectedExams = await Exam.find({
      $or: [
        { 'questions.questionId': updatedQuestion._id },
        { 'questions.questionText': previousContent }
      ]
    });

    const syncedCorrectOption = ANSWER_KEY_TO_INDEX[updatedQuestion.correctAnswer];
    const syncedOptionTexts = updatedQuestion.options.map((opt) => opt.text);
    const affectedExamIds = [];

    for (const examDoc of affectedExams) {
      let modified = false;
      examDoc.questions.forEach((embeddedQ) => {
        const matchesById = embeddedQ.questionId && String(embeddedQ.questionId) === String(updatedQuestion._id);
        const matchesByText = embeddedQ.questionText === previousContent;
        if (matchesById || matchesByText) {
          embeddedQ.questionId = updatedQuestion._id;
          embeddedQ.questionText = updatedQuestion.content;
          embeddedQ.options = syncedOptionTexts;
          embeddedQ.correctOption = syncedCorrectOption;
          modified = true;
        }
      });

      if (modified) {
        await examDoc.save();
        affectedExamIds.push(examDoc._id);
      }
    }

    let affectedSubmissionCount = 0;
    if (affectedExamIds.length > 0) {
      affectedSubmissionCount = await Result.countDocuments({ exam: { $in: affectedExamIds } });
    }

    const answerChanged = previousAnswer !== updatedQuestion.correctAnswer;
    let warning = '';
    if (affectedExamIds.length > 0 && affectedSubmissionCount > 0) {
      warning = answerChanged
        ? `Câu hỏi đã được đồng bộ sang ${affectedExamIds.length} đề thi. Cảnh báo: Đáp án đúng đã thay đổi và có ${affectedSubmissionCount} bài làm đã nộp trước đó cần xem xét tính lại điểm.`
        : `Câu hỏi đã được đồng bộ sang ${affectedExamIds.length} đề thi. Lưu ý: Có ${affectedSubmissionCount} bài làm đã nộp trước đó liên quan đến đề thi này.`;
    } else if (affectedExamIds.length > 0) {
      warning = `Câu hỏi đã được đồng bộ trực tiếp sang ${affectedExamIds.length} đề thi hiện có.`;
    }

    return res.json({
      message: 'Cập nhật câu hỏi thành công!',
      question: updatedQuestion,
      syncedExamCount: affectedExamIds.length,
      affectedSubmissionCount,
      warning
    });
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi khi cập nhật câu hỏi', error: err.message });
  }
});

serverApp.post('/api/questions/import', async (req, res) => {
  try {
    const { questions, author, batchId: incomingBatchId } = req.body;
    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ message: 'Danh sách câu hỏi import trống' });
    }

    const existingDocs = await Question.find({}, 'content');
    const existingSet = new Set(existingDocs.map((doc) => String(doc.content || '').trim().toLowerCase()));
    const batchSet = new Set();

    const batchId = String(incomingBatchId || `IMP_${Date.now()}`).trim();
    const importedAt = new Date();
    const validToInsert = [];
    const rowErrors = [];

    questions.forEach((rawItem, idx) => {
      const rowNum = idx + 1;
      const { error, normalized } = validateQuestionPayload(rawItem);
      if (error) {
        rowErrors.push({ row: rowNum, message: error });
        return;
      }

      const contentKey = normalized.content.toLowerCase();
      if (existingSet.has(contentKey) || batchSet.has(contentKey)) {
        rowErrors.push({ row: rowNum, message: 'Câu hỏi bị trùng lặp' });
        return;
      }

      batchSet.add(contentKey);
      validToInsert.push({
        ...normalized,
        source: 'import',
        importedAt,
        batchId,
        author: rawItem.author || author
      });
    });

    const createdQuestions = validToInsert.length > 0 ? await Question.insertMany(validToInsert) : [];

    return res.status(201).json({
      message: `Import hoàn tất: đã lưu ${createdQuestions.length} câu hỏi${rowErrors.length ? `, bỏ qua ${rowErrors.length} dòng lỗi/trùng` : ''}.`,
      batchId,
      importedAt,
      createdQuestions,
      createdCount: createdQuestions.length,
      skippedCount: rowErrors.length,
      errors: rowErrors
    });
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi server khi import câu hỏi', error: err.message });
  }
});

serverApp.post('/api/questions/bulk-delete', async (req, res) => {
  try {
    const { questionIds, batchId } = req.body;
    let deleteResult;
    if (Array.isArray(questionIds) && questionIds.length > 0) {
      deleteResult = await Question.deleteMany({ _id: { $in: questionIds } });
    } else if (batchId && String(batchId).trim()) {
      deleteResult = await Question.deleteMany({ batchId: String(batchId).trim(), source: 'import' });
    } else {
      return res.status(400).json({ message: 'Vui lòng chọn câu hỏi hoặc đợt import cần xóa' });
    }

    return res.json({
      message: `Đã xóa ${deleteResult.deletedCount} câu hỏi thành công.`,
      deletedCount: deleteResult.deletedCount
    });
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi khi xóa hàng loạt câu hỏi', error: err.message });
  }
});

serverApp.delete('/api/questions/:id', async (req, res) => {
  try {
    const deletedQuestion = await Question.findByIdAndDelete(req.params.id);
    if (!deletedQuestion) {
      return res.status(404).json({ message: 'Không tìm thấy câu hỏi để xóa' });
    }
    return res.json({ message: 'Xóa câu hỏi thành công' });
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi khi xóa câu hỏi', error: err.message });
  }
});

// --- 6. QUẢN LÝ KỲ THI ---
serverApp.post('/api/exams', async (req, res) => {
  try {
    const {
      title, description, startTime, endTime, questionIds, creator,
      classId, subject, grade, durationMinutes, passMark,
      randomizeQuestions, showAnswersAfterExam, randomCount
    } = req.body;

    const trimmedTitle = String(title || '').trim();
    if (!trimmedTitle) {
      return res.status(400).json({ message: 'Vui lòng nhập tên bài thi' });
    }
    if (!classId) {
      return res.status(400).json({ message: 'Vui lòng chọn lớp học tham gia thi' });
    }

    const durationRaw = String(durationMinutes ?? '').trim();
    if (!/^[1-9]\d*$/.test(durationRaw)) {
      return res.status(400).json({ message: 'Thời lượng thi phải là số nguyên dương lớn hơn 0' });
    }
    const parsedDuration = Number(durationRaw);

    if (!startTime || !endTime) {
      return res.status(400).json({ message: 'Vui lòng chọn thời gian mở đề và đóng đề' });
    }
    const openDate = new Date(startTime);
    const closeDate = new Date(endTime);
    if (Number.isNaN(openDate.getTime()) || Number.isNaN(closeDate.getTime()) || openDate >= closeDate) {
      return res.status(400).json({ message: 'Thời gian mở đề phải nhỏ hơn thời gian đóng đề' });
    }

    let chosenQuestions = [];
    if (Array.isArray(questionIds) && questionIds.length > 0) {
      chosenQuestions = await Question.find({ _id: { $in: questionIds } });
    } else if (randomCount !== undefined && randomCount !== null && String(randomCount).trim() !== '') {
      const rcRaw = String(randomCount).trim();
      if (!/^[1-9]\d*$/.test(rcRaw)) {
        return res.status(400).json({ message: 'Số câu ngẫu nhiên phải là số nguyên dương' });
      }
      const rcNum = Number(rcRaw);
      const poolFilter = {};
      if (subject) poolFilter.subject = subject;
      if (grade) poolFilter.grade = grade;
      const pool = await Question.find(poolFilter);
      if (rcNum > pool.length) {
        return res.status(400).json({ message: `Số câu ngẫu nhiên (${rcNum}) vượt quá tổng số câu hỏi hiện có (${pool.length})` });
      }
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      chosenQuestions = pool.slice(0, rcNum);
    }

    if (chosenQuestions.length === 0) {
      return res.status(400).json({ message: 'Vui lòng chọn ít nhất 1 câu hỏi cho bài thi' });
    }

    const formattedItems = chosenQuestions.map((item) => ({
      questionId: item._id,
      questionText: item.content,
      options: item.options.map((opt) => opt.text),
      correctOption: ANSWER_KEY_TO_INDEX[item.correctAnswer] ?? 3
    }));

    const createdExam = new Exam({
      title: trimmedTitle,
      description,
      creator,
      classId,
      subject,
      grade,
      durationMinutes: parsedDuration,
      passMark,
      randomizeQuestions,
      showAnswersAfterExam,
      startTime: openDate,
      endTime: closeDate,
      questions: formattedItems
    });

    await createdExam.save();
    return res.status(201).json({ message: 'Tạo bài thi thành công!', examId: createdExam._id });
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi khi tạo bài thi', error: err.message });
  }
});

const handleDeleteExam = async (req, res) => {
  try {
    const examId = req.params.id;
    const examDoc = await Exam.findById(examId);
    if (!examDoc) {
      return res.status(404).json({ message: 'Không tìm thấy bài thi để xóa' });
    }

    const submissionCount = await Result.countDocuments({ exam: examId });
    const hasStarted = examDoc.startTime && new Date() >= new Date(examDoc.startTime);

    if (req.query.force !== 'true' && (submissionCount > 0 || hasStarted)) {
      const reason = submissionCount > 0
        ? `Đề thi "${examDoc.title}" đã có ${submissionCount} bài làm được nộp.`
        : `Đề thi "${examDoc.title}" đã đến thời gian tổ chức thi.`;
      return res.status(409).json({
        requiresConfirm: true,
        submissionCount,
        hasStarted,
        message: `${reason} Bạn có chắc chắn vẫn muốn xóa đề thi này không?`
      });
    }

    await Exam.findByIdAndDelete(examId);
    return res.json({ message: 'Xóa đề thi thành công' });
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi khi xóa đề thi', error: err.message });
  }
};

serverApp.delete('/api/exams/:id', handleDeleteExam);
serverApp.delete('/api/admin/exams/:id', handleDeleteExam);

serverApp.get('/api/exams', async (req, res) => {
  try {
    const examList = await Exam.find()
      .populate('classId', 'className joinCode')
      .sort({ startTime: 1 });
    return res.json(examList);
  } catch {
    return res.status(500).json({ message: 'Lỗi khi lấy danh sách bài thi' });
  }
});

serverApp.get('/api/exams/:id', async (req, res) => {
  try {
    const examDoc = await Exam.findById(req.params.id);
    if (!examDoc) {
      return res.status(404).json({ message: 'Không tìm thấy bài thi' });
    }
    return res.json(examDoc);
  } catch {
    return res.status(500).json({ message: 'Lỗi server khi lấy chi tiết bài thi' });
  }
});

// --- 7. LẤY BÀI THI CHO HỌC SINH ---
serverApp.get('/api/exams/student/:studentId', verifyAccessRole(), async (req, res) => {
  try {
    const { studentId } = req.params;

    const enrolledClasses = await Class.find({ students: studentId });
    if (!enrolledClasses || enrolledClasses.length === 0) {
      return res.json([]);
    }

    const enrolledClassIds = enrolledClasses.map((cls) => cls._id);
    const assignedExams = await Exam.find({
      classId: { $in: enrolledClassIds }
    }).sort({ startTime: 1 });

    const completedSubmissions = await Result.find({ student: studentId }, 'exam');
    const finishedExamIds = completedSubmissions.map((sub) => sub.exam.toString());

    const annotatedExams = assignedExams.map((examDoc) => ({
      ...examDoc._doc,
      isCompleted: finishedExamIds.includes(examDoc._id.toString())
    }));

    return res.json(annotatedExams);
  } catch (err) {
    console.error('Lỗi lấy bài thi HS:', err);
    return res.status(500).json({ message: 'Lỗi server' });
  }
});

// --- 8. NỘP BÀI & KẾT QUẢ ---
serverApp.post('/api/results/submit', async (req, res) => {
  try {
    const { examId, studentId, studentAnswers, hoTen: bodyHoTen } = req.body;
    const examDoc = await Exam.findById(examId);
    if (!examDoc) {
      return res.status(404).json({ message: 'Không tìm thấy bài thi' });
    }

    const [studentAccount, profileDoc] = await Promise.all([
      User.findById(studentId).select('hoTen username'),
      Profile.findOne({ user: studentId }).select('fullName')
    ]);
    const resolvedHoTen = (
      studentAccount?.hoTen ||
      studentAccount?.username ||
      profileDoc?.fullName ||
      bodyHoTen ||
      ''
    ).trim();

    const safeAnswers = studentAnswers && typeof studentAnswers === 'object' ? studentAnswers : {};
    let matchedCount = 0;
    const gradedAnswers = examDoc.questions.map((questionItem, qIdx) => {
      const rawPicked = safeAnswers[qIdx];
      const pickedOption = typeof rawPicked === 'number' && rawPicked >= 0 && rawPicked <= 3 ? rawPicked : -1;
      const answerIsCorrect = pickedOption !== -1 && pickedOption === questionItem.correctOption;
      if (answerIsCorrect) matchedCount++;
      return {
        questionText: questionItem.questionText,
        selectedOption: pickedOption,
        correctOption: questionItem.correctOption,
        isCorrect: answerIsCorrect
      };
    });

    const totalQuestions = examDoc.questions.length;
    const computedScore = totalQuestions > 0 ? (matchedCount / totalQuestions) * 10 : 0;
    const submissionDoc = new Result({
      student: studentId,
      hoTen: resolvedHoTen,
      exam: examId,
      answers: gradedAnswers,
      score: Number(computedScore.toFixed(2)),
      totalQuestions,
      correctCount: matchedCount
    });

    await submissionDoc.save();
    return res.status(201).json({
      message: 'Nộp bài thành công',
      score: submissionDoc.score,
      correctCount: matchedCount,
      totalQuestions,
      hoTen: resolvedHoTen,
      resultId: submissionDoc._id
    });
  } catch {
    return res.status(500).json({ message: 'Lỗi server khi lưu kết quả' });
  }
});

serverApp.get('/api/results/student/:studentId', async (req, res) => {
  try {
    const { studentId } = req.params;
    const submissionList = await Result.find({ student: studentId })
      .populate('exam', 'title durationMinutes subject grade')
      .populate('student', 'hoTen username email')
      .sort({ completedAt: -1 });

    const enrichedSubmissions = submissionList.map((doc) => {
      const plain = doc.toObject();
      const studentName = plain.hoTen || plain.student?.hoTen || plain.student?.username || '';
      plain.hoTen = studentName;
      if (plain.student) {
        plain.student.hoTen = studentName;
      }
      return plain;
    });

    return res.json(enrichedSubmissions);
  } catch {
    return res.status(500).json({ message: 'Lỗi lấy dữ liệu' });
  }
});

// --- 9. THỐNG KÊ GIÁO VIÊN ---
serverApp.get('/api/teacher/stats', async (req, res) => {
  try {
    const totalExams = await Exam.countDocuments();
    const totalQuestions = await Question.countDocuments();
    const totalResults = await Result.countDocuments();
    const participatingStudents = await Result.distinct('student');

    return res.json({
      totalExams,
      totalQuestions,
      totalResults,
      totalStudents: participatingStudents.length
    });
  } catch {
    return res.status(500).json({ message: 'Lỗi lấy thống kê giáo viên' });
  }
});

serverApp.get('/api/teacher/recent-exams', async (req, res) => {
  try {
    const latestExams = await Exam.find().sort({ createdAt: -1 }).limit(5);
    return res.json(latestExams);
  } catch {
    return res.status(500).json({ message: 'Lỗi lấy danh sách bài thi gần đây' });
  }
});

serverApp.get('/api/results/exam/:examId', async (req, res) => {
  try {
    const [examDoc, examResults] = await Promise.all([
      Exam.findById(req.params.examId).populate('classId', 'className joinCode'),
      Result.find({ exam: req.params.examId })
        .populate('student', 'hoTen username studentCode email')
        .sort({ score: -1 })
    ]);

    const examClassName = examDoc?.classId?.className || '';

    const enrichedResults = examResults.map((doc) => {
      const plain = doc.toObject();
      const studentName = plain.hoTen || plain.student?.hoTen || plain.student?.username || '';
      plain.hoTen = studentName;
      plain.className = examClassName;
      if (plain.student) {
        plain.student.hoTen = studentName;
      }
      return plain;
    });

    return res.json(enrichedResults);
  } catch {
    return res.status(500).json({ message: 'Lỗi lấy danh sách điểm' });
  }
});

// --- 10. CHI TIẾT BÀI LÀM (BẢO MẬT THEO VAI TRÒ) ---
serverApp.get('/api/results/:id', verifyAccessRole(), async (req, res) => {
  try {
    const submissionDoc = await Result.findById(req.params.id)
      .populate('exam')
      .populate('student', 'hoTen username email role');

    if (!submissionDoc) {
      return res.status(404).json({ message: 'Không tìm thấy chi tiết bài làm' });
    }

    const actorRole = req.user.role;
    const actorId = String(req.user.id);
    const ownerId = String(submissionDoc.student?._id || submissionDoc.student);

    if (actorRole === 'student') {
      if (ownerId !== actorId) {
        return res.status(403).json({ message: 'Bạn chỉ được phép xem chi tiết bài làm của chính mình' });
      }
    } else if (actorRole === 'teacher') {
      const examDoc = submissionDoc.exam;
      const isExamCreator = examDoc?.creator && String(examDoc.creator) === actorId;
      let ownsAssignedClass = false;
      if (!isExamCreator && examDoc?.classId) {
        const assignedClass = await Class.findById(examDoc.classId).select('teacherId');
        ownsAssignedClass = Boolean(assignedClass && String(assignedClass.teacherId) === actorId);
      }
      if (!isExamCreator && !ownsAssignedClass) {
        return res.status(403).json({ message: 'Bạn không có quyền xem bài làm thuộc bài thi của giáo viên khác' });
      }
    } else if (actorRole !== 'admin') {
      return res.status(403).json({ message: 'Không có quyền truy cập' });
    }

    const plainSubmission = submissionDoc.toObject();
    const studentHoTen =
      plainSubmission.hoTen ||
      plainSubmission.student?.hoTen ||
      plainSubmission.student?.username ||
      '';

    plainSubmission.hoTen = studentHoTen;
    if (plainSubmission.student) {
      plainSubmission.student.hoTen = studentHoTen;
    }

    const optionLetters = ['A', 'B', 'C', 'D'];
    const examQuestions = plainSubmission.exam?.questions || [];
    const recordedAnswers = plainSubmission.answers || [];

    plainSubmission.chiTietBaiLam = examQuestions.map((questionItem, qIdx) => {
      const ansEntry = recordedAnswers[qIdx] || {
        selectedOption: -1,
        correctOption: questionItem.correctOption,
        isCorrect: false
      };
      const selectedIdx = typeof ansEntry.selectedOption === 'number' ? ansEntry.selectedOption : -1;
      const correctIdx = typeof questionItem.correctOption === 'number' ? questionItem.correctOption : ansEntry.correctOption;

      const dapAnDaChon =
        selectedIdx >= 0 && questionItem.options?.[selectedIdx] !== undefined
          ? `${optionLetters[selectedIdx]}. ${questionItem.options[selectedIdx]}`
          : 'Chưa chọn';
      const dapAnDung =
        correctIdx >= 0 && questionItem.options?.[correctIdx] !== undefined
          ? `${optionLetters[correctIdx]}. ${questionItem.options[correctIdx]}`
          : '';

      return {
        questionNumber: qIdx + 1,
        questionText: questionItem.questionText,
        options: questionItem.options || [],
        selectedOption: selectedIdx,
        correctOption: correctIdx,
        dapAnDaChon,
        dapAnDung,
        isCorrect: Boolean(ansEntry.isCorrect)
      };
    });

    return res.json(plainSubmission);
  } catch {
    return res.status(500).json({ message: 'Lỗi server khi lấy chi tiết bài làm' });
  }
});

serverApp.listen(serverPort, () => {
  console.log(`Server đang chạy tại port: ${serverPort}`);
});
