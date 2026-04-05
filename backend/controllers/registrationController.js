const { pool } = require('../config/db');
const { v4: uuidv4 } = require('uuid');
const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');

// Ensure QR directory exists
const qrDir = path.join(__dirname, '..', 'uploads', 'qrcodes');
if (!fs.existsSync(qrDir)) {
  fs.mkdirSync(qrDir, { recursive: true });
}

// Register a new team with individual member QR codes
const registerTeam = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const { team_name, email, phone, members } = req.body;

    // --- Validation ---
    if (!team_name || !email || !phone || !members) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    const parsedMembers = typeof members === 'string' ? JSON.parse(members) : members;

    if (!Array.isArray(parsedMembers) || parsedMembers.length < 2 || parsedMembers.length > 4) {
      return res.status(400).json({ success: false, message: 'Team must have 2 to 4 members.' });
    }

    // Check for duplicate email
    const [existing] = await conn.execute('SELECT id FROM teams WHERE email = ?', [email]);
    if (existing.length > 0) {
      await conn.rollback();
      return res.status(409).json({ success: false, message: 'A team with this email is already registered.' });
    }

    const team_id = uuidv4();

    // --- Save team to DB ---
    await conn.execute(
      `INSERT INTO teams (team_id, team_name, email, phone)
       VALUES (?, ?, ?, ?)`,
      [team_id, team_name.trim(), email.trim().toLowerCase(), phone.trim()]
    );

    const generatedMembers = [];

    // --- Save members to DB & Generate Individual QRs ---
    for (let i = 0; i < parsedMembers.length; i++) {
      const member = parsedMembers[i];
      const member_name = typeof member === 'object' ? member.name : member;
      const isLeader = i === 0;
      const member_id = uuidv4();

      // Check for profile image
      let profileImagePath = null;
      if (req.files && req.files[`member_image_${i}`]) {
        const file = req.files[`member_image_${i}`][0];
        profileImagePath = `/uploads/${file.filename}`;
      }

      // Generate Individual QR Code
      const qrPayload = JSON.stringify({ member_id, team_id, member_name });
      const qrFilename = `qr-member-${member_id}.png`;
      const qrFilePath = path.join(qrDir, qrFilename);
      const qrPublicPath = `/uploads/qrcodes/${qrFilename}`;

      await QRCode.toFile(qrFilePath, qrPayload, {
        color: { dark: '#0a0a0a', light: '#ffffff' },
        width: 600,
        margin: 2,
        errorCorrectionLevel: 'H'
      });

      // Get base64 for immediate feedback
      const qrDataUrl = await QRCode.toDataURL(qrPayload, {
        color: { dark: '#0a0a0a', light: '#ffffff' },
        width: 600,
        margin: 2
      });

      await conn.execute(
        `INSERT INTO members (member_id, team_id, member_name, profile_image, is_leader, qr_code, is_checked_in)
         VALUES (?, ?, ?, ?, ?, ?, FALSE)`,
        [member_id, team_id, member_name.trim(), profileImagePath, isLeader, qrPublicPath]
      );

      generatedMembers.push({
        member_id,
        name: member_name.trim(),
        isLeader,
        qr_code_url: qrPublicPath,
        qr_data_url: qrDataUrl
      });
    }

    await conn.commit();

    return res.status(201).json({
      success: true,
      message: 'Team registered successfully with individual QR codes!',
      data: {
        team_id,
        team_name: team_name.trim(),
        members: generatedMembers
      }
    });

  } catch (err) {
    await conn.rollback();
    console.error('Registration error:', err);
    return res.status(500).json({ success: false, message: 'Server error during registration.', error: err.message });
  } finally {
    conn.release();
  }
};

// Get all teams
const getAllTeams = async (req, res) => {
  try {
    const { search } = req.query;
    let query = `
      SELECT t.*, t.id AS team_number, CEIL(t.id / 10) AS problem_statement,
             GROUP_CONCAT(m.member_name ORDER BY m.id SEPARATOR ', ') AS member_names,
             COUNT(m.id) AS member_count,
             SUM(CASE WHEN m.is_checked_in = 1 THEN 1 ELSE 0 END) AS check_in_count
      FROM teams t
      LEFT JOIN members m ON t.team_id = m.team_id
    `;
    const params = [];

    if (search) {
      query += ' WHERE t.team_name LIKE ? OR t.email LIKE ?';
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' GROUP BY t.id ORDER BY t.id ASC';

    const [teams] = await pool.execute(query, params);
    return res.json({ success: true, data: teams });
  } catch (err) {
    console.error('Get teams error:', err);
    return res.status(500).json({ success: false, message: 'Error fetching teams.' });
  }
};

// Get team by ID
const getTeamById = async (req, res) => {
  try {
    const { team_id } = req.params;
    const [teams] = await pool.execute('SELECT * FROM teams WHERE team_id = ?', [team_id]);
    if (teams.length === 0) {
      return res.status(404).json({ success: false, message: 'Team not found.' });
    }
    const [members] = await pool.execute('SELECT * FROM members WHERE team_id = ?', [team_id]);
    return res.json({ success: true, data: { ...teams[0], members } });
  } catch (err) {
    console.error('Get team error:', err);
    return res.status(500).json({ success: false, message: 'Error fetching team.' });
  }
};

module.exports = { registerTeam, getAllTeams, getTeamById };
