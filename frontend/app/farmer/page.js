'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function FarmerDashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [listings, setListings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('sf_token');
    const userData = localStorage.getItem('sf_user');
    if (!token) { router.push('/login?role=FARMER'); return; }
    let u;
    try {
      u = JSON.parse(userData);
      if (u.role !== 'FARMER') { router.push('/login'); return; }
      setUser(u);
    } catch {
      router.push('/login');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    Promise.all([
      fetch('http://localhost:5000/api/products/my', { headers }).then(r => r.json()),
      fetch('http://localhost:5000/api/orders', { headers }).then(r => r.json()),
    ])
      .then(([prods, ords]) => {
        setListings(Array.isArray(prods) ? prods : []);
        setOrders(Array.isArray(ords) ? ords : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <main className="page">
        <div className="loading-center"><div className="spinner" /></div>
      </main>
    );
  }

  const active = listings.filter(l => l.status === 'ACTIVE').length;
  const pending = listings.filter(l => l.status === 'PENDING_REVIEW').length;
  const totalEarned = orders.reduce((s, o) => s + (o.priceAtOrder * o.quantity || 0), 0);

  return (
    <main className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32 }}>
        <div>
          <h1 style={{ margin: 0 }}>Welcome, {user?.name} 🌾</h1>
          <p style={{ color: 'var(--muted)', marginTop: 6 }}>
            {user?.district} ·{' '}
            {user?.isVerified
              ? <span className="verified-badge">✓ Verified Farmer</span>
              : <span className="badge badge-orange">Pending Verification</span>
            }
          </p>
        </div>
        <Link href="/farmer/new-listing" className="btn btn-primary" style={{ textDecoration: 'none' }}>
          + List Produce
        </Link>
      </div>

      {!user?.isVerified && (
        <div className="alert alert-info">
          🔍 Your account is pending verification by a field agent. Your listings will go live once verified.
        </div>
      )}

      <div className="dashboard-grid">
        <div className="stat-card">
          <div className="value">{active}</div>
          <div className="label">Active Listings</div>
        </div>
        <div className="stat-card">
          <div className="value">{pending}</div>
          <div className="label">Pending Review</div>
        </div>
        <div className="stat-card">
          <div className="value">{orders.length}</div>
          <div className="label">Total Orders</div>
        </div>
        <div className="stat-card">
          <div className="value">₹{totalEarned.toFixed(0)}</div>
          <div className="label">Total Earned</div>
        </div>
      </div>

      <section className="section">
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
          <h2 style={{ margin: 0 }}>My Listings</h2>
          <Link href="/farmer/listings" style={{ color: 'var(--green)', fontWeight: 700, textDecoration: 'none' }}>
            See all
          </Link>
        </div>
        {listings.length === 0 ? (
          <div className="empty-state">
            <div className="icon">🥬</div>
            <p>You haven&apos;t listed any produce yet.</p>
            <Link
              href="/farmer/new-listing"
              className="btn btn-primary"
              style={{ textDecoration: 'none', display: 'inline-block', marginTop: 16 }}
            >
              List your first product
            </Link>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {listings.slice(0, 5).map(l => (
                  <tr key={l.id}>
                    <td><strong>{l.name}</strong></td>
                    <td>{l.category}</td>
                    <td>₹{l.price}/{l.unit}</td>
                    <td>{l.quantityAvailable} {l.unit}</td>
                    <td>
                      <span className={`badge ${l.status === 'ACTIVE' ? 'badge-green' : l.status === 'FLAGGED' ? 'badge-orange' : 'badge-gray'}`}>
                        {l.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="section">
        <h2 style={{ marginBottom: 16 }}>Recent Orders for My Produce</h2>
        {orders.length === 0 ? (
          <div className="empty-state">
            <div className="icon">📦</div>
            <p>No orders yet.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Qty</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 5).map(o => (
                  <tr key={o.id}>
                    <td>{o.product?.name}</td>
                    <td>{o.quantity} {o.product?.unit}</td>
                    <td>₹{(o.priceAtOrder * o.quantity).toFixed(0)}</td>
                    <td><span className="badge badge-green">{o.status}</span></td>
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
