'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const STATUS_COLORS = {
  OPEN: 'badge-orange',
  INVESTIGATING: 'badge-gray',
  RESOLVED: 'badge-green',
  CLOSED: 'badge-gray'
};

export default function AdminDisputes() {
  const router = useRouter();
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('OPEN');
  const [resolutionText, setResolutionText] = useState({});

  useEffect(() => {
    const token = localStorage.getItem('sf_token');
    if (!token) { router.push('/login'); return; }
    const u = JSON.parse(localStorage.getItem('sf_user') || '{}');
    if (u.role !== 'ADMIN') { router.push('/login'); return; }

    fetch('http://localhost:5000/api/disputes', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(r => r.json())
      .then(data => { setDisputes(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  async function updateDispute(id, status, resolution) {
    const token = localStorage.getItem('sf_token');
    const res = await fetch(`http://localhost:5000/api/disputes/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status, resolution })
    });
    if (res.ok) {
      setDisputes(d => d.map(dis => dis.id === id ? { ...dis, status, resolution } : dis));
    }
  }

  const filtered = filter === 'ALL' ? disputes : disputes.filter(d => d.status === filter);

  if (loading) return <main className="page"><div className="loading-center"><div className="spinner" /></div></main>;

  return (
    <main className="page">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ margin: 0 }}>Dispute Management</h1>
        <p style={{ color: 'var(--muted)', marginTop: 6 }}>
          {disputes.filter(d => d.status === 'OPEN').length} open · {disputes.filter(d => d.status === 'RESOLVED').length} resolved
        </p>
      </div>

      {/* Filter tabs */}
      <div className="tab-bar">
        {['OPEN', 'INVESTIGATING', 'RESOLVED', 'ALL'].map(s => (
          <button key={s} className={`tab ${filter === s ? 'active' : ''}`} onClick={() => setFilter(s)}>{s}</button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="alert alert-success">✅ No {filter === 'ALL' ? '' : filter.toLowerCase()} disputes!</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {filtered.map(d => (
            <div key={d.id} className="card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <span style={{ fontWeight: 800, fontSize: '0.95rem' }}>Dispute #{d.id}</span>
                  <span style={{ color: 'var(--muted)', marginLeft: 10, fontSize: '0.85rem' }}>Order #{d.orderId}</span>
                </div>
                <span className={`badge ${STATUS_COLORS[d.status] || 'badge-gray'}`}>{d.status}</span>
              </div>

              <div style={{ marginBottom: 10, fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--muted)' }}>Raised by: </span>
                <strong>{d.raisedBy?.name}</strong>
                <span style={{ color: 'var(--muted)' }}> · {d.raisedBy?.phone}</span>
              </div>

              <div style={{ background: 'var(--bg)', borderRadius: 10, padding: '12px 16px', marginBottom: 12 }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>Reason</div>
                <p style={{ margin: 0, fontSize: '0.9rem' }}>{d.reason}</p>
              </div>

              {d.evidence && (
                <div style={{ marginBottom: 12, fontSize: '0.85rem' }}>
                  <span style={{ color: 'var(--muted)' }}>Evidence: </span>{d.evidence}
                </div>
              )}

              {d.resolution && (
                <div className="alert alert-success" style={{ marginBottom: 12 }}>
                  <strong>Resolution:</strong> {d.resolution}
                </div>
              )}

              <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginBottom: 12 }}>
                {new Date(d.createdAt).toLocaleString('en-IN')}
              </div>

              {d.status === 'OPEN' && (
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    onClick={() => updateDispute(d.id, 'INVESTIGATING', null)}
                    className="btn btn-outline"
                    style={{ padding: '8px 18px', fontSize: '0.85rem' }}
                  >
                    Mark Investigating
                  </button>
                  <button
                    onClick={() => {
                      const r = prompt('Enter resolution note for this dispute:');
                      if (r) updateDispute(d.id, 'RESOLVED', r);
                    }}
                    className="btn btn-primary"
                    style={{ padding: '8px 18px', fontSize: '0.85rem' }}
                  >
                    ✓ Resolve
                  </button>
                </div>
              )}
              {d.status === 'INVESTIGATING' && (
                <button
                  onClick={() => {
                    const r = prompt('Enter resolution note:');
                    if (r) updateDispute(d.id, 'RESOLVED', r);
                  }}
                  className="btn btn-primary"
                  style={{ padding: '8px 18px', fontSize: '0.85rem' }}
                >
                  ✓ Resolve Dispute
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

