const User = require('../models/User');
const Profile = require('../models/Profile');
const Exam = require('../models/Exam');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STUDENT_CODE_PATTERN = /^[a-zA-Z0-9]+$/;

exports.fetchSystemOverview = async (req, res) => {
  try {
    const [totalUsers, totalTeachers, totalStudents, totalExams] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ role: 'teacher' }),
      User.countDocuments({ role: 'student' }),
      Exam.countDocuments({})
    ]);

    return res.status(200).json({
      totalUsers,
      totalTeachers,
      totalStudents,
      totalExams
    });
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi lấy thống kê admin', error: err.message });
  }
};

exports.fetchAllAccounts = async (req, res) => {
  try {
    const [accountList, profileList] = await Promise.all([
      User.find().select('-password').sort({ createdAt: -1 }),
      Profile.find().select('user studentId phoneNumber')
    ]);

    const profileByUserId = new Map(
      profileList.map((profile) => [String(profile.user), profile])
    );

    const serializedAccounts = accountList.map((account) => {
      const displayName = account.hoTen || account.username;
      const linkedProfile = profileByUserId.get(String(account._id));
      return {
        _id: account._id,
        hoTen: displayName,
        name: displayName,
        studentCode: account.studentCode || linkedProfile?.studentId || '',
        email: account.email,
        role: account.role,
        profile: {
          phoneNumber: linkedProfile?.phoneNumber || ''
        },
        createdAt: account.createdAt
      };
    });

    return res.status(200).json(serializedAccounts);
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi khi lấy danh sách user', error: err.message });
  }
};

exports.modifyAccount = async (req, res) => {
  try {
    const { id } = req.params;
    const { hoTen, name, email, role, password, studentCode, profile } = req.body;

    const nextHoTen = (hoTen !== undefined ? hoTen : name !== undefined ? name : '').trim();
    if (!nextHoTen) {
      return res.status(400).json({ message: 'Họ và tên không được để trống' });
    }

    const trimmedEmail = (email || '').trim();
    if (!trimmedEmail || !EMAIL_PATTERN.test(trimmedEmail)) {
      return res.status(400).json({ message: 'Email không đúng định dạng' });
    }

    const trimmedStudentCode = (studentCode !== undefined ? studentCode : '').trim();
    if (trimmedStudentCode && !STUDENT_CODE_PATTERN.test(trimmedStudentCode)) {
      return res.status(400).json({ message: 'Mã sinh viên không được chứa ký tự đặc biệt' });
    }

    const duplicateAccount = await User.findOne({ email: trimmedEmail, _id: { $ne: id } });
    if (duplicateAccount) {
      return res.status(400).json({ message: 'Email này đã được sử dụng bởi tài khoản khác' });
    }

    const accountDoc = await User.findById(id);
    if (!accountDoc) {
      return res.status(404).json({ message: 'Không tìm thấy người dùng' });
    }

    accountDoc.hoTen = nextHoTen;
    accountDoc.username = nextHoTen;
    accountDoc.email = trimmedEmail;
    if (role) accountDoc.role = role;
    if (studentCode !== undefined) {
      accountDoc.studentCode = trimmedStudentCode;
    }
    if (password && password.trim() !== '') {
      accountDoc.password = password;
    }

    await accountDoc.save();

    const profileUpdates = { fullName: nextHoTen };
    if (studentCode !== undefined) profileUpdates.studentId = trimmedStudentCode;
    if (profile?.phoneNumber !== undefined) profileUpdates.phoneNumber = profile.phoneNumber;
    await Profile.findOneAndUpdate({ user: id }, { $set: profileUpdates }, { upsert: true });

    const updatedResponse = accountDoc.toObject();
    delete updatedResponse.password;

    return res.status(200).json({ message: 'Cập nhật tài khoản thành công', user: updatedResponse });
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi khi cập nhật user', error: err.message });
  }
};

exports.removeAccount = async (req, res) => {
  try {
    const { id } = req.params;

    const removedAccount = await User.findByIdAndDelete(id);
    if (!removedAccount) {
      return res.status(404).json({ message: 'Không tìm thấy người dùng để xóa' });
    }

    await Profile.deleteOne({ user: id });
    return res.status(200).json({ message: 'Xóa người dùng thành công' });
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi khi xóa user', error: err.message });
  }
};
