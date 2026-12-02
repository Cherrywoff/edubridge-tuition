import React, { useState } from 'react';
import { BookOpen, Lock, LogIn, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { requestAppPermissionsOnLogin } from '../../services/notificationsSound';

export const LoginScreen: React.FC = () => {
  const { loginAs, loginCloud, showToast } = useApp();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [schemaNotice, setSchemaNotice] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return;
    setBusy(true);
    setSchemaNotice(false);
    try {
      // Request Notification & Camera permissions upfront on login click
      await requestAppPermissionsOnLogin();
      await loginCloud(username, password);
    } catch (err) {
      const msg = (err as Error).message;
      if (msg === 'SUPABASE_SCHEMA_MISSING') {
        setSchemaNotice(true);
        showToast('Database tables not created yet — run supabase/schema.sql in Supabase SQL Editor.', 'error');
      } else {
        showToast(msg, 'error');
      }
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
      <div style={{ maxWidth: 480, width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div
            style={{
              width: 60,
              height: 60,
              borderRadius: 16,
              background: 'var(--primary)',
              color: '#fff',
              display: 'inline-grid',
              placeItems: 'center',
              marginBottom: '0.85rem',
              boxShadow: '0 8px 24px rgba(59, 130, 246, 0.3)',
            }}
          >
            <BookOpen size={30} />
          </div>
          <h1 style={{ margin: 0, fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            EduBridge
          </h1>
          <p style={{ margin: '0.4rem auto 0', color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            Private Tuition &amp; Learning Portal • India ↔ IHS Dubai
          </p>
        </div>

        <form className="card" style={{ padding: '1.65rem', borderColor: 'var(--primary)' }} onSubmit={handleSubmit}>
          <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.25rem' }}>Sign In</h2>
          <p style={{ margin: '0 0 1.15rem', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
            Enter your Teacher or Student username and password. You will stay signed in on this device automatically.
          </p>

          {schemaNotice && (
            <div style={{ padding: '0.75rem', background: 'var(--amber-soft)', color: 'var(--demo-strip-text)', borderRadius: 10, fontSize: '0.84rem', marginBottom: '1rem' }}>
              <strong>One-Time Supabase Step:</strong> Paste <code>supabase/schema.sql</code> into your Supabase <strong>SQL Editor</strong> and click <strong>Run</strong> to activate <code>radheya</code> &amp; <code>rudra</code> logins.
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Username</label>
            <input
              className="input"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username (e.g. rudra or radheya)"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="input"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
            />
          </div>

          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: '0.35rem' }} disabled={busy}>
            <LogIn size={18} /> {busy ? 'Signing In...' : 'Sign In & Stay Logged In'}
          </button>

          <div style={{ marginTop: '0.85rem', fontSize: '0.78rem', color: 'var(--text-muted)', textAlign: 'center' }}>
            <Lock size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            Role permissions are enforced automatically for Teacher vs Student accounts.
          </div>
        </form>

        <div
          style={{
            marginTop: '1.1rem',
            padding: '0.8rem 1rem',
            borderRadius: 12,
            background: 'var(--bg-surface)',
            border: '1px solid var(--border)',
            fontSize: '0.8rem',
            color: 'var(--text-muted)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={15} color="var(--emerald)" />
            No internet? Open local-only mode:
          </span>
          <span style={{ display: 'inline-flex', gap: 6 }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={async () => {
                await requestAppPermissionsOnLogin();
                loginAs('teacher');
              }}
            >
              Offline Teacher
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={async () => {
                await requestAppPermissionsOnLogin();
                loginAs('student');
              }}
            >
              Offline Student
            </button>
          </span>
        </div>
      </div>
    </div>
  );
};
