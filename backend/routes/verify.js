const express = require('express');
const router = express.Router();
const { verifyQR, manualVerify } = require('../controllers/verifyController');

// POST /api/verify - Verify QR and mark entry
router.post('/', verifyQR);
router.post('/manual', manualVerify);

module.exports = router;
