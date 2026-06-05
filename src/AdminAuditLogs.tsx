// AdminAuditLogs — operator-side audit-log explorer.
//
// Backend /audit-logs already returns ALL logs when the caller is admin
// (tenant-context middleware). This UI adds: free-text exact-action match,
// resource filter, date range (from/to), multi-action select via category
// chips, user id filter, and configurable page size.
//
// Wave 24.

import { useEffect, useState, useCallback, useMemo } from 'react';
import { RefreshCw, Filter, Calendar, X, User as UserIcon, Database } from 'lucide-react';
import client from './api/client';

interface LogRow {
  id: number;
  userId: number | null;
  resellerId: number | null;
  actorType: string;
  actorId: string | null;
  action: string;
  resource: string | null;
  ip: string | null;
  correlationId: string | null;
  metadata: any;
  createdAt: string;
}

const CATEGORIES: { id: string; label: string; actions: string[] }[] = [
  { id: 'auth',         label: 'Auth',         actions: ['auth.login', 'login_success', 'login_failure', 'otp_sent', 'otp_verified', 'register_attempt', 'register_success', 'auth.sso_code_minted'] },
  { id: 'payments',     label: 'Payments',     actions: ['payment.upserted', 'payment.webhook_processed', 'payment.webhook_duplicate', 'payment.webhook_signature_failed', 'invoice.upserted'] },
  { id: 'subscriptions',label: 'Subscriptions',actions: ['subscription.created', 'subscription.upserted', 'subscription.cancelled', 'subscription.plan_changed'] },
  { id: 'provisioning', label: 'Provisioning', actions: ['provisioning.job_created', 'provisioning.state_transition', 'provisioning.dlq', 'hosting_account.created', 'hosting_account.updated', 'email_account.created'] },
  { id: 'migration',    label: 'Migration',    actions: ['migration.job_created'] },
  { id: 'admin',        label: 'Admin',        actions: ['admin.role_changed', 'admin.dlq_resolved', 'admin.user_disabled', 'admin.user_enabled'] },
  { id: 'reseller',     label: 'Reseller',     actions: ['reseller.branding_updated', 'reseller.upserted'] },
  { id: 'dns',          label: 'DNS',          actions: ['dns.health_updated', 'dns.check_triggered'] },
  { id: 'failures',     label: 'Failures',     actions: ['login_failure', 'password_change_failed', 'provisioning.dlq', 'payment.webhook_signature_failed'] },
];

function severityColor(action: string): { bg: string; fg: string; label: string } {
  if (action.includes('failure') || action.includes('dlq') || action.includes('failed')) return { bg: '#7f1d1d', fg: '#fca5a5', label: 'FAILED' };
  if (action.includes('updated') || action.includes('changed') || action.includes('upserted')) return { bg: '#78350f', fg: '#fcd34d', label: 'CHANGED' };
  if (action.includes('verified') || action.includes('success') || action.includes('processed') || action.includes('login') || action.includes('created')) return { bg: '#064e3b', fg: '#34d399', label: 'OK' };
  return { bg: '#1e293b', fg: '#94a3b8', label: '·' };
}

