// AdminServiceHealth — real service health overview backed by
// /admin/services-health (Account Service polls each /health internally).
//
// Replaces the Wave-7 leftover "hardcoded HEALTHY" pills on Admin Overview.

import { useEffect, useState, useCallback } from 'react';
import { Heart, RefreshCw } from 'lucide-react';
import client from './api/client';

interface ServiceHealth {
  id: string;
  url: string;
  status: 'healthy' | 'unhealthy' | 'unreachable';
  httpStatus?: number;
  elapsedMs: number;
  body?: any;
  error?: string;
  checkedAt: string;
}

export function AdminServiceHealth() {
  const [services, setServices] = useState<ServiceHealth[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await client.get('/admin/services-health');
      setServices(data?.services || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to poll services');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
  }, [load]);

  const healthy = services.filter(s => s.status === 'healthy').length;
  const unhealthy = services.length - healthy;

  return (
    <div style={{ background: '#1a2744', borderRadius: 16, padding: 20, border: '1px solid #2d3f5e' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <h3 style={{ color: '#f1f5f9', fontSize: 16, fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Heart size={18} color={unhealthy === 0 ? '#10b981' : '#f59e0b'} /> Service Health
        </h3>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {!loading && (
            <span style={{ color: unhealthy === 0 ? '#34d399' : '#fbbf24', fontSize: 12 }}>
              {healthy}/{services.length} healthy
            </span>
          )}
          <button onClick={load} style={{
            padding: '6px 10px', background: '#1e3a5f', color: '#3b82f6', border: 'none', borderRadius: 6,
            fontSize: 11, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4,
          }}>
            <RefreshCw size={11} /> Refresh
          </button>
        </div>
      </div>

      {error && <div style={{ background: '#451a1a', color: '#f87171', padding: 10, borderRadius: 8, marginBottom: 12, fontSize: 13 }}>{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
        {services.map(s => {
          const color = s.status === 'healthy' ? '#34d399' : s.status === 'unhealthy' ? '#fbbf24' : '#f87171';
          const bg = s.status === 'healthy' ? '#064e3b' : s.status === 'unhealthy' ? '#3f2e0a' : '#451a1a';
          return (
            <div key={s.id} style={{
              padding: 12, background: '#0f2340', border: '1px solid #2d3f5e', borderRadius: 10,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <div style={{ width: 8, height: 8, borderRadius: 4, background: color }} />
                <div style={{ color: '#f1f5f9', fontSize: 13, fontWeight: 700, flex: 1 }}>{s.id}</div>
                <span style={{
                  fontSize: 10, padding: '1px 6px', borderRadius: 4, fontWeight: 700,
                  background: bg, color,
                }}>{s.status.toUpperCase()}</span>
              </div>
              <div style={{ color: '#94a3b8', fontSize: 11 }}>
                {s.elapsedMs}ms · {s.httpStatus ?? '-'}
              </div>
              {s.error && (
                <div style={{ color: '#f87171', fontSize: 11, marginTop: 4, fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={s.error}>
                  {s.error}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!loading && services.length === 0 && !error && (
        <div style={{ color: '#475569', fontSize: 13, textAlign: 'center', padding: 16 }}>
          No services to display.
        </div>
      )}
    </div>
  );
}
