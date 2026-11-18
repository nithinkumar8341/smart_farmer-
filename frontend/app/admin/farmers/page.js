'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminFarmers() {
  const router = useRouter();
  const [farmers, setFarmers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('sf_token');
    if (!token) { router.push('/login'); return; }
    const u = JSON.parse(localStorage.getItem('sf_user') || '{}');
    if (u.role !== 'ADMIN') { router.push('/login'); return; }

    fetch('http://localhost:5000/api/admin/farmers', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(r => r.json())
      .then(data => { setFarmers(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  async function verify(id) {
    const token = localStorage.getItem('sf_token');
    const res = await fetch(`http://localhost:5000/api/admin/farmers/${id}/verify`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.ok) {
      setFarmers(f => f.map(farmer => farmer.id === id ? { ...farmer, isVerified: true } : farmer));
    }
  }

  const filtered = farmers.filter(f =>
    f.name.toLowerCase().includes(search.toLowerCase()) ||
    (f.phone && f.phone.includes(search)) ||
    (f.district && f.district.toLowerCase().includes(search.toLowerCase()))
  );

  if (loading) return <main className="page"><div className="loading-center"><div className="spinner" /></div></main>;

  return (
    <main className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
        <div>
          <h1 style={{ margin: 0 }}>Farmer Management</h1>
          <p style={{ color: 'var(--muted)', marginTop: 6 }}>{farmers.length} farmers total · {farmers.filter(f => !f.isVerified).length} pending verification</p>
        </div>
        <input
          placeholder="Search by name, phone or district…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ padding: '10px 16px', border: '1.5px solid var(--border)', borderRadius: 10, fontSize: '0.9rem', minWidth: 260, outline: 'none' }}
        />
      </div>

      {farmers.filter(f => !f.isVerified).length > 0 && (
        <div className="alert alert-info" style={{ marginBottom: 24 }}>
          🔔 <strong>{farmers.filter(f => !f.isVerified).length}</strong> farmer{farmers.filter(f => !f.isVerified).length !== 1 ? 's' : ''} waiting for verification. Verify them to activate their listings.
        </div>
      )}

      <div style={{ overflowX: 'auto' }}>
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>District</th>
              <th>State</th>
              <th>Listings</th>
              <th>Status</th>
              <th>Joined</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={8} style={{ textAlign: 'center', color: 'var(--muted)', padding: 32 }}>No farmers found</td></tr>
            ) : filtered.map(f => (
              <tr key={f.id}>
                <td><strong>{f.name}</strong></td>
                <td style={{ fontFamily: 'monospace', fontSize: '0.9rem' }}>{f.phone}</td>
                <td>{f.district || '—'}</td>
                <td>{f.state || '—'}</td>
                <td>{f._count?.products || 0}</td>
                <td>
                  {f.isVerified
                    ? <span className="verified-badge">✓ Verified</span>
                    : <span className="badge badge-orange">Unverified</span>}
                </td>
                <td style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
                  {new Date(f.createdAt).toLocaleDateString('en-IN')}
                </td>
                <td>
                  {!f.isVerified && (
                    <button onClick={() => verify(f.id)} className="btn btn-primary" style={{ padding: '6px 16px', fontSize: '0.82rem' }}>
                      Verify
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}

