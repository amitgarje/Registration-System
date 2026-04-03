const express = require('express');
const router = express.Router();
const upload = require('../config/multer');
const { registerTeam, getAllTeams, getTeamById } = require('../controllers/registrationController');

// Accept multiple image fields (up to 4 members)
const memberImageFields = [
  { name: 'member_image_0', maxCount: 1 },
  { name: 'member_image_1', maxCount: 1 },
  { name: 'member_image_2', maxCount: 1 },
  { name: 'member_image_3', maxCount: 1 }
];

// POST /api/register - Register new team
router.post('/', upload.fields(memberImageFields), registerTeam);

// GET /api/register - Get all teams (with optional search)
router.get('/', getAllTeams);

// GET /api/register/:team_id - Get specific team
router.get('/:team_id', getTeamById);

module.exports = router;
