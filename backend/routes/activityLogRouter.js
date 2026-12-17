const express = require('express');
const AuditLog = require('../models/AuditLog');
const { recordActivity, fetchActivityList } = require('../controllers/activityLogController');

const activityLogRouter = express.Router();

activityLogRouter.post('/', recordActivity);
activityLogRouter.get('/', fetchActivityList);

activityLogRouter.get('/count', async (req, res) => {
  try {
    const totalCount = await AuditLog.countDocuments();
    return res.json({ count: totalCount });
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi lấy số lượng log', error: err.message });
  }
});

module.exports = activityLogRouter;
