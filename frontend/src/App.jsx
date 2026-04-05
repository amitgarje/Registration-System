import { BrowserRouter, Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import RegisterPage from './pages/RegisterPage';
import ScannerPage from './pages/ScannerPage';
import AdminPage from './pages/AdminPage';
import LoginPage from './pages/LoginPage';
import { Zap, QrCode, LayoutDashboard, Camera, LogOut } from 'lucide-react';
import './App.css';

// 🔒 Protected Route Component
function ProtectedRoute({ children, reqAdmin = false }) {
  const isAdmin = localStorage.getItem('adminToken') === 'true';
  const username = localStorage.getItem('adminUsername');
  const location = useLocation();

  if (!isAdmin) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If path requires full admin, check username
  if (reqAdmin && username !== 'rkdemy' && username !== 'admin') {
    return <Navigate to="/scan" replace />;
  }

  return children;
}

function Preloader() {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setHidden(true), 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className={`preloader ${hidden ? 'hidden' : ''}`}>
      <div className="loader-logo-container">
        <div className="loader-ring"></div>
        <img src="/logos/quantum_logo_clean.png" alt="Quantum Hacks" className="loader-logo" />
      </div>
      <div style={{ textAlign: 'center' }}>
        <h2 className="loader-text">Quantum Hacks</h2>
        <p className="welcome-msg">Initializing Entry System...</p>
      </div>
    </div>
  );
}

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(localStorage.getItem('adminToken') === 'true');

  const logout = () => {
    localStorage.removeItem('adminToken');
    setIsLoggedIn(false);
    window.location.href = '/'; 
  };

  return (
    <BrowserRouter>
      <Preloader />
      <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
      <div className="app-shell">
        <nav className="navbar">
          <div className="navbar-brand">
            <Zap size={22} className="brand-icon" fill="currentColor" />
            <div style={{ display: 'flex', flexDirection: 'column' }}>
               <span style={{ lineHeight: 1 }}>Quantum Hacks <span className="brand-year">2026</span></span>
               <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', letterSpacing: '0.05em' }}>by RKDEMY</span>
            </div>
          </div>
          <div className="navbar-organizer-section">
             <div className="separator-v"></div>
             <img src="/logos/organizer_combined.png" alt="RKDEMY TechSkills" className="organizer-logo" />
          </div>
          <div className="navbar-links">
            <NavLink to="/" end className="nav-link">
              <QrCode size={18} /> <span>Register</span>
            </NavLink>
            <NavLink to="/scan" className="nav-link">
              <Camera size={18} /> <span>Scanner</span>
            </NavLink>
            {(!isLoggedIn || (localStorage.getItem('adminUsername') === 'admin' || localStorage.getItem('adminUsername') === 'rkdemy')) && (
               <NavLink to="/admin" className="nav-link">
                 <LayoutDashboard size={18} /> <span>Admin</span>
               </NavLink>
            )}
            {isLoggedIn && (
              <button 
                onClick={logout} 
                className="nav-link" 
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ff4b4b' }}
              >
                <LogOut size={18} /> <span>Logout</span>
              </button>
            )}
          </div>
        </nav>

        <main className="main-content">
          <Routes>
            <Route path="/" element={<RegisterPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route 
              path="/scan" 
              element={
                <ProtectedRoute>
                  <ScannerPage />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/admin" 
              element={
                <ProtectedRoute reqAdmin={true}>
                  <AdminPage />
                </ProtectedRoute>
              } 
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        <footer className="footer">
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', paddingBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', background: 'rgba(255,255,255,0.03)', padding: '0.75rem 2rem', borderRadius: '99px', border: '1px solid var(--border)' }}>
               <span style={{ fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.2em', color: 'var(--text-muted)' }}>Official Hosts</span>
               <img src="/logos/rkdemy_logo_clean.png" alt="RKDEMY" style={{ height: '24px', filter: 'brightness(1.5)', mixBlendMode: 'screen' }} />
            </div>
            <span style={{ fontSize: '0.8rem', opacity: 0.6 }}>⚡ Quantum Hacks 2026 — Entry Management System</span>
          </div>
        </footer>
      </div>
    </BrowserRouter>
  );
}

export default App;
