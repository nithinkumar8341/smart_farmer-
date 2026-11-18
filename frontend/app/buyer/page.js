'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function BuyerDashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('sf_token');
    const userData = localStorage.getItem('sf_user');
    if (!token) { router.push('/login'); return; }
    try { setUser(JSON.parse(userData)); } catch { router.push('/login'); return; }

    fetch('http://localhost:5000/api/orders', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(data => { setOrders(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const statusColor = {
    PLACED: 'badge-gray',
    CONFIRMED: 'badge-green',
    IN_TRANSIT: 'badge-orange',
    DELIVERED: 'badge-green',
    CANCELLED: 'badge-gray',
    DISPUTED: 'badge-orange',
  };

  if (loading) {
    return (
      <main className="page">
        <div className="loading-center"><div className="spinner" /></div>
      </main>
    );
  }

  return (
    <main className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32 }}>
        <div>
          <h1 style={{ margin: 0 }}>Welcome, {user?.name} 🛒</h1>
          <p style={{ color: 'var(--muted)', marginTop: 6 }}>{user?.district}</p>
        </div>
        <Link href="/buyer/browse" className="btn btn-primary" style={{ textDecoration: 'none' }}>
          Browse Produce
        </Link>
      </div>

      <div className="dashboard-grid">
        <div className="stat-card">
          <div className="value">{orders.length}</div>
          <div className="label">Total Orders</div>
        </div>
        <div className="stat-card">
          <div className="value">{orders.filter(o => o.status === 'DELIVERED').length}</div>
          <div className="label">Delivered</div>
        </div>
        <div className="stat-card">
          <div className="value">{orders.filter(o => o.status === 'IN_TRANSIT').length}</div>
          <div className="label">In Transit</div>
        </div>
        <div className="stat-card">
          <div className="value">₹{orders.reduce((s, o) => s + (o.totalAmount || 0), 0).toFixed(0)}</div>
          <div className="label">Total Spent</div>
        </div>
      </div>

      <section className="section">
        <h2 style={{ marginBottom: 16 }}>My Orders</h2>
        {orders.length === 0 ? (
          <div className="empty-state">
            <div className="icon">📦</div>
            <p>No orders yet.</p>
            <Link
              href="/buyer/browse"
              className="btn btn-primary"
              style={{ textDecoration: 'none', display: 'inline-block', marginTop: 16 }}
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o.id}>
                    <td><strong>#{o.id}</strong></td>
                    <td>{o.items?.length || 0} item(s)</td>
                    <td>₹{o.totalAmount?.toFixed(0)}</td>
                    <td>
                      <span className={`badge ${statusColor[o.status] || 'badge-gray'}`}>
                        {o.status}
                      </span>
                    </td>
                    <td>{new Date(o.createdAt).toLocaleDateString('en-IN')}</td>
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
