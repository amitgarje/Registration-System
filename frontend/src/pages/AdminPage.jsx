import { useState, useEffect, useCallback } from 'react';
import { getStats, getScanLogs, getAllTeams, resetCheckIn, deleteTeam, exportCSVUrl } from '../api/api';
import {
  LayoutDashboard, RefreshCw, Search, Users, CheckCircle,
  Clock, Trash2, RotateCcw, Activity, UserCheck, XCircle, Check, Download
} from 'lucide-react';
import toast from 'react-hot-toast';

const TABS = { TEAMS: 'teams', LOGS: 'logs' };

export default function AdminPage() {
  const [stats, setStats] = useState(null);
  const [teams, setTeams] = useState([]);
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState(TABS.TEAMS);
  const [loading, setLoading] = useState({ stats: true, teams: true, logs: true });
  const [actionLoading, setActionLoading] = useState({});

  const fetchStats = useCallback(async () => {
    try {
      const { data } = await getStats();
      setStats(data.data);
    } catch { toast.error('Failed to load stats.'); }
    finally { setLoading((p) => ({ ...p, stats: false })); }
  }, []);

  const fetchTeams = useCallback(async (q = '') => {
    setLoading((p) => ({ ...p, teams: true }));
    try {
      const { data } = await getAllTeams(q);
      setTeams(data.data || []);
    } catch { toast.error('Failed to load teams.'); }
    finally { setLoading((p) => ({ ...p, teams: false })); }
  }, []);

  const fetchLogs = useCallback(async () => {
    setLoading((p) => ({ ...p, logs: true }));
    try {
      const { data } = await getScanLogs(100);
      setLogs(data.data || []);
    } catch { toast.error('Failed to load logs.'); }
    finally { setLoading((p) => ({ ...p, logs: false })); }
  }, []);

  useEffect(() => {
    fetchStats();
    fetchTeams();
    fetchLogs();
    const interval = setInterval(() => { fetchStats(); fetchLogs(); }, 15000);
    return () => clearInterval(interval);
  }, [fetchStats, fetchTeams, fetchLogs]);

  useEffect(() => {
    const t = setTimeout(() => fetchTeams(search), 350);
    return () => clearTimeout(t);
  }, [search, fetchTeams]);

  const handleReset = async (team_id, team_name) => {
    if (!window.confirm(`Reset ALL check-ins for the entire team "${team_name}"?`)) return;
    setActionLoading((p) => ({ ...p, [`reset_${team_id}`]: true }));
    try {
      await resetCheckIn(team_id);
      toast.success(`Team "${team_name}" check-ins reset.`);
      fetchTeams(search);
      fetchStats();
    } catch { toast.error('Failed to reset check-in.'); }
    finally { setActionLoading((p) => ({ ...p, [`reset_${team_id}`]: false })); }
  };

  const handleDelete = async (team_id, team_name) => {
    if (!window.confirm(`Permanently delete team "${team_name}" and all its members?`)) return;
    setActionLoading((p) => ({ ...p, [`del_${team_id}`]: true }));
    try {
      await deleteTeam(team_id);
      toast.success(`Team "${team_name}" deleted.`);
      fetchTeams(search);
      fetchStats();
    } catch { toast.error('Failed to delete team.'); }
    finally { setActionLoading((p) => ({ ...p, [`del_${team_id}`]: false })); }
  };

  const refresh = () => { fetchStats(); fetchTeams(search); fetchLogs(); toast.success('Refreshed!'); };
  const fmtDate = (d) => d ? new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—';

  return (
    <div className="admin-page animate-fade">
      <div className="page-hero" style={{ textAlign: 'left', marginBottom: '3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1.5rem' }}>
        <div>
          <span className="hero-badge">✦ Admin Dashboard</span>
          <h1 className="page-title text-glow">Event Control</h1>
          <p className="page-subtitle" style={{ margin: '0' }}>
            Monitor individual participant check-ins and team roster arrivals.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <a href={exportCSVUrl()} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm" style={{ borderRadius: '99px', textDecoration: 'none' }}>
            <Download size={14} /> Export CSV
          </a>
          <button className="btn btn-ghost btn-sm" onClick={refresh} style={{ borderRadius: '99px' }}>
            <RefreshCw size={14} /> Sync Data
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card purple glass-card">
          <div className="stat-icon">🏆</div>
          <div className="stat-label">Total Teams</div>
          <div className="stat-value">{loading.stats ? '—' : (stats?.total_teams ?? 0)}</div>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Registered squads</p>
        </div>
        <div className="stat-card green glass-card">
          <div className="stat-icon"><UserCheck size={24} /></div>
          <div className="stat-label">Participants Admitted</div>
          <div className="stat-value">{loading.stats ? '—' : (stats?.checked_in ?? 0)}</div>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Individual entries verified</p>
        </div>
        <div className="stat-card cyan glass-card">
          <div className="stat-icon"><Clock size={24} /></div>
          <div className="stat-label">Waiting Arrival</div>
          <div className="stat-value">{loading.stats ? '—' : (stats?.pending ?? 0)}</div>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total pending participants</p>
        </div>
      </div>

      <div className="tabs">
        <button className={`tab-btn ${tab === TABS.TEAMS ? 'active' : ''}`} onClick={() => setTab(TABS.TEAMS)}>
          <Users size={16} /> Team Rosters ({teams.length})
        </button>
        <button className={`tab-btn ${tab === TABS.LOGS ? 'active' : ''}`} onClick={() => setTab(TABS.LOGS)}>
          <Activity size={16} /> Individual Scan Logs ({logs.length})
        </button>
      </div>

      <div className="card glass-card" style={{ padding: '0', overflow: 'hidden' }}>
        <div style={{ padding: '1.25rem', borderBottom: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)' }}>
          <div className="search-bar" style={{ margin: 0 }}>
            <Search size={18} />
            <input
              type="text"
              placeholder="Search by team, email, or participant name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && <button onClick={() => setSearch('')} className="btn-ghost" style={{ border: 'none', background: 'transparent', padding: '0 8px' }}>✕</button>}
          </div>
        </div>

        <div className="table-wrapper">
          {tab === TABS.TEAMS ? (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Team Identity</th>
                  <th>Contact info</th>
                  <th>Participants Status</th>
                  <th>Arrival Progress</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading.teams ? (
                  <tr><td colSpan="5" style={{ textAlign: 'center', padding: '3rem' }}><div className="loading-spinner" style={{ margin: '0 auto mb-2' }} /> Loading...</td></tr>
                ) : teams.length === 0 ? (
                  <tr><td colSpan="5" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>No teams matching criteria.</td></tr>
                ) : (
                  teams.map((team, idx) => (
                    <tr key={team.team_id} style={{ animationDelay: `${idx * 0.05}s` }} className="animate-fade">
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
                           <span className="hero-badge" style={{ padding: '2px 6px', fontSize: '0.65rem' }}>TEAM {team.team_number}</span>
                           {team.problem_statement > 0 && team.problem_statement <= 4 ? (
                              <span className="hero-badge" style={{ padding: '2px 6px', fontSize: '0.65rem', background: 'rgba(56, 189, 248, 0.1)', color: '#38bdf8', borderColor: '#38bdf8' }}>
                                 PS-{team.problem_statement}
                              </span>
                           ) : (
                              <span className="hero-badge" style={{ padding: '2px 6px', fontSize: '0.65rem', background: 'rgba(255, 255, 255, 0.1)', color: '#fff', borderColor: '#fff' }}>
                                 PS-X
                              </span>
                           )}
                        </div>
                        <div style={{ fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '0.02em', fontSize: '1.05rem' }}>{team.team_name}</div>
                        <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>Seating: Row {team.problem_statement || 'X'}, Bench {team.team_number % 10 === 0 ? 10 : team.team_number % 10}</div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>{team.email}</span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{team.phone}</span>
                        </div>
                      </td>
                      <td>
                         <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', maxWidth: '250px' }}>
                            {team.member_names?.split(', ').map((name, i) => {
                               // This is a bit hacky since we only have names string, ideally backend returns objects
                               // But assuming for now it's just for display
                               return (
                                  <span key={i} className="badge badge-gray" style={{ fontSize: '0.65rem', padding: '2px 8px' }}>
                                    {name}
                                  </span>
                               );
                            })}
                         </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                           <div style={{ width: '60px', height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden' }}>
                              <div style={{ 
                                width: `${(team.check_in_count / team.member_count) * 100}%`, 
                                height: '100%', background: team.check_in_count === team.member_count ? 'var(--accent-green)' : 'var(--accent-purple)',
                                transition: 'width 1s ease-in-out'
                              }} />
                           </div>
                           <span style={{ fontSize: '0.8rem', fontWeight: 800, color: team.check_in_count === team.member_count ? 'var(--accent-green)' : 'var(--text-primary)' }}>
                              {team.check_in_count} / {team.member_count}
                           </span>
                        </div>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                           <button 
                              className="btn btn-icon btn-ghost btn-sm" 
                              onClick={() => handleReset(team.team_id, team.team_name)} 
                              title="Reset Team Check-ins"
                              disabled={actionLoading[`reset_${team.team_id}`]}
                            >
                                {actionLoading[`reset_${team.team_id}`] ? (
                                    <div className="loading-spinner" style={{ width: 14, height: 14 }} />
                                ) : (
                                    <RotateCcw size={14} color="var(--accent-yellow)" />
                                )}
                            </button>
                           <button 
                              className="btn btn-icon btn-ghost btn-sm" 
                              onClick={() => handleDelete(team.team_id, team.team_name)} 
                              title="Delete Team"
                              disabled={actionLoading[`del_${team.team_id}`]}
                            >
                                {actionLoading[`del_${team.team_id}`] ? (
                                    <div className="loading-spinner" style={{ width: 14, height: 14 }} />
                                ) : (
                                    <Trash2 size={14} color="var(--accent-red)" />
                                )}
                            </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Participant</th>
                  <th>Team</th>
                  <th>Status</th>
                  <th>Action Taken</th>
                </tr>
              </thead>
              <tbody>
                {logs.length === 0 ? (
                  <tr><td colSpan="5" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>No individual scans detected.</td></tr>
                ) : (
                  logs.map((log, idx) => (
                    <tr key={log.id} style={{ animationDelay: `${idx * 0.05}s` }} className="animate-fade">
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                        {fmtDate(log.scanned_at)}
                      </td>
                      <td>
                         <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{log.member_name || 'Invalid Pass'}</div>
                         <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>ID: {log.member_id?.slice(0, 8) || 'N/A'}</div>
                      </td>
                      <td>
                        <div style={{ fontSize: '0.85rem' }}>{log.team_name || '—'}</div>
                      </td>
                      <td>
                        <span className={`badge ${log.status === 'success' ? 'badge-green' : (log.status === 'already_checked_in' ? 'badge-yellow' : 'badge-red')}`}>
                          {log.status === 'success' ? <Check size={10} strokeWidth={3} /> : (log.status === 'already_checked_in' ? <RotateCcw size={10} /> : <XCircle size={10} />)}
                          <span style={{ marginLeft: '4px' }}>
                             {log.status === 'success' ? 'Admitted' : (log.status === 'already_checked_in' ? 'Duplicate' : 'Denied')}
                          </span>
                        </span>
                      </td>
                      <td>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {log.status === 'success' ? 'Entry pass verified' : (log.status === 'already_checked_in' ? 'Member already inside' : 'Invalid QR structure')}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
