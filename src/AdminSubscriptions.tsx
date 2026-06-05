// AdminSubscriptions — read-only list of all subscriptions with product/status filters.

import { useEffect, useState, useCallback } from 'react';
import { Package, RefreshCw } from 'lucide-react';
import client from './api/client';

interface SubRow {
  id: number;
  userId: number;
  product: string;
  status: string;
  plan: string | null;
  externalId: string | null;
  createdAt: string;
  expiresAt: string | null;
  user: { id: number; email: string; firstName: string; lastName: string } | null;
}

export function AdminSubscriptions() {
  const [rows, setRows] = useState<SubRow[]>([]);
  const [product, setProduct] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const params = new URLSearchParams();
      if (product) params.set('product', product);
      if (status) params.set('status', status);
      const url = '/admin/subscriptions' + (params.toString() ? `?${params}` : '');
      const { data } = await client.get(url);
      setRows(data?.subscriptions || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load subscriptions');
    } finally { setLoading(false); }
  }, [product, status]);

  useEffect(() => { load(); }, [load]);

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Package size={20} color="#10b981" /> Subscriptions
        </h1>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select value={product} onChange={e => setProduct(e.target.value)} style={selectStyle}>
            <option value="">All products</option>
            {['hosting', 'mail', 'cloud', 'workspace', 'sms_ocean', 'ai', 'callgenix'].map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <select value={status} onChange={e => setStatus(e.target.value)} style={selectStyle}>
            <option value="">All statuses</option>
            {['active', 'trial', 'suspended', 'cancelled'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <button onClick={load} style={refreshBtn}><RefreshCw size={12} /> Refresh</button>
        </div>
      </div>

      {error && <div style={{ background: '#451a1a', color: '#f87171', padding: 10, borderRadius: 8, marginBottom: 12, fontSize: 13 }}>{error}</div>}
      {loading && <div style={{ color: '#94a3b8', fontSize: 14 }}>Loading…</div>}

      {!loading && (
        <div style={{ background: '#1a2744', borderRadius: 12, border: '1px solid #2d3f5e', overflow: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 720 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #2d3f5e' }}>
                {['User', 'Product', 'Plan', 'Status', 'External ID', 'Created', 'Expires'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: 10, color: '#64748b', fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id} style={{ borderBottom: '1px solid #1e293b' }}>
                  <td style={{ padding: 10, fontSize: 13 }}>
                    <span style={{ color: '#f1f5f9', fontWeight: 600 }}>{r.user?.firstName} {r.user?.lastName}</span><br/>
                    <span style={{ color: '#94a3b8', fontSize: 12 }}>{r.user?.email}</span>
                  </td>
                  <td style={{ padding: 10, color: '#f1f5f9', fontSize: 13 }}>{r.product}</td>
                  <td style={{ padding: 10, color: '#94a3b8', fontSize: 13 }}>{r.plan || '—'}</td>
                  <td style={{ padding: 10, fontSize: 12 }}>
                    <span style={{
                      padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600,
                      background: r.status === 'active' ? '#064e3b' : r.status === 'trial' ? '#3f2e0a' : r.status === 'suspended' ? '#3f1d0a' : '#1e293b',
                      color: r.status === 'active' ? '#34d399' : r.status === 'trial' ? '#fbbf24' : r.status === 'suspended' ? '#fbbf24' : '#94a3b8',
                    }}>{r.status}</span>
                  </td>
                  <td style={{ padding: 10, color: '#94a3b8', fontSize: 12, fontFamily: 'monospace' }}>{r.externalId || '—'}</td>
                  <td style={{ padding: 10, color: '#94a3b8', fontSize: 12 }}>{new Date(r.createdAt).toLocaleDateString()}</td>
                  <td style={{ padding: 10, color: '#94a3b8', fontSize: 12 }}>{r.expiresAt ? new Date(r.expiresAt).toLocaleDateString() : '—'}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={7} style={{ padding: 20, textAlign: 'center', color: '#475569', fontSize: 13 }}>No subscriptions match.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const selectStyle: React.CSSProperties = {
  padding: '8px 12px', borderRadius: 8, border: '1px solid #2d3f5e',
  background: '#0d1b33', color: '#fff', fontSize: 13,
};
const refreshBtn: React.CSSProperties = {
  padding: '8px 14px', background: '#1e3a5f', color: '#3b82f6', border: 'none',
  borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer',
  display: 'inline-flex', alignItems: 'center', gap: 4,
};
