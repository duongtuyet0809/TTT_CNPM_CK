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

// --- 1. ĐĂNG KÝ ---
serverApp.post('/api/auth/register', async (req, res) => {
  try {
    const { username, email, password, role, fullName, phoneNumber, ...extraProfileFields } = req.body;

    const foundAccount = await User.findOne({ email });
    if (foundAccount) {
      return res.status(400).json({ message: 'Email đã tồn tại' });
    }

    const pendingAccount = new User({ username, email, password, role });
    const createdAccount = await pendingAccount.save();

    const createdProfile = new Profile({
      user: createdAccount._id,
      fullName: fullName || username,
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
        const duplicateAccount = await User.findOne({ email: item.email });
        if (duplicateAccount) {
          skippedTotal++;
          continue;
        }

        const pendingAccount = new User({
          username: item.username,
          email: item.email,
          password: item.password.toString(),
          role: item.role || 'student'
        });
        const createdAccount = await pendingAccount.save();

        const createdProfile = new Profile({
          user: createdAccount._id,
          fullName: item.username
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
      .populate('user', ['name', 'email', 'role']);

    if (!profileDoc) {
      return res.status(404).json({ message: 'Không tìm thấy hồ sơ' });
    }
    return res.json(profileDoc);
  } catch {
    return res.status(500).json({ message: 'Lỗi server' });
  }
});

// --- 3. CẬP NHẬT THÔNG TIN CÁ NHÂN ---
serverApp.put('/api/profile/me', verifyAccessRole(), async (req, res) => {
  try {
    const patchData = req.body;
    const updatedProfile = await Profile.findOneAndUpdate(
      { user: req.user.id },
      { $set: patchData },
      { new: true }
    );
    return res.json({ message: 'Cập nhật thành công', profile: updatedProfile });
  } catch {
    return res.status(500).json({ message: 'Lỗi cập nhật hồ sơ' });
  }
});

// --- 4. ĐĂNG NHẬP ---
serverApp.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;
    const account = await User.findOne({ email });
    if (!account) {
      return res.status(400).json({ message: 'Email không tồn tại' });
    }
    if (role && account.role !== role) {
      return res.status(403).json({ message: 'Vai trò không hợp lệ' });
    }

    const passwordMatched = await bcrypt.compare(password, account.password);
    if (!passwordMatched) {
      return res.status(400).json({ message: 'Mật khẩu không đúng' });
    }

    const jwtToken = jwt.sign(
      { id: account._id, role: account.role },
      process.env.JWT_SECRET || 'secretkey',
      { expiresIn: '1d' }
    );

    const loginActivity = new AuditLog({
      user: account.username,
      action: 'Đăng nhập',
      detail: `Người dùng ${account.username} (Vai trò: ${account.role}) đã đăng nhập vào hệ thống thành công.`,
      time: new Date()
    });
    await loginActivity.save();

    return res.json({
      token: jwtToken,
      user: {
        id: account._id,
        name: account.username,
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
    const pendingQuestion = new Question(req.body);
    const createdQuestion = await pendingQuestion.save();
    return res.status(201).json(createdQuestion);
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi khi tạo câu hỏi', error: err.message });
  }
});

serverApp.get('/api/questions', async (req, res) => {
  try {
    const { subject, grade, difficulty } = req.query;
    const queryFilter = {};
    if (subject) queryFilter.subject = subject;
    if (grade) queryFilter.grade = grade;
    if (difficulty) queryFilter.difficulty = difficulty;
    const questionList = await Question.find(queryFilter).sort({ createdAt: -1 });
    return res.json(questionList);
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi khi lấy danh sách', error: err.message });
  }
});

// --- 6. QUẢN LÝ KỲ THI ---
serverApp.post('/api/exams', async (req, res) => {
  try {
    const {
      title, description, startTime, endTime, questionIds, creator,
      classId, subject, grade, durationMinutes, passMark,
      randomizeQuestions, showAnswersAfterExam
    } = req.body;

    const chosenQuestions = await Question.find({ _id: { $in: questionIds } });
    if (chosenQuestions.length === 0) {
      return res.status(400).json({ message: 'Không tìm thấy câu hỏi nào được chọn' });
    }

    const answerIndexMap = { A: 0, B: 1, C: 2, D: 3 };
    const formattedItems = chosenQuestions.map((item) => ({
      questionText: item.content,
      options: item.options.map((opt) => opt.text),
      correctOption: answerIndexMap[item.correctAnswer] ?? 3
    }));

    const createdExam = new Exam({
      title,
      description,
      creator,
      classId,
      subject,
      grade,
      durationMinutes,
      passMark,
      randomizeQuestions,
      showAnswersAfterExam,
      startTime,
      endTime,
      questions: formattedItems
    });

    await createdExam.save();
    return res.status(201).json({ message: 'Tạo bài thi thành công!', examId: createdExam._id });
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi khi tạo bài thi', error: err.message });
  }
});

serverApp.get('/api/exams', async (req, res) => {
  try {
    const examList = await Exam.find().sort({ startTime: 1 });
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
    const { examId, studentId, studentAnswers } = req.body;
    const examDoc = await Exam.findById(examId);
    if (!examDoc) {
      return res.status(404).json({ message: 'Không tìm thấy bài thi' });
    }

    let matchedCount = 0;
    const gradedAnswers = examDoc.questions.map((questionItem, qIdx) => {
      const pickedOption = studentAnswers[qIdx];
      const answerIsCorrect = pickedOption === questionItem.correctOption;
      if (answerIsCorrect) matchedCount++;
      return {
        questionText: questionItem.questionText,
        selectedOption: pickedOption !== undefined ? pickedOption : -1,
        correctOption: questionItem.correctOption,
        isCorrect: answerIsCorrect
      };
    });

    const computedScore = (matchedCount / examDoc.questions.length) * 10;
    const submissionDoc = new Result({
      student: studentId,
      exam: examId,
      answers: gradedAnswers,
      score: Number(computedScore.toFixed(2)),
      totalQuestions: examDoc.questions.length,
      correctCount: matchedCount
    });

    await submissionDoc.save();
    return res.status(201).json({ message: 'Nộp bài thành công', score: submissionDoc.score });
  } catch {
    return res.status(500).json({ message: 'Lỗi server khi lưu kết quả' });
  }
});

serverApp.get('/api/results/student/:studentId', async (req, res) => {
  try {
    const { studentId } = req.params;
    const submissionList = await Result.find({ student: studentId })
      .populate('exam', 'title')
      .sort({ completedAt: -1 });
    return res.json(submissionList);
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
    const examResults = await Result.find({ exam: req.params.examId })
      .populate('student', 'name email')
      .sort({ score: -1 });
    return res.json(examResults);
  } catch {
    return res.status(500).json({ message: 'Lỗi lấy danh sách điểm' });
  }
});

serverApp.listen(serverPort, () => {
  console.log(`Server đang chạy tại port: ${serverPort}`);
});
