const express = require('express');
const router = express.Router();
const { getStats, getScanLogs, resetCheckIn, deleteTeam } = require('../controllers/adminController');

// GET /api/admin/stats - Dashboard statistics
router.get('/stats', getStats);

// GET /api/admin/logs - Scan logs
router.get('/logs', getScanLogs);

// PATCH /api/admin/reset/:team_id - Reset check-in
router.patch('/reset/:team_id', resetCheckIn);

// DELETE /api/admin/team/:team_id - Delete team
router.delete('/team/:team_id', deleteTeam);

module.exports = router;
