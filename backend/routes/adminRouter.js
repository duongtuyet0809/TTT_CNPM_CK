const express = require('express');
const adminPanelController = require('../controllers/adminPanelController');

const adminRouter = express.Router();

adminRouter.get('/stats', adminPanelController.fetchSystemOverview);
adminRouter.get('/users', adminPanelController.fetchAllAccounts);
adminRouter.put('/users/:id', adminPanelController.modifyAccount);
adminRouter.delete('/users/:id', adminPanelController.removeAccount);

module.exports = adminRouter;
