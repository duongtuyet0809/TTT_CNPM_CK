const User = require('../models/User');
const Exam = require('../models/Exam');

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
    const accountList = await User.find().select('-password').sort({ createdAt: -1 });

    const serializedAccounts = accountList.map((account) => ({
      _id: account._id,
      name: account.username,
      email: account.email,
      role: account.role,
      createdAt: account.createdAt
    }));

    return res.status(200).json(serializedAccounts);
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi khi lấy danh sách user', error: err.message });
  }
};

exports.modifyAccount = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, role } = req.body;

    if (email) {
      const duplicateAccount = await User.findOne({ email, _id: { $ne: id } });
      if (duplicateAccount) {
        return res.status(400).json({ message: 'Email này đã được sử dụng bởi tài khoản khác' });
      }
    }

    const patchFields = {
      username: name,
      email,
      role
    };

    const updatedAccount = await User.findByIdAndUpdate(
      id,
      patchFields,
      { new: true, runValidators: true }
    ).select('-password');

    if (!updatedAccount) {
      return res.status(404).json({ message: 'Không tìm thấy người dùng' });
    }

    return res.status(200).json({ message: 'Cập nhật tài khoản thành công', user: updatedAccount });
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

    return res.status(200).json({ message: 'Xóa người dùng thành công' });
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi khi xóa user', error: err.message });
  }
};
