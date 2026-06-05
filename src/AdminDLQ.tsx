// AdminDLQ — surface for triaging provisioning DLQ rows.
//
// Reads /admin/dlq (gateway → Account Service). Operators can mark rows
// resolved with a freeform note. The actual replay is still manual (RabbitMQ
// management UI) — automating it is a v1.1 task (launch-checklist.md "Admin
// retry endpoint").

import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';
import client from './api/client';

interface DLQRow {
  id: number;
  jobId: number;
  lastError: string;
  failedAt: string;
  notifiedAt: string | null;
  manualRetryAt: string | null;
  resolvedAt: string | null;
  resolvedBy: string | null;
  resolution: string | null;
  job: {
    id: number;
    merchantTransId: string;
    userId: number;
    resellerId: number | null;
    product: string;
    plan: string;
    domain: string | null;
    state: string;
    reason: string | null;
    attempts: number;
    lastError: string | null;
    startedAt: string | null;
    finishedAt: string | null;
  };
}

export function AdminDLQ() {
  const [rows, setRows] = useState<DLQRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showResolved, setShowResolved] = useState(false);
  const [resolvingId, setResolvingId] = useState<number | null>(null);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const { data } = await client.get(`/admin/dlq${showResolved ? '?includeResolved=1' : ''}`);
      setRows(data?.dlq || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load DLQ');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [showResolved]);

  async function resolve(id: number) {
    const resolution = prompt('What did you do to resolve this? (will be stored on the DLQ row)');
    if (resolution === null) return;
    setResolvingId(id);
    try {
      await client.post(`/admin/dlq/${id}/resolve`, { resolution });
      await load();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to resolve');
    } finally {
      setResolvingId(null);
    }
  }

  const open = rows.filter(r => !r.resolvedAt);
  const resolved = rows.filter(r => r.resolvedAt);

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: '#f1f5f9', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertTriangle size={22} color="#f59e0b" /> Provisioning DLQ
        </h1>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <label style={{ color: '#94a3b8', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
            <input type="checkbox" checked={showResolved} onChange={e => setShowResolved(e.target.checked)} />
            Include resolved
          </label>
          <button onClick={load} style={{
            padding: '8px 14px', background: '#1e3a5f', color: '#3b82f6', border: 'none', borderRadius: 8,
            fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4,
          }}>
            <RefreshCw size={12} /> Refresh
          </button>
        </div>
      </div>

      {error && <div style={{ background: '#451a1a', color: '#f87171', padding: 10, borderRadius: 8, marginBottom: 12, fontSize: 13 }}>{error}</div>}

      {loading && <div style={{ color: '#94a3b8', fontSize: 14 }}>Loading…</div>}

      {!loading && open.length === 0 && (
        <div style={{ background: '#064e3b', color: '#34d399', padding: 16, borderRadius: 10, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <CheckCircle2 size={18} /> No open DLQ rows. All paid provisioning is either succeeded or in flight.
        </div>
      )}

      {open.length > 0 && (
        <div style={{ background: '#1a2744', borderRadius: 12, border: '1px solid #2d3f5e', overflow: 'auto', marginBottom: 24 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 800 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #2d3f5e' }}>
                <Th>Failed at</Th>
                <Th>Product</Th>
                <Th>Domain</Th>
                <Th>User</Th>
                <Th>Attempts</Th>
                <Th>Last error</Th>
                <Th>Action</Th>
              </tr>
            </thead>
            <tbody>
              {open.map(r => (
                <tr key={r.id} style={{ borderBottom: '1px solid #1e293b' }}>
                  <Td>{new Date(r.failedAt).toLocaleString()}</Td>
                  <Td>{r.job.product}</Td>
                  <Td>{r.job.domain || '—'}</Td>
                  <Td>{r.job.userId}{r.job.resellerId ? ` (R${r.job.resellerId})` : ''}</Td>
                  <Td>{r.job.attempts}</Td>
                  <Td style={{ color: '#f87171', fontSize: 12, maxWidth: 320, whiteSpace: 'normal', wordBreak: 'break-word' }}>
                    {r.lastError}
                  </Td>
                  <Td>
                    <button
                      onClick={() => resolve(r.id)}
                      disabled={resolvingId === r.id}
                      style={{
                        padding: '6px 12px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: 6,
                        fontSize: 12, fontWeight: 600, cursor: 'pointer',
                      }}>
                      {resolvingId === r.id ? 'Saving…' : 'Mark resolved'}
                    </button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showResolved && resolved.length > 0 && (
        <>
          <h2 style={{ color: '#94a3b8', fontSize: 13, fontWeight: 700, letterSpacing: 1, margin: '24px 0 8px' }}>RECENTLY RESOLVED</h2>
          <div style={{ background: '#1a2744', borderRadius: 12, border: '1px solid #2d3f5e', overflow: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 700 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #2d3f5e' }}>
                  <Th>Resolved at</Th>
                  <Th>By</Th>
                  <Th>Product · Domain</Th>
                  <Th>Resolution note</Th>
                </tr>
              </thead>
              <tbody>
                {resolved.map(r => (
                  <tr key={r.id} style={{ borderBottom: '1px solid #1e293b' }}>
                    <Td>{r.resolvedAt && new Date(r.resolvedAt).toLocaleString()}</Td>
                    <Td>{r.resolvedBy || '—'}</Td>
                    <Td>{r.job.product} · {r.job.domain || '—'}</Td>
                    <Td style={{ color: '#94a3b8', fontSize: 12, maxWidth: 360, whiteSpace: 'normal', wordBreak: 'break-word' }}>
                      {r.resolution || '(no note)'}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th style={{
      textAlign: 'left', padding: 10,
      color: '#64748b', fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap',
    }}>{children}</th>
  );
}

function Td({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <td style={{
      padding: 10, color: '#f1f5f9', fontSize: 13, whiteSpace: 'nowrap',
      ...style,
    }}>{children}</td>
  );
}
