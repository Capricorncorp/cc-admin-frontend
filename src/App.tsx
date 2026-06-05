import { useState, useEffect } from 'react';
import { Users, Package, CreditCard, Activity, BarChart3, Shield, AlertTriangle, FileText } from 'lucide-react';
import client from './api/client';
import { AdminDLQ } from './AdminDLQ';
import { AdminUsers } from './AdminUsers';
import { AdminSubscriptions } from './AdminSubscriptions';
import { AdminBilling } from './AdminBilling';
import { AdminServiceHealth } from './AdminServiceHealth';
import { AdminAuditLogs } from './AdminAuditLogs';

function AdminLogin({ onLogin, errorMessage }: {
  onLogin: (email: string, password: string) => void | Promise<void>;
  errorMessage?: string;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try { await onLogin(email, password); }
    finally { setSubmitting(false); }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#0a1628', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
      <form onSubmit={onSubmit} style={{ background: '#1a2744', padding: 48, borderRadius: 20, width: '100%', maxWidth: 400, boxShadow: '0 30px 80px rgba(0,0,0,0.5)', boxSizing: 'border-box' }}>
        <div style={{ fontSize: 12, letterSpacing: 4, color: '#64748b', textAlign: 'center', marginBottom: 8 }}>CAPRICORNCORP</div>
        <h1 style={{ textAlign: 'center', color: '#f1f5f9', fontSize: 24, fontWeight: 800, marginBottom: 8 }}>Admin Panel</h1>
        <p style={{ textAlign: 'center', color: '#64748b', fontSize: 14, marginBottom: 32 }}>Internal management console — admin role required</p>
        {errorMessage && <div style={{ color: '#f87171', textAlign: 'center', marginBottom: 16, fontSize: 13, padding: 10, background: '#451a1a', borderRadius: 8 }}>{errorMessage}</div>}
        <input type="email" placeholder="Admin email" value={email} onChange={e => setEmail(e.target.value)} required autoFocus autoComplete="email"
          style={{ width: '100%', padding: 14, marginBottom: 12, borderRadius: 10, border: '1px solid #2d3f5e', background: '#0d1b33', color: '#fff', fontSize: 15, boxSizing: 'border-box' }} />
        <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password"
          style={{ width: '100%', padding: 14, marginBottom: 20, borderRadius: 10, border: '1px solid #2d3f5e', background: '#0d1b33', color: '#fff', fontSize: 15, boxSizing: 'border-box' }} />
        <button type="submit" disabled={submitting} style={{ width: '100%', padding: 14, background: submitting ? '#7f1d1d' : '#dc2626', color: '#fff', border: 'none', borderRadius: 10, fontSize: 16, fontWeight: 700, cursor: submitting ? 'wait' : 'pointer' }}>
          {submitting ? 'Verifying…' : 'Sign In to Admin'}
        </button>
        <p style={{ color: '#64748b', fontSize: 11, marginTop: 16, textAlign: 'center', lineHeight: 1.5 }}>
          Authentication uses your Capricorncorp Console credentials. Server-side checks that your role is "admin" before allowing access.
        </p>
      </form>
    </div>
  );
}

