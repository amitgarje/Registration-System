const { pool } = require('../config/db');

// Verify Individual Member QR code and mark check-in
const verifyQR = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const { qr_data } = req.body;

    if (!qr_data) {
      return res.status(400).json({ success: false, status: 'invalid', message: 'No QR data provided.' });
    }

    // Parse QR payload
    let parsed;
    try {
      parsed = typeof qr_data === 'string' ? JSON.parse(qr_data) : qr_data;
    } catch (e) {
      return res.status(400).json({ success: false, status: 'invalid', message: 'Invalid QR code format.' });
    }

    const { member_id, team_id, member_name: qr_member_name } = parsed;

    if (!member_id || !team_id) {
       // Support legacy format if needed, but here we enforce individual
       return res.status(400).json({ success: false, status: 'invalid', message: 'Malformed QR data structure.' });
    }

    // Lookup member and their team
    const [members] = await conn.execute(
      `SELECT m.*, t.team_name, t.email 
       FROM members m 
       JOIN teams t ON m.team_id = t.team_id 
       WHERE m.member_id = ? AND m.team_id = ?`,
      [member_id, team_id]
    );

    if (members.length === 0) {
      // Log invalid scan
      await conn.execute(
        `INSERT INTO scan_logs (member_id, member_name, status) VALUES (?, ?, ?)`,
        [member_id || 'unknown', qr_member_name || 'Unknown', 'invalid']
      ).catch(() => {});

      await conn.commit();
      return res.status(404).json({
        success: false,
        status: 'invalid',
        message: '❌ Invalid Participant QR Code. This entry pass is not recognized.'
      });
    }

    const member = members[0];

    // Check if already checked in
    if (member.is_checked_in) {
      await conn.execute(
        `INSERT INTO scan_logs (member_id, member_name, team_id, team_name, status) VALUES (?, ?, ?, ?, ?)`,
        [member.member_id, member.member_name, member.team_id, member.team_name, 'already_checked_in']
      );

      await conn.commit();
      return res.status(200).json({
        success: false,
        status: 'already_checked_in',
        message: `⚠️ "${member.member_name}" from Team "${member.team_name}" has already checked in.`,
        data: {
          member_name: member.member_name,
          team_name: member.team_name,
          email: member.email
        }
      });
    }

    // Mark member as checked in
    await conn.execute(
      'UPDATE members SET is_checked_in = TRUE WHERE member_id = ?',
      [member.member_id]
    );

    // Get all team members for display
    const [teamMembers] = await conn.execute(
      'SELECT member_name, is_leader, profile_image, is_checked_in FROM members WHERE team_id = ?',
      [member.team_id]
    );

    // Log successful scan
    await conn.execute(
      `INSERT INTO scan_logs (member_id, member_name, team_id, team_name, status) VALUES (?, ?, ?, ?, ?)`,
      [member.member_id, member.member_name, member.team_id, member.team_name, 'success']
    );

    await conn.commit();

    return res.status(200).json({
      success: true,
      status: 'success',
      message: `✅ Entry Allowed! Welcome, "${member.member_name}"!`,
      data: {
        member_name: member.member_name,
        team_name: member.team_name,
        is_leader: member.is_leader,
        email: member.email,
        all_members: teamMembers,
        checked_in_at: new Date().toISOString()
      }
    });

  } catch (err) {
    if (conn) await conn.rollback();
    console.error('Verify QR error:', err);
    return res.status(500).json({ success: false, status: 'error', message: 'Server error during verification.' });
  } finally {
    if (conn) conn.release();
  }
};

// Manual entry fallback
const manualVerify = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { fallback_query } = req.body;
    
    if (!fallback_query) {
      return res.status(400).json({ success: false, status: 'invalid', message: 'Search query required.' });
    }

    // Try to find the member by member_name or team_name
    const [members] = await conn.execute(
      `SELECT m.*, t.team_name, t.email 
       FROM members m 
       JOIN teams t ON m.team_id = t.team_id 
       WHERE m.member_name LIKE ? OR t.team_name LIKE ? LIMIT 1`,
      [`%${fallback_query}%`, `%${fallback_query}%`]
    );

    if (members.length === 0) {
      await conn.commit();
      return res.status(404).json({ success: false, status: 'invalid', message: '❌ Participant not found.' });
    }

    const member = members[0];

    if (member.is_checked_in) {
      await conn.execute(
        `INSERT INTO scan_logs (member_id, member_name, team_id, team_name, status) VALUES (?, ?, ?, ?, ?)`,
        [member.member_id, member.member_name, member.team_id, member.team_name, 'already_checked_in']
      );
      await conn.commit();
      return res.status(200).json({
        success: false,
        status: 'already_checked_in',
        message: `⚠️ "${member.member_name}" from Team "${member.team_name}" has already checked in.`,
        data: {
          member_name: member.member_name,
          team_name: member.team_name,
          email: member.email
        }
      });
    }

    await conn.execute('UPDATE members SET is_checked_in = TRUE WHERE member_id = ?', [member.member_id]);

    const [teamMembers] = await conn.execute(
      'SELECT member_name, is_leader, profile_image, is_checked_in FROM members WHERE team_id = ?',
      [member.team_id]
    );

    await conn.execute(
      `INSERT INTO scan_logs (member_id, member_name, team_id, team_name, status) VALUES (?, ?, ?, ?, ?)`,
      [member.member_id, member.member_name, member.team_id, member.team_name, 'success']
    );

    await conn.commit();
    return res.status(200).json({
      success: true,
      status: 'success',
      message: `✅ Manual Entry Allowed! Welcome, "${member.member_name}"!`,
      data: {
        member_name: member.member_name,
        team_name: member.team_name,
        is_leader: member.is_leader,
        email: member.email,
        all_members: teamMembers,
        checked_in_at: new Date().toISOString()
      }
    });

  } catch (err) {
    if (conn) await conn.rollback();
    console.error('Manual Verify error:', err);
    return res.status(500).json({ success: false, status: 'error', message: 'Server error during manual verification.' });
  } finally {
    if (conn) conn.release();
  }
};

module.exports = { verifyQR, manualVerify };
