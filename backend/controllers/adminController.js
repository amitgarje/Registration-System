const { pool } = require('../config/db');

// Get admin statistics (Individual Participant level)
const getStats = async (req, res) => {
  try {
    const [[{ total_teams }]] = await pool.execute('SELECT COUNT(*) AS total_teams FROM teams');
    const [[{ total_participants }]] = await pool.execute('SELECT COUNT(*) AS total_participants FROM members');
    const [[{ checked_in }]] = await pool.execute('SELECT COUNT(*) AS checked_in FROM members WHERE is_checked_in = TRUE');
    const [[{ pending }]] = await pool.execute('SELECT COUNT(*) AS pending FROM members WHERE is_checked_in = FALSE');

    return res.json({
      success: true,
      data: {
        total_teams,
        total_participants,
        checked_in,
        pending
      }
    });
  } catch (err) {
    console.error('Stats error:', err);
    return res.status(500).json({ success: false, message: 'Error fetching stats.' });
  }
};

// Get individual member scan logs
const getScanLogs = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const offset = parseInt(req.query.offset) || 0;

    const [logs] = await pool.query(
      `SELECT sl.id, sl.member_id, sl.member_name, sl.team_id, sl.team_name, sl.scanned_at, sl.status
       FROM scan_logs sl
       ORDER BY sl.scanned_at DESC
       LIMIT ? OFFSET ?`,
      [limit, offset]
    );

    const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM scan_logs');

    return res.json({ success: true, data: logs, total, limit, offset });
  } catch (err) {
    console.error('Scan logs error:', err);
    return res.status(500).json({ success: false, message: 'Error fetching scan logs.' });
  }
};

// Reset all individual check-ins for a team
const resetCheckIn = async (req, res) => {
  try {
    const { team_id } = req.params;
    
    // Reset individual members of this team
    const [result] = await pool.execute(
      'UPDATE members SET is_checked_in = FALSE WHERE team_id = ?',
      [team_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Team or members not found.' });
    }

    return res.json({ success: true, message: 'Team check-in history reset successfully.' });
  } catch (err) {
    console.error('Reset error:', err);
    return res.status(500).json({ success: false, message: 'Error resetting team check-ins.' });
  }
};

// Delete a team and its members (using cascading delete from schema)
const deleteTeam = async (req, res) => {
  try {
    const { team_id } = req.params;
    const [result] = await pool.execute('DELETE FROM teams WHERE team_id = ?', [team_id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Team not found.' });
    }

    return res.json({ success: true, message: 'Team and all individual member records deleted.' });
  } catch (err) {
    console.error('Delete error:', err);
    return res.status(500).json({ success: false, message: 'Error deleting team.' });
  }
};

// Export checked-in attendees to CSV
const exportCSV = async (req, res) => {
  try {
    const [members] = await pool.query(`
      SELECT m.member_id, m.member_name, m.is_leader, m.is_checked_in, t.team_name, t.email, t.phone
      FROM members m
      JOIN teams t ON m.team_id = t.team_id
      ORDER BY m.is_checked_in DESC, t.team_name ASC
    `);

    let csv = 'ID,Name,Team Name,Email,Phone,Leader,Checked In\\n';
    members.forEach(m => {
      // Escape quotes
      const name = m.member_name.replace(/"/g, '""');
      const team = m.team_name.replace(/"/g, '""');
      csv += `"${m.member_id}","${name}","${team}","${m.email}","${m.phone}","${m.is_leader ? 'Yes' : 'No'}","${m.is_checked_in ? 'Yes' : 'No'}"\\n`;
    });

    res.header('Content-Type', 'text/csv');
    res.attachment('hackathon_participants.csv');
    return res.send(csv);
  } catch (err) {
    console.error('CSV Export error:', err);
    return res.status(500).json({ success: false, message: 'Error exporting CSV.' });
  }
};

module.exports = { getStats, getScanLogs, resetCheckIn, deleteTeam, exportCSV };
