import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { loginAdmin } from '../api/api';
import toast from 'react-hot-toast';
import { ShieldCheck, Lock, User, ArrowRight, Loader2, Sparkles } from 'lucide-react';
import '../App.css';

const LoginPage = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [focused, setFocused] = useState('');
    const navigate = useNavigate();
    const location = useLocation();

    // Redir to original dest if provided
    const from = location.state?.from?.pathname || "/admin";

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const { data } = await loginAdmin(username, password);
            if (data.success) {
                localStorage.setItem('adminToken', 'true');
                localStorage.setItem('adminUsername', data.data.username || username);
                toast.success(`Login Successful! Welcome, ${data.data.username || username}.`);
                navigate(from, { replace: true });
            }
        } catch (err) {
            toast.error(err.friendlyMessage || 'Invalid Credentials');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container quantum-login-wrapper">
            <div className="quantum-login-card animate-scale-up">
                
                {/* Floating cyber particles decoration */}
                <div className="cyber-sparkle cs-1"></div>
                <div className="cyber-sparkle cs-2"></div>
                <div className="cyber-sparkle cs-3"></div>

                <div style={{ textAlign: 'center', marginBottom: '2.5rem', position: 'relative', zIndex: 10 }}>
                    <div className="login-shield-icon">
                        <ShieldCheck size={36} strokeWidth={1.5} />
                    </div>
                    <h2 className="display-text login-headline">System Override</h2>
                    <p className="login-subtext">Authorized Admin Access Only</p>
                </div>

                <form onSubmit={handleLogin} style={{ position: 'relative', zIndex: 10 }}>
                    <div className="quantum-input-group">
                        <input 
                            type="text" 
                            className={`quantum-input ${username ? 'has-value' : ''}`} 
                            required 
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            onFocus={() => setFocused('username')}
                            onBlur={() => setFocused('')}
                        />
                        <label className="quantum-label">Admin Username</label>
                        <User size={18} className={`quantum-icon ${focused === 'username' || username ? 'icon-active' : ''}`} />
                        <div className="quantum-input-border"></div>
                    </div>

                    <div className="quantum-input-group" style={{ marginTop: '2rem' }}>
                        <input 
                            type="password" 
                            className={`quantum-input ${password ? 'has-value' : ''}`} 
                            required 
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            onFocus={() => setFocused('password')}
                            onBlur={() => setFocused('')}
                        />
                        <label className="quantum-label">Security Passcode</label>
                        <Lock size={18} className={`quantum-icon ${focused === 'password' || password ? 'icon-active' : ''}`} />
                        <div className="quantum-input-border"></div>
                    </div>

                    <button type="submit" className="quantum-submit-btn" disabled={loading}>
                        {loading ? <Loader2 className="animate-spin" size={24} /> : (
                            <div className="btn-content">
                                <span>INITIALIZE UPLINK</span> 
                                <ArrowRight size={20} className="arrow-icon" />
                            </div>
                        )}
                        <div className="btn-glow"></div>
                    </button>
                </form>

                <div className="login-footer">
                    <Sparkles size={14} className="sparkle-icon" />
                    <span>Quantum Hacks 2026 Admin Portal</span>
                    <Sparkles size={14} className="sparkle-icon" />
                </div>
            </div>
        </div>
    );
};

export default LoginPage;