export function AdminAuditLogs() {
  const [rows, setRows] = useState<LogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [actionText, setActionText] = useState('');
  const [resource, setResource] = useState('');
  const [userId, setUserId] = useState('');
  const [activeCategories, setActiveCategories] = useState<string[]>([]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [limit, setLimit] = useState(100);

  const selectedActions = useMemo(() => {
    const set = new Set<string>();
    for (const id of activeCategories) {
      const cat = CATEGORIES.find(c => c.id === id);
      if (cat) cat.actions.forEach(a => set.add(a));
    }
    return Array.from(set);
  }, [activeCategories]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (selectedActions.length > 0) params.set('actions', selectedActions.join(','));
      else if (actionText.trim()) params.set('action', actionText.trim());
      if (resource.trim()) params.set('resource', resource.trim());
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      params.set('limit', String(limit));
      const { data } = await client.get(`/audit-logs?${params.toString()}`);
      let logs: LogRow[] = data?.logs || [];
      // userId is applied client-side (the backend audit-logs route doesn't
      // accept a userId filter; admin sees all rows so this is a refinement).
      if (userId.trim()) {
        const uid = parseInt(userId.trim(), 10);
        if (!isNaN(uid)) logs = logs.filter(l => l.userId === uid);
      }
      setRows(logs);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  }, [actionText, selectedActions, resource, from, to, limit, userId]);

  useEffect(() => { load(); }, [load]);

  const toggleCategory = (id: string) => {
    setActiveCategories(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const clearFilters = () => {
    setActionText(''); setResource(''); setUserId('');
    setActiveCategories([]); setFrom(''); setTo(''); setLimit(100);
  };

  const hasFilters = actionText || resource || userId || activeCategories.length > 0 || from || to || limit !== 100;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>Audit Logs</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          {hasFilters && (
            <button onClick={clearFilters} style={{
              padding: '8px 12px', background: 'transparent', color: '#94a3b8',
              border: '1px solid #2d3f5e', borderRadius: 8, fontSize: 12, fontWeight: 600,
              cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4,
            }}>
              <X size={12} /> Clear
            </button>
          )}
          <button onClick={load} style={{
            padding: '8px 14px', background: '#1e3a5f', color: '#3b82f6',
            border: 'none', borderRadius: 8, fontSize: 12, fontWeight: 600,
            cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4,
          }}>
            <RefreshCw size={12} /> Refresh
          </button>
        </div>
      </div>

      <p style={{ color: '#64748b', fontSize: 13, marginTop: 0, marginBottom: 16 }}>
        All audit-log entries across every tenant. Filters compose: category chips OR exact-code +
        date range + resource + (client-side) user-id refinement. Default 100 most recent.
      </p>

      <div style={{
        background: '#1a2744', border: '1px solid #2d3f5e', borderRadius: 12,
        padding: 16, marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 12,
      }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: 1, color: '#64748b', marginBottom: 6 }}>
            CATEGORY
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {CATEGORIES.map(cat => {
              const active = activeCategories.includes(cat.id);
              return (
                <button key={cat.id} onClick={() => toggleCategory(cat.id)}
                  style={{
                    padding: '4px 10px', borderRadius: 16,
                    background: active ? '#3b82f6' : 'transparent',
                    color: active ? '#fff' : '#94a3b8',
                    border: `1px solid ${active ? '#3b82f6' : '#2d3f5e'}`,
                    fontSize: 12, fontWeight: 600, cursor: 'pointer',
                  }}>
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ flex: '1 1 200px', minWidth: 180 }}>
            <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: 1, color: '#64748b', marginBottom: 4 }}>
              ACTION CODE (EXACT)
            </div>
            <div style={{ position: 'relative' }}>
              <Filter size={12} color="#64748b" style={{ position: 'absolute', left: 8, top: 10 }} />
              <input
                value={actionText} onChange={e => setActionText(e.target.value)}
                disabled={selectedActions.length > 0}
                placeholder={selectedActions.length > 0 ? 'using category filter' : 'e.g. provisioning.dlq'}
                style={{
                  padding: '7px 10px 7px 26px', borderRadius: 8,
                  border: '1px solid #2d3f5e', background: '#0d1b33',
                  color: selectedActions.length > 0 ? '#64748b' : '#fff',
                  fontSize: 12, width: '100%', boxSizing: 'border-box',
                  opacity: selectedActions.length > 0 ? 0.6 : 1,
                }} />
            </div>
          </div>
          <div style={{ flex: '1 1 160px', minWidth: 140 }}>
            <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: 1, color: '#64748b', marginBottom: 4 }}>
              RESOURCE (EXACT)
            </div>
            <div style={{ position: 'relative' }}>
              <Database size={12} color="#64748b" style={{ position: 'absolute', left: 8, top: 10 }} />
              <input
                value={resource} onChange={e => setResource(e.target.value)}
                placeholder="e.g. user:42"
                style={{
                  padding: '7px 10px 7px 26px', borderRadius: 8,
                  border: '1px solid #2d3f5e', background: '#0d1b33', color: '#fff',
                  fontSize: 12, width: '100%', boxSizing: 'border-box',
                }} />
            </div>
          </div>
          <div style={{ flex: '0 1 120px', minWidth: 100 }}>
            <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: 1, color: '#64748b', marginBottom: 4 }}>
              USER ID
            </div>
            <div style={{ position: 'relative' }}>
              <UserIcon size={12} color="#64748b" style={{ position: 'absolute', left: 8, top: 10 }} />
              <input
                value={userId} onChange={e => setUserId(e.target.value)}
                placeholder="42"
                style={{
                  padding: '7px 10px 7px 26px', borderRadius: 8,
                  border: '1px solid #2d3f5e', background: '#0d1b33', color: '#fff',
                  fontSize: 12, width: '100%', boxSizing: 'border-box',
                }} />
            </div>
          </div>
          <div style={{ flex: '0 1 150px', minWidth: 130 }}>
            <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: 1, color: '#64748b', marginBottom: 4 }}>
              FROM
            </div>
            <div style={{ position: 'relative' }}>
              <Calendar size={12} color="#64748b" style={{ position: 'absolute', left: 8, top: 10 }} />
              <input
                type="date" value={from} onChange={e => setFrom(e.target.value)}
                style={{
                  padding: '7px 10px 7px 26px', borderRadius: 8,
                  border: '1px solid #2d3f5e', background: '#0d1b33', color: '#fff',
                  fontSize: 12, width: '100%', boxSizing: 'border-box',
                }} />
            </div>
          </div>
          <div style={{ flex: '0 1 150px', minWidth: 130 }}>
            <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: 1, color: '#64748b', marginBottom: 4 }}>
              TO
            </div>
            <div style={{ position: 'relative' }}>
              <Calendar size={12} color="#64748b" style={{ position: 'absolute', left: 8, top: 10 }} />
              <input
                type="date" value={to} onChange={e => setTo(e.target.value)}
                style={{
                  padding: '7px 10px 7px 26px', borderRadius: 8,
                  border: '1px solid #2d3f5e', background: '#0d1b33', color: '#fff',
                  fontSize: 12, width: '100%', boxSizing: 'border-box',
                }} />
            </div>
          </div>
          <div style={{ flex: '0 1 100px', minWidth: 80 }}>
            <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: 1, color: '#64748b', marginBottom: 4 }}>
              MAX ROWS
            </div>
            <select value={limit} onChange={e => setLimit(parseInt(e.target.value, 10))}
              style={{
                padding: '7px 10px', borderRadius: 8,
                border: '1px solid #2d3f5e', background: '#0d1b33', color: '#fff',
                fontSize: 12, width: '100%', boxSizing: 'border-box',
              }}>
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={200}>200</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div style={{ background: '#451a1a', color: '#f87171', padding: 12, borderRadius: 10, fontSize: 13, marginBottom: 12 }}>
          {error}
        </div>
      )}

      {loading && (
        <div style={{ color: '#64748b', padding: 20, textAlign: 'center', fontSize: 13 }}>Loading…</div>
      )}

      {!loading && rows.length === 0 && (
        <div style={{
          background: '#1a2744', padding: 24, border: '1px solid #2d3f5e',
          borderRadius: 12, textAlign: 'center', color: '#64748b', fontSize: 13,
        }}>
          No audit-log rows match these filters.
        </div>
      )}

      {!loading && rows.length > 0 && (
        <>
          <div style={{ fontSize: 11, color: '#64748b', marginBottom: 8 }}>
            Showing {rows.length} entr{rows.length === 1 ? 'y' : 'ies'}.
          </div>
          <div style={{ background: '#1a2744', borderRadius: 12, border: '1px solid #2d3f5e', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ background: '#0d1b33', textAlign: 'left' }}>
                  <th style={{ padding: '10px 12px', color: '#64748b', fontWeight: 600, letterSpacing: 1 }}>WHEN</th>
                  <th style={{ padding: '10px 12px', color: '#64748b', fontWeight: 600, letterSpacing: 1 }}>SEV</th>
                  <th style={{ padding: '10px 12px', color: '#64748b', fontWeight: 600, letterSpacing: 1 }}>ACTION</th>
                  <th style={{ padding: '10px 12px', color: '#64748b', fontWeight: 600, letterSpacing: 1 }}>ACTOR</th>
                  <th style={{ padding: '10px 12px', color: '#64748b', fontWeight: 600, letterSpacing: 1 }}>RESOURCE</th>
                  <th style={{ padding: '10px 12px', color: '#64748b', fontWeight: 600, letterSpacing: 1 }}>IP</th>
                  <th style={{ padding: '10px 12px', color: '#64748b', fontWeight: 600, letterSpacing: 1 }}>METADATA</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(r => {
                  const sev = severityColor(r.action);
                  return (
                    <tr key={r.id} style={{ borderTop: '1px solid #2d3f5e' }}>
                      <td style={{ padding: '10px 12px', color: '#94a3b8', whiteSpace: 'nowrap' }}>
                        {new Date(r.createdAt).toLocaleString()}
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <span style={{
                          background: sev.bg, color: sev.fg, padding: '2px 8px',
                          borderRadius: 10, fontSize: 10, fontWeight: 700, letterSpacing: 1,
                        }}>{sev.label}</span>
                      </td>
                      <td style={{ padding: '10px 12px', color: '#f1f5f9', fontFamily: 'monospace' }}>{r.action}</td>
                      <td style={{ padding: '10px 12px', color: '#94a3b8' }}>
                        {r.actorType}{r.userId ? ` #${r.userId}` : ''}{r.actorId ? ` (${r.actorId})` : ''}
                      </td>
                      <td style={{ padding: '10px 12px', color: '#94a3b8' }}>{r.resource || '—'}</td>
                      <td style={{ padding: '10px 12px', color: '#94a3b8', fontFamily: 'monospace' }}>{r.ip || '—'}</td>
                      <td style={{ padding: '10px 12px', color: '#94a3b8', fontFamily: 'monospace', maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {r.metadata && Object.keys(r.metadata).length > 0
                          ? Object.entries(r.metadata).slice(0, 3).map(([k, v]) =>
                              `${k}=${typeof v === 'string' ? v : JSON.stringify(v)}`).join(' · ')
                          : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
