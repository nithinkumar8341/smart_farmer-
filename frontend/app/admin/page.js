'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState(null);
  const [flagged, setFlagged] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('sf_token');
    const userData = localStorage.getItem('sf_user');
    if (!token) { router.push('/login'); return; }
    try {
      const u = JSON.parse(userData);
      if (u.role !== 'ADMIN') { router.push('/login'); return; }
      setUser(u);
    } catch { router.push('/login'); return; }

    const headers = { Authorization: `Bearer ${token}` };
    Promise.all([
      fetch('http://localhost:5000/api/admin/stats', { headers }).then(r => r.json()),
      fetch('http://localhost:5000/api/admin/products/flagged', { headers }).then(r => r.json()),
    ]).then(([s, f]) => {
      setStats(s);
      setFlagged(Array.isArray(f) ? f : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  async function approveProduct(id) {
    const token = localStorage.getItem('sf_token');
    await fetch(`http://localhost:5000/api/admin/products/${id}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` }
    });
    setFlagged(f => f.filter(p => p.id !== id));
  }

  async function rejectProduct(id) {
    const token = localStorage.getItem('sf_token');
    await fetch(`http://localhost:5000/api/products/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status: 'ARCHIVED' })
    });
    setFlagged(f => f.filter(p => p.id !== id));
  }

  if (loading) return <main className="page"><div className="loading-center"><div className="spinner" /></div></main>;

  return (
    <main className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16, marginBottom: 32 }}>
        <div>
          <h1 style={{ margin: 0 }}>Admin Dashboard 🔧</h1>
          <p style={{ color: 'var(--muted)', marginTop: 6 }}>Welcome, {user?.name}</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Link href="/admin/farmers" className="btn btn-outline" style={{ textDecoration: 'none' }}>Manage Farmers</Link>
          <Link href="/admin/disputes" className="btn btn-outline" style={{ textDecoration: 'none' }}>Disputes</Link>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="dashboard-grid">
          <div className="stat-card">
            <div className="value">{stats.farmers}</div>
            <div className="label">Total Farmers</div>
          </div>
          <div className="stat-card">
            <div className="value">{stats.buyers}</div>
            <div className="label">Total Buyers</div>
          </div>
          <div className="stat-card">
            <div className="value">{stats.products}</div>
            <div className="label">Active Products</div>
          </div>
          <div className="stat-card">
            <div className="value">{stats.orders}</div>
            <div className="label">Total Orders</div>
          </div>
          <div className="stat-card">
            <div className="value" style={{ color: stats.openDisputes > 0 ? 'var(--orange)' : 'var(--green)' }}>
              {stats.openDisputes}
            </div>
            <div className="label">Open Disputes</div>
          </div>
          <div className="stat-card">
            <div className="value" style={{ color: stats.pendingVerifications > 0 ? 'var(--orange)' : 'var(--green)' }}>
              {stats.pendingVerifications}
            </div>
            <div className="label">Pending Verifications</div>
          </div>
        </div>
      )}

      {/* Listings to review */}
      <section className="section">
        <h2 style={{ marginBottom: 16 }}>
          Listings Awaiting Review
          {flagged.length > 0 && (
            <span className="badge badge-orange" style={{ marginLeft: 10, fontSize: '0.8rem' }}>{flagged.length}</span>
          )}
        </h2>
        {flagged.length === 0 ? (
          <div className="alert alert-success">✅ All caught up — no pending reviews!</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Farmer</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>AI Note</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {flagged.map(p => (
                  <tr key={p.id}>
                    <td><strong>{p.name}</strong></td>
                    <td>{p.farmer?.name}</td>
                    <td>{p.category}</td>
                    <td>₹{p.price}/{p.unit}</td>
                    <td>
                      <span className={`badge ${p.status === 'FLAGGED' ? 'badge-orange' : 'badge-gray'}`}>
                        {p.status}
                      </span>
                    </td>
                    <td style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>{p.aiQualityNote || '—'}</td>
                    <td style={{ display: 'flex', gap: 8 }}>
                      <button onClick={() => approveProduct(p.id)} className="btn btn-primary" style={{ padding: '6px 14px', fontSize: '0.82rem' }}>
                        ✓ Approve
                      </button>
                      <button onClick={() => rejectProduct(p.id)} style={{ padding: '6px 14px', fontSize: '0.82rem', background: 'transparent', border: '1.5px solid #dc2626', color: '#dc2626', borderRadius: 999, cursor: 'pointer', fontWeight: 700 }}>
                        ✕ Reject
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

