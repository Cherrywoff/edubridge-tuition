import React, { useState } from 'react';
import { BookOpen, Cloud, GraduationCap, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { UserRole } from '../../types';

export const LoginScreen: React.FC = () => {
  const { loginAs, loginCloud, registerCloud, cloudConfigured, showToast } = useApp();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [signupRole, setSignupRole] = useState<UserRole>('teacher');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const handleCloudAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      if (mode === 'signin') {
        await loginCloud(email, password);
      } else {
        const res = await registerCloud(email, password, signupRole, fullName);
        if (res.needsEmailConfirmation) {
          setNotice('Account created! Check your email inbox to confirm your address, then sign in here.');
          setMode('signin');
        }
      }
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: '1.5rem',
        background: 'linear-gradient(180deg, #0F172A 0%, #0B1120 65%)',
      }}
    >
      <div style={{ maxWidth: 880, width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              background: 'var(--primary)',
              color: '#fff',
              display: 'inline-grid',
              placeItems: 'center',
              marginBottom: '0.85rem',
            }}
          >
            <BookOpen size={28} />
          </div>
          <h1 style={{ margin: 0, fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            EduBridge
          </h1>
          <p style={{ margin: '0.45rem auto 0', maxWidth: 580, color: 'var(--text-secondary)', fontSize: '1rem' }}>
            Private Online Tuition &amp; Academic Management Platform — Teacher (India, IST) ↔ Class 6 Student (IHS Dubai, UAE)
          </p>
        </div>

        {cloudConfigured && (
          <div className="card" style={{ marginBottom: '1.25rem', borderColor: 'var(--primary)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem', flexWrap: 'wrap', gap: 8 }}>
              <h2 style={{ margin: 0, fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Cloud size={20} color="var(--primary)" /> Cloud Sign In (India ↔ Dubai Live Sync)
              </h2>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${mode === 'signin' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setMode('signin')}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${mode === 'signup' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setMode('signup')}
                >
                  First-Time Setup (Create Account)
                </button>
              </div>
            </div>

            {notice && (
              <div style={{ padding: '0.75rem', background: 'var(--emerald-soft)', color: 'var(--emerald)', borderRadius: 10, marginBottom: '0.9rem', fontWeight: 600 }}>
                {notice}
              </div>
            )}

            <form onSubmit={handleCloudAuth}>
              <div className={mode === 'signup' ? 'grid-2' : 'grid-2'}>
                <div className="form-group">
                  <label className="form-label">Email Address *</label>
                  <input
                    type="email"
                    className="input"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="teacher@gmail.com or student@gmail.com"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Password *</label>
                  <input
                    type="password"
                    className="input"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                  />
                </div>
              </div>

              {mode === 'signup' && (
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input
                      className="input"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g., Teacher / Aarav Sharma"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Account Role</label>
                    <select className="select" value={signupRole} onChange={(e) => setSignupRole(e.target.value as UserRole)}>
                      <option value="teacher">Teacher (India — Full Admin)</option>
                      <option value="student">Student (IHS Dubai — Restricted)</option>
                    </select>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  <Lock size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                  Secured by Supabase Auth &amp; Row-Level Security
                </span>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? 'Connecting...' : mode === 'signin' ? 'Sign In to Cloud Portal' : 'Create Cloud Account'}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="grid-2" style={{ gap: '1.15rem' }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
                <span className="badge badge-blue">Local Device Mode</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>🇮🇳 IST + 🇦🇪 GST</span>
              </div>
              <h3 style={{ margin: '0 0 0.4rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <UserCheck size={20} color="var(--primary)" /> Offline Teacher Workspace
              </h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '0 0 1rem' }}>
                Opens clean local storage with zero fake data. Use this for offline testing on your laptop before signing into Cloud Sync.
              </p>
            </div>
            <button className="btn btn-outline" style={{ width: '100%' }} onClick={() => loginAs('teacher')}>
              Open Local Teacher Mode
            </button>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
                <span className="badge badge-green">Local Device Mode</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>🇦🇪 Asia/Dubai</span>
              </div>
              <h3 style={{ margin: '0 0 0.4rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <GraduationCap size={20} color="var(--emerald)" /> Offline Student Workspace
              </h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '0 0 1rem' }}>
                Preview the Grade 6 tablet interface locally with strict student permissions enforced in code.
              </p>
            </div>
            <button className="btn btn-outline" style={{ width: '100%' }} onClick={() => loginAs('student')}>
              Open Local Student Mode
            </button>
          </div>
        </div>

        <div
          style={{
            marginTop: '1rem',
            background: 'var(--bg-surface)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: '0.8rem 1rem',
            display: 'flex',
            gap: '0.65rem',
            alignItems: 'center',
            fontSize: '0.83rem',
            color: 'var(--text-secondary)',
          }}
        >
          <ShieldCheck size={17} color="var(--emerald)" style={{ flexShrink: 0 }} />
          <span>
            Clean zero-fake-data start: only your 5 IHS Dubai subjects are initialized. All photos are auto-compressed before cloud upload to keep storage within Supabase&apos;s free 1 GB tier for a full academic year.
          </span>
        </div>
      </div>
    </div>
  );
};
