// AdminUsers — list + search users, view subscription summary, change role.

import { useEffect, useState, useCallback } from 'react';
import { Search, Shield, Mail, Phone, RefreshCw } from 'lucide-react';
import client from './api/client';

interface AdminUserRow {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  emailVerified: boolean;
  phoneNumberVerified: boolean;
  role: string;
  resellerId: number | null;
  lastLogin: string | null;
  createdAt: string;
  subscriptions: { product: string; status: string }[];
}

export function AdminUsers() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const url = '/admin/users' + (query ? `?q=${encodeURIComponent(query)}` : '');
      const { data } = await client.get(url);
      setUsers(data?.users || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => { load(); }, [load]);

  async function changeRole(id: number, currentRole: string) {
    const role = prompt(`Role for user ${id} (user / admin / reseller_admin)`, currentRole);
    if (!role || role === currentRole) return;
    let resellerId = null;
    if (role === 'reseller_admin') {
      const r = prompt('Reseller ID for this admin');
      if (!r) return;
      resellerId = parseInt(r, 10);
    }
    try {
      await client.post(`/admin/users/${id}/role`, { role, resellerId });
      await load();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to change role');
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>Users</h1>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} color="#64748b" style={{ position: 'absolute', left: 10, top: 11 }} />
            <input value={query} onChange={e => setQuery(e.target.value)}
              placeholder="Search email or name…"
              style={{ padding: '8px 12px 8px 32px', borderRadius: 8, border: '1px solid #2d3f5e', background: '#0d1b33', color: '#fff', fontSize: 13, width: 240 }} />
          </div>
          <button onClick={load} style={{ padding: '8px 14px', background: '#1e3a5f', color: '#3b82f6', border: 'none', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <RefreshCw size={12} /> Refresh
          </button>
        </div>
      </div>

      {error && <div style={{ background: '#451a1a', color: '#f87171', padding: 10, borderRadius: 8, marginBottom: 12, fontSize: 13 }}>{error}</div>}
      {loading && <div style={{ color: '#94a3b8', fontSize: 14 }}>Loading…</div>}

      {!loading && (
        <div style={{ background: '#1a2744', borderRadius: 12, border: '1px solid #2d3f5e', overflow: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 880 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #2d3f5e' }}>
                {['ID', 'Name', 'Email', 'Verified', 'Role', 'Reseller', 'Subscriptions', 'Last login', 'Joined', ''].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: 10, color: '#64748b', fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} style={{ borderBottom: '1px solid #1e293b' }}>
                  <td style={{ padding: 10, color: '#94a3b8', fontSize: 12 }}>{u.id}</td>
                  <td style={{ padding: 10, color: '#f1f5f9', fontSize: 13, fontWeight: 600 }}>{u.firstName} {u.lastName}</td>
                  <td style={{ padding: 10, color: '#94a3b8', fontSize: 13 }}>{u.email}</td>
                  <td style={{ padding: 10, fontSize: 12, color: '#94a3b8' }}>
                    {u.emailVerified ? <Mail size={12} color="#34d399" style={{ marginRight: 4 }} /> : <Mail size={12} color="#7f1d1d" style={{ marginRight: 4 }} />}
                    {u.phoneNumberVerified ? <Phone size={12} color="#34d399" /> : <Phone size={12} color="#7f1d1d" />}
                  </td>
                  <td style={{ padding: 10, fontSize: 12 }}>
                    <span style={{
                      padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600,
                      background: u.role === 'admin' ? '#451a1a' : u.role === 'reseller_admin' ? '#3f2e0a' : '#1e293b',
                      color: u.role === 'admin' ? '#f87171' : u.role === 'reseller_admin' ? '#fbbf24' : '#94a3b8',
                    }}>{u.role}</span>
                  </td>
                  <td style={{ padding: 10, color: '#94a3b8', fontSize: 12 }}>{u.resellerId ?? '—'}</td>
                  <td style={{ padding: 10, color: '#94a3b8', fontSize: 12 }}>
                    {u.subscriptions.length === 0 ? '—' : u.subscriptions.map(s => `${s.product}:${s.status}`).join(', ')}
                  </td>
                  <td style={{ padding: 10, color: '#94a3b8', fontSize: 12 }}>
                    {u.lastLogin ? new Date(u.lastLogin).toLocaleDateString() : 'never'}
                  </td>
                  <td style={{ padding: 10, color: '#94a3b8', fontSize: 12 }}>{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td style={{ padding: 10 }}>
                    <button onClick={() => changeRole(u.id, u.role)} style={{ background: 'none', border: 'none', color: '#3b82f6', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
                      <Shield size={12} /> Role
                    </button>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr><td colSpan={10} style={{ padding: 20, textAlign: 'center', color: '#475569', fontSize: 13 }}>
                  {query ? `No users match "${query}".` : 'No users yet.'}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
