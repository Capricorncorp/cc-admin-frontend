// AdminBilling — read-only list of all payments with status filter.

import { useEffect, useState, useCallback } from 'react';
import { CreditCard, RefreshCw } from 'lucide-react';
import client from './api/client';

interface PaymentRow {
  id: number;
  userId: number;
  merchantTransId: string;
  phonepeTxnId: string | null;
  amount: number; // paise
  currency: string;
  status: string;
  method: string | null;
  product: string | null;
  plan: string | null;
  domain: string | null;
  isTrial: boolean;
  createdAt: string;
  user: { id: number; email: string } | null;
}

export function AdminBilling() {
  const [rows, setRows] = useState<PaymentRow[]>([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const url = '/admin/payments' + (status ? `?status=${status}` : '');
      const { data } = await client.get(url);
      setRows(data?.payments || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load payments');
    } finally { setLoading(false); }
  }, [status]);

  useEffect(() => { load(); }, [load]);

  // Totals — only for the loaded page (real reporting would aggregate
  // server-side; this is a quick visual summary).
  const totals = rows.reduce((acc, r) => {
    if (r.status === 'completed') acc.completed += r.amount;
    if (r.status === 'failed') acc.failed += r.amount;
    if (r.status === 'pending') acc.pending += r.amount;
    return acc;
  }, { completed: 0, failed: 0, pending: 0 });

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
          <CreditCard size={20} color="#f59e0b" /> Billing
        </h1>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select value={status} onChange={e => setStatus(e.target.value)} style={{
            padding: '8px 12px', borderRadius: 8, border: '1px solid #2d3f5e',
            background: '#0d1b33', color: '#fff', fontSize: 13,
          }}>
            <option value="">All statuses</option>
            {['created', 'pending', 'completed', 'failed', 'refunded'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <button onClick={load} style={{
            padding: '8px 14px', background: '#1e3a5f', color: '#3b82f6', border: 'none',
            borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer',
            display: 'inline-flex', alignItems: 'center', gap: 4,
          }}><RefreshCw size={12} /> Refresh</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 16 }}>
        <Stat label="Loaded — Completed" value={`₹${(totals.completed / 100).toLocaleString('en-IN')}`} color="#34d399" />
        <Stat label="Loaded — Pending" value={`₹${(totals.pending / 100).toLocaleString('en-IN')}`} color="#fbbf24" />
        <Stat label="Loaded — Failed" value={`₹${(totals.failed / 100).toLocaleString('en-IN')}`} color="#f87171" />
      </div>

      {error && <div style={{ background: '#451a1a', color: '#f87171', padding: 10, borderRadius: 8, marginBottom: 12, fontSize: 13 }}>{error}</div>}
      {loading && <div style={{ color: '#94a3b8', fontSize: 14 }}>Loading…</div>}

      {!loading && (
        <div style={{ background: '#1a2744', borderRadius: 12, border: '1px solid #2d3f5e', overflow: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 800 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #2d3f5e' }}>
                {['Date', 'Trans ID', 'User', 'Product · Plan', 'Domain', 'Amount', 'Method', 'Status'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: 10, color: '#64748b', fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id} style={{ borderBottom: '1px solid #1e293b' }}>
                  <td style={{ padding: 10, color: '#94a3b8', fontSize: 12 }}>{new Date(r.createdAt).toLocaleString()}</td>
                  <td style={{ padding: 10, color: '#f1f5f9', fontSize: 12, fontFamily: 'monospace' }}>{r.merchantTransId}</td>
                  <td style={{ padding: 10, color: '#94a3b8', fontSize: 12 }}>{r.user?.email || `#${r.userId}`}</td>
                  <td style={{ padding: 10, color: '#f1f5f9', fontSize: 13 }}>{r.product || '—'}{r.plan ? ` · ${r.plan}` : ''}</td>
                  <td style={{ padding: 10, color: '#94a3b8', fontSize: 12 }}>{r.domain || '—'}</td>
                  <td style={{ padding: 10, color: '#f1f5f9', fontSize: 13, fontWeight: 600 }}>
                    {r.currency} {(r.amount / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    {r.isTrial && <span style={{ marginLeft: 6, fontSize: 10, color: '#fbbf24' }}>trial</span>}
                  </td>
                  <td style={{ padding: 10, color: '#94a3b8', fontSize: 12 }}>{r.method || '—'}</td>
                  <td style={{ padding: 10, fontSize: 12 }}>
                    <span style={{
                      padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600,
                      background: r.status === 'completed' ? '#064e3b' : r.status === 'failed' ? '#451a1a' : r.status === 'pending' ? '#3f2e0a' : '#1e293b',
                      color: r.status === 'completed' ? '#34d399' : r.status === 'failed' ? '#f87171' : r.status === 'pending' ? '#fbbf24' : '#94a3b8',
                    }}>{r.status}</span>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={8} style={{ padding: 20, textAlign: 'center', color: '#475569', fontSize: 13 }}>No payments match.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ background: '#1a2744', border: '1px solid #2d3f5e', borderRadius: 12, padding: 16 }}>
      <div style={{ color: '#64748b', fontSize: 11, fontWeight: 600, marginBottom: 6 }}>{label.toUpperCase()}</div>
      <div style={{ color, fontSize: 18, fontWeight: 800 }}>{value}</div>
    </div>
  );
}
