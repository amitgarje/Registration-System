const express = require('express');
const router = express.Router();
const { verifyQR } = require('../controllers/verifyController');

// POST /api/verify - Verify QR and mark entry
router.post('/', verifyQR);

module.exports = router;
