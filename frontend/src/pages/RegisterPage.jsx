import { useState } from 'react';
import { Plus, Trash2, Download, RefreshCw, CheckCircle, Users, Mail, Phone, User, Upload, ArrowRight, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { registerTeam } from '../api/api';

const EMPTY_MEMBER = { name: '', image: null };

export default function RegisterPage() {
  const [form, setForm] = useState({
    team_name: '',
    email: '',
    phone: '',
  });
  const [members, setMembers] = useState([
    { ...EMPTY_MEMBER },
    { ...EMPTY_MEMBER },
  ]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const validate = () => {
    const e = {};
    if (!form.team_name.trim()) e.team_name = 'Team name is required.';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      e.email = 'Valid email is required.';
    if (!form.phone.trim() || !/^[0-9]{10}$/.test(form.phone.replace(/\s/g, '')))
      e.phone = 'Valid 10-digit phone number required.';
    members.forEach((m, i) => {
      if (!m.name.trim()) e[`member_${i}`] = 'Member name cannot be empty.';
    });
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const addMember = () => {
    if (members.length >= 4) return toast.error('Maximum 4 members allowed.');
    setMembers([...members, { ...EMPTY_MEMBER }]);
  };

  const removeMember = (idx) => {
    if (members.length <= 2) return toast.error('Minimum 2 members required.');
    setMembers(members.filter((_, i) => i !== idx));
  };

  const updateMember = (idx, field, value) => {
    const updated = [...members];
    updated[idx] = { ...updated[idx], [field]: value };
    setMembers(updated);
    if (errors[`member_${idx}`]) {
      setErrors((prev) => { const n = { ...prev }; delete n[`member_${idx}`]; return n; });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      toast.error('Please fix all errors before submitting.');
      return;
    }

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('team_name', form.team_name.trim());
      fd.append('email', form.email.trim().toLowerCase());
      fd.append('phone', form.phone.trim());
      fd.append('members', JSON.stringify(members.map((m) => ({ name: m.name.trim() }))));

      members.forEach((m, i) => {
        if (m.image) fd.append(`member_image_${i}`, m.image);
      });

      const { data } = await registerTeam(fd);
      setResult(data.data);
      toast.success('🎉 Team registered successfully!');
      setForm({ team_name: '', email: '', phone: '' });
      setMembers([{ ...EMPTY_MEMBER }, { ...EMPTY_MEMBER }]);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const downloadMemberQR = (member) => {
    const a = document.createElement('a');
    a.href = member.qr_data_url;
    a.download = `Pass_${member.name.replace(/\s+/g, '_')}_${result.team_name.replace(/\s+/g, '_')}.png`;
    a.click();
    toast.success(`Pass for ${member.name} downloaded!`);
  };

  const resetResult = () => setResult(null);

  if (result) {
    return (
      <div className="form-container animate-fade">
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <div style={{ 
              display: 'inline-flex', alignItems: 'center', gap: '1rem', 
              color: 'var(--accent-green)', background: 'rgba(34, 197, 94, 0.1)', 
              padding: '0.75rem 2rem', borderRadius: '99px', marginBottom: '1.5rem'
          }}>
            <ShieldCheck size={24} />
            <span style={{ fontWeight: 800, fontSize: '1.1rem', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Registration Confirmed</span>
          </div>
          <h1 className="page-title text-glow">Team {result.team_name}</h1>
          <p className="page-subtitle" style={{ maxWidth: '600px', margin: '0 auto' }}>
             We have generated unique entry passes for each team member. Please download your individual QR codes below.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
          {result.members.map((member, idx) => (
            <div key={idx} className="glass-card animate-scale-up" style={{ animationDelay: `${idx * 0.1}s`, padding: '2rem', textAlign: 'center' }}>
              <div className="member-index" style={{ margin: '0 auto 1.5rem' }}>{idx + 1}</div>
              <h3 className="display-text" style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>{member.name}</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '1.5rem' }}>
                {member.isLeader ? '★ TEAM LEADER' : 'TEAM MEMBER'}
              </p>

              <div style={{ background: 'white', padding: '1rem', borderRadius: '1rem', display: 'inline-block', marginBottom: '1.5rem', boxShadow: '0 0 20px rgba(255,255,255,0.05)' }}>
                <img src={member.qr_data_url} alt={`${member.name} QR`} style={{ width: '200px', height: '200px', display: 'block' }} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <button className="btn btn-primary btn-full" onClick={() => downloadMemberQR(member)}>
                  <Download size={18} /> Download My Pass
                </button>
              </div>
            </div>
          ))}
        </div>

        <div style={{ marginTop: '4rem', textAlign: 'center' }}>
           <button className="btn btn-ghost" onClick={resetResult} style={{ padding: '1rem 3rem', borderRadius: '99px' }}>
              <RefreshCw size={18} /> New Team Registration
           </button>
        </div>
      </div>
    );
  }

  return (
    <div className="form-container animate-fade">
      <div className="page-hero">
        <span className="hero-badge">✦ Registration Open</span>
        <h1 className="page-title text-glow">Join the Quantum <br/>Hacks 2026</h1>
        <p className="page-subtitle">
            Secure your spot in the most innovative hackathon. Complete your team profile and get your unique entry pass instantly.
        </p>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit} noValidate>
          <div style={{ marginBottom: '3rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2rem' }}>
              <div style={{ background: 'var(--accent-purple-dim)', padding: '10px', borderRadius: '12px', border: '1px solid var(--accent-purple)' }}>
                <Users size={20} color="var(--accent-purple)" />
              </div>
              <div>
                <h3 className="display-text" style={{ fontSize: '1.2rem' }}>Team Profile</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Identify your team in the competition</p>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label className="form-label">Official Team Name</label>
              <div style={{ position: 'relative' }}>
                 <Users size={16} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                 <input
                    type="text"
                    className="form-input"
                    style={{ paddingLeft: '48px' }}
                    placeholder="e.g. Quantum Pioneers"
                    value={form.team_name}
                    onChange={(e) => { setForm({ ...form, team_name: e.target.value }); if (errors.team_name) setErrors({ ...errors, team_name: '' }); }}
                  />
              </div>
              {errors.team_name && <div className="form-error">{errors.team_name}</div>}
            </div>

            <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <div className="form-group">
                <label className="form-label">Leader Email</label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="email"
                    className="form-input"
                    style={{ paddingLeft: '48px' }}
                    placeholder="leader@gmail.com"
                    value={form.email}
                    onChange={(e) => { setForm({ ...form, email: e.target.value }); if (errors.email) setErrors({ ...errors, email: '' }); }}
                  />
                </div>
                {errors.email && <div className="form-error">{errors.email}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <div style={{ position: 'relative' }}>
                  <Phone size={16} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="tel"
                    className="form-input"
                    style={{ paddingLeft: '48px' }}
                    placeholder="98765 43210"
                    value={form.phone}
                    onChange={(e) => { setForm({ ...form, phone: e.target.value }); if (errors.phone) setErrors({ ...errors, phone: '' }); }}
                  />
                </div>
                {errors.phone && <div className="form-error">{errors.phone}</div>}
              </div>
            </div>
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ background: 'rgba(34, 211, 238, 0.1)', padding: '10px', borderRadius: '12px', border: '1px solid var(--accent-cyan)' }}>
                  <ShieldCheck size={20} color="var(--accent-cyan)" />
                </div>
                <div>
                  <h3 className="display-text" style={{ fontSize: '1.2rem' }}>Team Roster</h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Grant independent entry passes to each member</p>
                </div>
              </div>
              {members.length < 4 && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={addMember} style={{ borderRadius: '99px', padding: '0.6rem 1.25rem' }}>
                  <Plus size={16} /> Add Member
                </button>
              )}
            </div>

            <div style={{ display: 'grid', gap: '1rem' }}>
              {members.map((member, i) => (
                <div key={i} className="animate-fade glass-card" style={{ 
                  borderRadius: 'var(--radius-md)', padding: '1.5rem', position: 'relative',
                  animationDelay: `${i * 0.1}s`
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div className="member-index" style={{ background: i === 0 ? 'var(--accent-purple)' : 'var(--bg-secondary)', color: 'white' }}>{i + 1}</div>
                      <span style={{ fontWeight: 700, letterSpacing: '0.05em', color: i === 0 ? 'var(--accent-purple)' : 'var(--text-primary)' }}>
                        {i === 0 ? 'TEAM LEADER' : `PARTICIPANT ${i + 1}`}
                      </span>
                    </div>
                    {i >= 2 && (
                      <button type="button" className="btn btn-icon btn-ghost btn-sm" onClick={() => removeMember(i)} style={{ borderRadius: '50%' }}>
                        <Trash2 size={16} color="var(--accent-red)" />
                      </button>
                    )}
                  </div>

                  <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem' }}>Full Participant Name</label>
                      <div style={{ position: 'relative' }}>
                         <User size={16} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                         <input
                           type="text"
                           className="form-input"
                           style={{ paddingLeft: '48px' }}
                           placeholder="Enter name"
                           value={member.name}
                           onChange={(e) => updateMember(i, 'name', e.target.value)}
                         />
                      </div>
                      {errors[`member_${i}`] && <div className="form-error">{errors[`member_${i}`]}</div>}
                    </div>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem' }}>Upload ID Photo (Optional)</label>
                      <div style={{ position: 'relative' }}>
                        <input
                          type="file"
                          className="form-input"
                          accept="image/*"
                          style={{ paddingRight: '40px' }}
                          onChange={(e) => updateMember(i, 'image', e.target.files[0] || null)}
                        />
                        <Upload size={16} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-full animate-pulse"
            disabled={loading}
            style={{ marginTop: '2.5rem', padding: '1.25rem', borderRadius: '99px', fontSize: '1rem', letterSpacing: '0.05em' }}
          >
            {loading ? (
              <><div className="loading-spinner" /> <span>Finalizing Registration...</span></>
            ) : (
              <><CheckCircle size={20} /> <span>Complete Registration & Get Passes</span> <ArrowRight size={18} /></>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
