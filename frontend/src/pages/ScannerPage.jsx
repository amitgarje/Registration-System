import React, { useState, useCallback, useEffect } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { verifyQR, manualVerify } from '../api/api';
import { 
  Camera, ShieldCheck, ShieldAlert, 
  Clock, ArrowLeft, RefreshCw, Users, Check, X, Search
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function ScannerPage() {
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [manualQuery, setManualQuery] = useState('');
  const lastScannedTextRef = React.useRef(null);
  const lastScannedTimeRef = React.useRef(0);

  const playSound = (type) => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      if (type === 'success') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1760, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.5, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
        osc.start();
        osc.stop(ctx.currentTime + 0.1);
      } else {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.3);
        gain.gain.setValueAtTime(0.5, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
      }
    } catch (e) {
      console.error("Audio error", e);
    }
  };

  useEffect(() => {
    return () => {
      if (window.scanner) {
        window.scanner.clear().catch(console.error);
        window.scanner = null;
      }
    };
  }, []);

  const onScanSuccess = useCallback(async (decodedText) => {
    if (loading) return;
    
    // Cooldown/Duplicate prevention
    const now = Date.now();
    if (decodedText === lastScannedTextRef.current && (now - lastScannedTimeRef.current) < 3000) {
      return;
    }
    lastScannedTextRef.current = decodedText;
    lastScannedTimeRef.current = now;

    setLoading(true);
    try {
      const { data } = await verifyQR(decodedText);
      setResult({ ...data.data, status: 'success' });
      playSound('success');
      toast.success(`Access Granted for ${data.data.member_name}!`);
      stopScanner();
    } catch (err) {
      playSound('error');
      if (err.response?.data?.data) {
        setResult({ ...err.response.data.data, status: 'error', message: err.response.data.message });
      } else if (err.response?.data?.status === 'already_checked_in') {
         // handle warning or already checked in
        setResult({ ...err.response.data.data, status: 'error', message: err.response.data.message });
      } else {
        setResult({ status: 'error', message: err.friendlyMessage || 'Invalid or Malformed QR Code' });
      }
      toast.error('Access Denied');
      stopScanner();
    } finally {
      setLoading(false);
    }
  }, [loading]);

  const handleManualVerify = async (e) => {
    e.preventDefault();
    if (!manualQuery.trim() || loading) return;
    setLoading(true);
    try {
      const { data } = await manualVerify(manualQuery);
      setResult({ ...data.data, status: 'success' });
      playSound('success');
      toast.success(`Access Granted for ${data.data.member_name}!`);
    } catch (err) {
      playSound('error');
      if (err.response?.data?.data) {
        setResult({ ...err.response.data.data, status: 'error', message: err.response.data.message });
      } else {
        setResult({ status: 'error', message: err.friendlyMessage || 'Participant Not Found' });
      }
      toast.error('Access Denied');
    } finally {
      setLoading(false);
    }
  };

  const startScanner = () => {
    setScanning(true);
    setResult(null);
    setTimeout(() => {
      const scanner = new Html5QrcodeScanner("qr-reader", { 
        fps: 10, 
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1.0,
        showTorchButtonIfSupported: true
      });
      scanner.render(onScanSuccess);
      window.scanner = scanner;
    }, 100);
  };

  const stopScanner = () => {
    if (window.scanner) {
      window.scanner.clear().catch(console.error);
      window.scanner = null;
    }
    setScanning(false);
  };

  return (
    <div className="scanner-page animate-fade">
      <div className="page-hero">
        <span className="hero-badge">✦ Secure Entry</span>
        <h1 className="page-title text-glow">Pass Validation</h1>
        <p className="page-subtitle">Verify individual participant entry passes for Quantum Hacks 2026.</p>
      </div>

      <div className="scanner-container">
        {!scanning && !result && (
          <div className="glass-card animate-scale-up" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
            <div style={{ marginBottom: '2rem' }}>
              <div style={{ 
                width: '80px', height: '80px', background: 'var(--accent-purple-dim)', 
                borderRadius: '24px', display: 'flex', alignItems: 'center', 
                justifyContent: 'center', margin: '0 auto', border: '1px solid var(--accent-purple)'
              }}>
                <Camera size={40} color="var(--accent-purple)" />
              </div>
            </div>
            <h2 className="display-text" style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Ready to verify?</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', lineHeight: 1.6 }}>
              Place the participant's unique QR code within the camera frame for instant individual verification.
            </p>
            <button className="btn btn-primary" onClick={startScanner} style={{ padding: '1rem 3rem', borderRadius: '99px', marginBottom: '2rem' }}>
               Open Entry Scanner
            </button>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: '2rem', marginTop: '1rem' }}>
               <h3 style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Manual Entry Fallback</h3>
               <form onSubmit={handleManualVerify} style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                 <div className="search-bar" style={{ margin: 0, flex: 1, maxWidth: '250px', background: 'rgba(255,255,255,0.05)', borderRadius: '99px' }}>
                    <Search size={16} />
                    <input 
                       type="text" 
                       placeholder="Enter Name or Team..." 
                       value={manualQuery}
                       onChange={e => setManualQuery(e.target.value)}
                       style={{ fontSize: '0.9rem' }}
                    />
                 </div>
                 <button type="submit" className="btn btn-ghost" disabled={!manualQuery.trim() || loading} style={{ borderRadius: '99px', background: 'rgba(255,255,255,0.1)' }}>
                    Verify
                 </button>
               </form>
            </div>
          </div>
        )}

        {scanning && (
          <div className="animate-fade">
            <div className="scanner-box glass-card" style={{ position: 'relative', overflow: 'hidden', padding: '1rem' }}>
              <div id="qr-reader" style={{ background: 'transparent' }}></div>
              {loading && (
                <div style={{ position: 'absolute', inset: 0, background: 'rgba(2, 2, 8, 0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}>
                  <div className="loading-spinner" />
                </div>
              )}
            </div>
            <button className="btn btn-ghost btn-full" onClick={stopScanner} style={{ marginTop: '1.5rem' }}>
              <ArrowLeft size={16} /> Cancel Scanning
            </button>
          </div>
        )}

        {result && (
          <div className={`scan-result-card glass-card ${result.status === 'success' ? 'success' : 'error'} animate-scale-up`}>
            <div className="scan-result-header" style={{ textAlign: 'center', padding: '2rem 1.5rem', borderBottom: '1px solid var(--border)' }}>
              <div className="scan-result-icon" style={{ 
                  margin: '0 auto 1.5rem', width: '80px', height: '80px', 
                  background: result.status === 'success' ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)', 
                  borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: result.status === 'success' ? 'var(--accent-green)' : 'var(--accent-red)'
              }}>
                {result.status === 'success' ? <ShieldCheck size={48} /> : <ShieldAlert size={48} />}
              </div>
              <h2 className="display-text" style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>
                {result.status === 'success' ? 'Access Granted' : 'Access Denied'}
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                {result.status === 'success' ? 'Participant Identity Verified' : result.message}
              </p>
            </div>
            
            {(result.member_name || result.team_name) && (
              <div style={{ padding: '2rem 1.5rem' }}>
                <div style={{ marginBottom: '2rem', textAlign: 'center' }}>
                  <h3 className="display-text" style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>{result.member_name}</h3>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-purple)', fontWeight: 600, fontSize: '0.9rem' }}>
                     <Users size={16} /> {result.team_name} {result.is_leader && <span className="hero-badge" style={{ padding: '2px 8px', fontSize: '0.6rem' }}>LEADER</span>}
                  </div>
                </div>

                {result.all_members && (
                   <div className="team-status-box" style={{ background: 'rgba(255,255,255,0.02)', borderRadius: '1rem', padding: '1.25rem', border: '1px solid var(--border)' }}>
                      <h4 style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.1em', marginBottom: '1rem' }}>Team Check-in Roster</h4>
                      <div style={{ display: 'grid', gap: '0.75rem' }}>
                        {result.all_members.map((m, i) => (
                           <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                              <span style={{ fontSize: '0.9rem', color: m.member_name === result.member_name ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: m.member_name === result.member_name ? 700 : 400 }}>
                                {m.member_name}
                              </span>
                              {m.is_checked_in ? (
                                <div style={{ color: 'var(--accent-green)', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.7rem', fontWeight: 600 }}>
                                  <Check size={12} strokeWidth={3} /> CHECKED IN
                                </div>
                              ) : (
                                <div style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.7rem' }}>
                                  <X size={12} /> WAITING
                                </div>
                              )}
                           </div>
                        ))}
                      </div>
                   </div>
                )}

                {result.status === 'success' && (
                  <div style={{ marginTop: '2rem', textAlign: 'center', color: 'var(--accent-green)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                    <Clock size={14} /> Checked in at {new Date().toLocaleTimeString()}
                  </div>
                )}

                <button className="btn btn-primary btn-full" onClick={() => { startScanner(); setManualQuery(''); setResult(null); }} style={{ marginTop: '2.5rem', borderRadius: '99px' }}>
                   <RefreshCw size={18} /> Verify Next Participant
                </button>
              </div>
            )}

            {result.status === 'error' && (
              <div style={{ padding: '2rem 1.5rem', textAlign: 'center' }}>
                 <button className="btn btn-primary btn-full" onClick={() => { startScanner(); setManualQuery(''); setResult(null); }} style={{ marginTop: '1rem', borderRadius: '99px' }}>
                   Try Again
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
