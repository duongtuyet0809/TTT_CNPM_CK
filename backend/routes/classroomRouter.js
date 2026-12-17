const express = require('express');
const Class = require('../models/Class');
const User = require('../models/User');
const { requireAuthToken, requireTeacherRole } = require('../middleware/authGuard');

const classroomRouter = express.Router();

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

classroomRouter.get('/', requireAuthToken, requireTeacherRole, async (req, res) => {
  try {
    const teacherClassrooms = await Class.find({ teacherId: req.user.id }).sort({ createdAt: -1 });
    return res.json(teacherClassrooms);
  } catch {
    return res.status(500).json({ message: 'Lỗi lấy danh sách lớp' });
  }
});

classroomRouter.get('/:id', requireAuthToken, async (req, res) => {
  try {
    const classroomDoc = await Class.findById(req.params.id)
      .populate('students', 'username email');

    if (!classroomDoc) {
      return res.status(404).json({ message: 'Không tìm thấy lớp học' });
    }
    return res.json(classroomDoc);
  } catch {
    return res.status(500).json({ message: 'Lỗi lấy chi tiết lớp' });
  }
});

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

classroomRouter.post('/join', requireAuthToken, async (req, res) => {
  try {
    const { joinCode } = req.body;
    const currentStudentId = req.user.id;

    const classroomDoc = await Class.findOne({ joinCode });
    if (!classroomDoc) {
      return res.status(404).json({ message: 'Mã lớp không tồn tại' });
    }

    if (classroomDoc.students.includes(currentStudentId)) {
      return res.status(400).json({ message: 'Bạn đã tham gia lớp này rồi' });
    }

    classroomDoc.students.push(currentStudentId);
    await classroomDoc.save();

    return res.json({ message: 'Tham gia lớp thành công', className: classroomDoc.className });
  } catch {
    return res.status(500).json({ message: 'Lỗi tham gia lớp' });
  }
});

module.exports = classroomRouter;