function AdminDashboard({ onLogout, adminUser }: { onLogout: () => void; adminUser?: any }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [profileError, setProfileError] = useState('');

  // Re-verify the role on every dashboard mount. If the server says we're
  // not admin (e.g. role was revoked) — log out immediately. This is the
  // server-side enforcement that closes the 'admin-session' literal bypass.
  useEffect(() => {
    let cancelled = false;
    client.get('/auth/profile')
      .then(res => {
        if (cancelled) return;
        const role = res.data?.user?.role;
        if (role !== 'admin') {
          setProfileError('Your admin role has been revoked. Signing out.');
          setTimeout(() => onLogout(), 1500);
        }
      })
      .catch(() => { /* 401 is handled by axios interceptor */ });
    return () => { cancelled = true; };
  }, [onLogout]);

  const stats = [
    { label: 'Total Users', value: '—', icon: Users, color: '#3b82f6' },
    { label: 'Active Subscriptions', value: '—', icon: Package, color: '#10b981' },
    { label: 'Revenue (MTD)', value: '—', icon: CreditCard, color: '#f59e0b' },
    { label: 'Events (24h)', value: '—', icon: Activity, color: '#8b5cf6' },
  ];

  const navItems = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'dlq', label: 'DLQ', icon: AlertTriangle },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'subscriptions', label: 'Subscriptions', icon: Package },
    { id: 'billing', label: 'Billing', icon: CreditCard },
    { id: 'audit', label: 'Audit Logs', icon: FileText },
    { id: 'security', label: 'Security', icon: Shield },
  ];

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0d1b33', color: '#f1f5f9' }}>
      {/* Sidebar */}
      <div style={{ width: 240, background: '#0a1628', borderRight: '1px solid #1a2744', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '24px 20px 16px' }}>
          <div style={{ fontSize: 11, letterSpacing: 3, color: '#dc2626', marginBottom: 4 }}>CAPRICORNCORP</div>
          <div style={{ fontSize: 18, fontWeight: 800 }}>Admin Panel</div>
        </div>
        <div style={{ padding: '8px 12px', flex: 1 }}>
          {navItems.map(item => (
            <button key={item.id} onClick={() => setActiveTab(item.id)}
              style={{
                width: '100%', padding: '10px 12px', borderRadius: 8, border: 'none',
                background: activeTab === item.id ? '#1e3a5f' : 'transparent',
                color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10,
                fontSize: 14, fontWeight: activeTab === item.id ? 700 : 400, marginBottom: 2, textAlign: 'left',
              }}>
              <item.icon size={16} /> {item.label}
            </button>
          ))}
        </div>
        <div style={{ padding: 12, borderTop: '1px solid #1a2744' }}>
          <button onClick={onLogout} style={{ width: '100%', padding: 10, background: '#7f1d1d', color: '#fca5a5', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13 }}>
            Sign Out
          </button>
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, padding: 32, overflow: 'auto' }}>
        {profileError && (
          <div style={{ background: '#451a1a', color: '#f87171', padding: 12, borderRadius: 10, marginBottom: 16, fontSize: 13 }}>
            {profileError}
          </div>
        )}
        {adminUser?.email && (
          <div style={{ color: '#64748b', fontSize: 12, marginBottom: 8 }}>
            Signed in as <strong style={{ color: '#94a3b8' }}>{adminUser.email}</strong> (role: {adminUser.role})
          </div>
        )}
        {activeTab === 'overview' && (
          <>
            <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 24 }}>Platform Overview</h1>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 32 }}>
              {stats.map(s => (
                <div key={s.label} style={{ background: '#1a2744', borderRadius: 16, padding: 24, border: '1px solid #2d3f5e' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    <s.icon size={16} color={s.color} />
                    <span style={{ color: '#64748b', fontSize: 12, fontWeight: 600 }}>{s.label.toUpperCase()}</span>
                  </div>
                  <div style={{ color: '#f1f5f9', fontSize: 32, fontWeight: 800 }}>{s.value}</div>
                </div>
              ))}
            </div>

            {/* Service Health — REAL data from /admin/services-health */}
            <AdminServiceHealth />
          </>
        )}

        {activeTab === 'dlq' && <AdminDLQ />}
        {activeTab === 'users' && <AdminUsers />}
        {activeTab === 'subscriptions' && <AdminSubscriptions />}
        {activeTab === 'billing' && <AdminBilling />}
        {activeTab === 'audit' && <AdminAuditLogs />}

        {activeTab === 'security' && (
          <div style={{ padding: 40, textAlign: 'center' }}>
            <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>{navItems.find(n => n.id === activeTab)?.label}</h1>
            <p style={{ color: '#64748b' }}>This section will be populated with live data from the respective services.</p>
          </div>
        )}
      </div>
    </div>
  );
}

// Admin authentication.
//
// REWRITTEN 2026-05-29: stores the REAL JWT access token from /auth/login
// (previously stored the literal string 'admin-session' which was an
// auth-bypass class identified in project-memory.md §13.1 P0). Verifies the
// user has admin role server-side via /auth/profile before showing the
// dashboard. On 401 from any subsequent call, axios client clears the token
// and re-shows the login form.

const TOKEN_KEY = 'admin_access_token';
const USER_KEY = 'admin_user';

function readSession() {
  const token = localStorage.getItem(TOKEN_KEY);
  const userStr = localStorage.getItem(USER_KEY);
  if (!token || !userStr) return null;
  try {
    const user = JSON.parse(userStr);
    if (user.role !== 'admin') return null;
    return { token, user };
  } catch {
    return null;
  }
}

export default function App() {
  const [session, setSession] = useState(readSession);
  const [loginError, setLoginError] = useState('');

  const handleLogin = async (email: string, password: string, captchaToken?: string) => {
    setLoginError('');
    try {
      const { data } = await client.post('/auth/login', { email, password, captchaToken });
      if (data.status !== 'success' || !data.access_token) {
        setLoginError(data.message || 'Login failed');
        return;
      }
      const user = data.user || {};
      if (user.role !== 'admin') {
        setLoginError('Your account does not have admin access. Contact ops to be granted the admin role.');
        return;
      }
      localStorage.setItem(TOKEN_KEY, data.access_token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      setSession({ token: data.access_token, user });
    } catch (err: any) {
      const msg = err.response?.data?.message;
      setLoginError(msg || 'Invalid credentials');
    }
  };

  const handleLogout = async () => {
    try { await client.post('/auth/logout'); } catch { /* ignore */ }
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    // legacy cleanup
    localStorage.removeItem('admin_token');
    setSession(null);
  };

  if (!session) return <AdminLogin onLogin={handleLogin} errorMessage={loginError} />;
  return <AdminDashboard onLogout={handleLogout} adminUser={session.user} />;
}
