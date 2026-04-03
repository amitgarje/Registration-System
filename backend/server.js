const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const { testConnection } = require('./config/db');

// Import routes
const registrationRoutes = require('./routes/registration');
const verifyRoutes = require('./routes/verify');
const adminRoutes = require('./routes/admin');
const authRoutes = require('./routes/auth');

const app = express();
const PORT = process.env.PORT || 5000;

// Ensure upload directories exist
const uploadsDir = path.join(__dirname, 'uploads');
const qrcodesDir = path.join(__dirname, 'uploads', 'qrcodes');
[uploadsDir, qrcodesDir].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(cors({
  origin: true, 
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/register', registrationRoutes);
app.use('/api/verify', verifyRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/auth', authRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: '🚀 Quantum Hacks 2026 API is running!',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} not found.` });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ success: false, message: 'File too large. Max 5MB allowed.' });
  }
  res.status(500).json({ success: false, message: err.message || 'Internal server error.' });
});

// ── Start Server ─────────────────────────────────────────────────────────────
(async () => {
  await testConnection();
  app.listen(PORT, () => {
    console.log(`\n🌐 Server running at http://localhost:${PORT}`);
    console.log(`📋 API Endpoints:`);
    console.log(`   POST   /api/register        → Register a team`);
    console.log(`   GET    /api/register         → List all teams`);
    console.log(`   POST   /api/verify           → Verify QR code`);
    console.log(`   GET    /api/admin/stats      → Dashboard stats`);
    console.log(`   GET    /api/admin/logs       → Scan logs`);
    console.log(`   POST   /api/auth/login       → Admin login\n`);
  });
})();
