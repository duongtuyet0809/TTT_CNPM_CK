const express = require('express');
const Class = require('../models/Class');
const Exam = require('../models/Exam');
const User = require('../models/User');
const { requireAuthToken, requireTeacherRole } = require('../middleware/authGuard');

const classroomRouter = express.Router();

// 1. [POST] Tạo lớp mới (Chỉ Giáo viên)
classroomRouter.post('/create', requireAuthToken, requireTeacherRole, async (req, res) => {
  try {
    const { className } = req.body;
    const createdClassroom = new Class({
      className,
      teacherId: req.user.id
    });

    await createdClassroom.save();
    return res.status(201).json(createdClassroom);
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi tạo lớp học', error: err.message });
  }
});

// 2. [GET] Lấy danh sách lớp do Giáo viên tạo
classroomRouter.get('/', requireAuthToken, requireTeacherRole, async (req, res) => {
  try {
    const teacherClassrooms = await Class.find({ teacherId: req.user.id }).sort({ createdAt: -1 });
    return res.json(teacherClassrooms);
  } catch {
    return res.status(500).json({ message: 'Lỗi lấy danh sách lớp' });
  }
});

// 3. [GET] Lấy danh sách các lớp Học sinh đang đăng nhập đã tham gia
const getStudentEnrolledClasses = async (req, res) => {
  try {
    const currentStudentId = req.user.id;
    const joinedClasses = await Class.find({ students: currentStudentId })
      .populate('teacherId', 'hoTen username email')
      .sort({ createdAt: -1 });

    if (joinedClasses.length === 0) {
      return res.json([]);
    }

    const classIds = joinedClasses.map((cls) => cls._id);
    const classExams = await Exam.find({ classId: { $in: classIds } }, 'classId startTime endTime');
    const now = new Date();

    const examCountsByClass = new Map();
    classExams.forEach((ex) => {
      const key = String(ex.classId);
      const entry = examCountsByClass.get(key) || { totalExams: 0, openExams: 0 };
      entry.totalExams += 1;
      const openAt = new Date(ex.startTime);
      const closeAt = new Date(ex.endTime);
      if (now >= openAt && now < closeAt) {
        entry.openExams += 1;
      }
      examCountsByClass.set(key, entry);
    });

    const formatted = joinedClasses.map((cls) => {
      const counts = examCountsByClass.get(String(cls._id)) || { totalExams: 0, openExams: 0 };
      const teacherName =
        cls.teacherId?.hoTen || cls.teacherId?.username || 'Giáo viên';
      return {
        _id: cls._id,
        className: cls.className,
        joinCode: cls.joinCode,
        teacherName,
        studentCount: Array.isArray(cls.students) ? cls.students.length : 0,
        totalExams: counts.totalExams,
        openExams: counts.openExams,
        createdAt: cls.createdAt
      };
    });

    return res.json(formatted);
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi lấy danh sách lớp đã tham gia', error: err.message });
  }
};

classroomRouter.get('/student', requireAuthToken, getStudentEnrolledClasses);
classroomRouter.get('/my-classes', requireAuthToken, getStudentEnrolledClasses);

// 4. [POST] Tham gia lớp học (Học sinh nhập mã)
classroomRouter.post('/join', requireAuthToken, async (req, res) => {
  try {
    const { joinCode } = req.body;
    const currentStudentId = req.user.id;

    const classroomDoc = await Class.findOne({ joinCode });
    if (!classroomDoc) {
      return res.status(404).json({ message: 'Mã lớp không tồn tại' });
    }

    if (classroomDoc.students.some((sid) => String(sid) === String(currentStudentId))) {
      return res.status(400).json({ message: 'Bạn đã tham gia lớp này rồi' });
    }

    classroomDoc.students.push(currentStudentId);
    await classroomDoc.save();

    return res.json({ message: 'Tham gia lớp thành công', className: classroomDoc.className });
  } catch {
    return res.status(500).json({ message: 'Lỗi tham gia lớp' });
  }
});

// 5. [POST / DELETE] Học sinh rời khỏi lớp học
const handleLeaveClassroom = async (req, res) => {
  try {
    if (req.user?.role !== 'student') {
      return res.status(403).json({ message: 'Chức năng rời lớp chỉ dành cho tài khoản Học sinh.' });
    }

    const { classId } = req.params;
    const currentStudentId = req.user.id;

    const classroomDoc = await Class.findById(classId);
    if (!classroomDoc) {
      return res.status(404).json({ message: 'Không tìm thấy lớp học.' });
    }

    const isEnrolled = classroomDoc.students.some((sid) => String(sid) === String(currentStudentId));
    if (!isEnrolled) {
      return res.status(400).json({ message: 'Bạn không thuộc lớp học này.' });
    }

    await Class.findByIdAndUpdate(classId, {
      $pull: { students: currentStudentId }
    });

    return res.json({
      message: `Đã rời khỏi lớp "${classroomDoc.className}" thành công.`,
      classId,
      className: classroomDoc.className
    });
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi khi rời khỏi lớp học', error: err.message });
  }
};

classroomRouter.post('/:classId/leave', requireAuthToken, handleLeaveClassroom);
classroomRouter.delete('/:classId/leave', requireAuthToken, handleLeaveClassroom);

// 6. [GET] Lấy chi tiết một lớp (bao gồm danh sách sinh viên)
classroomRouter.get('/:id', requireAuthToken, async (req, res) => {
  try {
    const classroomDoc = await Class.findById(req.params.id)
      .populate('students', 'hoTen username email');

    if (!classroomDoc) {
      return res.status(404).json({ message: 'Không tìm thấy lớp học' });
    }
    return res.json(classroomDoc);
  } catch {
    return res.status(500).json({ message: 'Lỗi lấy chi tiết lớp' });
  }
});

// 7. [POST] Thêm sinh viên thủ công bằng Email
classroomRouter.post('/:id/add-student', requireAuthToken, requireTeacherRole, async (req, res) => {
  try {
    const { email } = req.body;
    const studentAccount = await User.findOne({ email });

    if (!studentAccount) {
      return res.status(404).json({ message: 'Không tìm thấy sinh viên với email này' });
    }

    const classroomDoc = await Class.findById(req.params.id);
    if (!classroomDoc) {
      return res.status(404).json({ message: 'Không tìm thấy lớp học' });
    }

    if (classroomDoc.students.includes(studentAccount._id)) {
      return res.status(400).json({ message: 'Sinh viên này đã có trong lớp' });
    }

    classroomDoc.students.push(studentAccount._id);
    await classroomDoc.save();
    return res.json({ message: 'Đã thêm sinh viên thành công' });
  } catch {
    return res.status(500).json({ message: 'Lỗi khi thêm sinh viên' });
  }
});

// 8. [POST] Import sinh viên hàng loạt
classroomRouter.post('/:id/import-students', requireAuthToken, requireTeacherRole, async (req, res) => {
  try {
    const { emails } = req.body;
    const matchedStudents = await User.find({ email: { $in: emails } });
    const matchedIds = matchedStudents.map((item) => item._id);

    await Class.findByIdAndUpdate(req.params.id, {
      $addToSet: { students: { $each: matchedIds } }
    });

    return res.json({ message: 'Import danh sách sinh viên thành công' });
  } catch {
    return res.status(500).json({ message: 'Lỗi khi import sinh viên' });
  }
});

module.exports = classroomRouter;
