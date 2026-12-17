const jwt = require('jsonwebtoken');

const requireAuthToken = (req, res, next) => {
  const bearerHeader = req.headers.authorization;
  if (!bearerHeader) {
    return res.status(401).json({ message: 'Bạn cần đăng nhập để thực hiện chức năng này' });
  }

  const jwtToken = bearerHeader.split(' ')[1];
  try {
    const tokenPayload = jwt.verify(jwtToken, process.env.JWT_SECRET || 'secretkey');
    req.user = tokenPayload;
    return next();
  } catch {
    return res.status(401).json({ message: 'Token không hợp lệ hoặc đã hết hạn' });
  }
};

const requireTeacherRole = (req, res, next) => {
  const currentRole = req.user?.role;
  if (currentRole === 'Giáo viên' || currentRole === 'teacher' || currentRole === 'Teacher') {
    return next();
  }
  return res.status(403).json({ message: 'Từ chối truy cập! Chức năng này chỉ dành cho Giáo viên.' });
};

module.exports = { requireAuthToken, requireTeacherRole };
