const AuditLog = require('../models/AuditLog');

exports.recordActivity = async (req, res) => {
  try {
    const { user, action, detail } = req.body;
    const entry = new AuditLog({
      user,
      action,
      detail,
      time: new Date()
    });
    await entry.save();
    return res.status(201).json({ message: 'Log created' });
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi ghi log', error: err.message });
  }
};

exports.fetchActivityList = async (req, res) => {
  try {
    const { search = '', action = '' } = req.query;
    const filterCriteria = {};
    if (search) filterCriteria.user = { $regex: search, $options: 'i' };
    if (action) filterCriteria.action = action;

    const entries = await AuditLog.find(filterCriteria).sort({ time: -1 }).limit(200);
    return res.json(entries);
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi lấy log', error: err.message });
  }
};
