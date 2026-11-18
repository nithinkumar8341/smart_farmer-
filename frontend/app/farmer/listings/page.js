'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function FarmerListings() {
  const router = useRouter();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('sf_token');
    if (!token) { router.push('/login?role=FARMER'); return; }
    fetch('http://localhost:5000/api/products/my', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(data => { setListings(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const statusColor = {
    ACTIVE: 'badge-green',
    PENDING_REVIEW: 'badge-gray',
    FLAGGED: 'badge-orange',
    ARCHIVED: 'badge-gray',
    SOLD: 'badge-gray',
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1>My Listings</h1>
        <Link href="/farmer/new-listing" className="btn btn-primary" style={{ textDecoration: 'none' }}>
          + New Listing
        </Link>
      </div>

      {listings.length === 0 ? (
        <div className="empty-state">
          <div className="icon">🌱</div>
          <p>No listings yet. Start by listing your produce!</p>
          <Link
            href="/farmer/new-listing"
            className="btn btn-primary"
            style={{ textDecoration: 'none', display: 'inline-block', marginTop: 16 }}
          >
            List Your First Product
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
                <th>Market Rate</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {listings.map(l => (
                <tr key={l.id}>
                  <td><strong>{l.name}</strong></td>
                  <td>{l.category}</td>
                  <td>₹{l.price}/{l.unit}</td>
                  <td>{l.quantityAvailable} {l.unit}</td>
                  <td>
                    {l.suggestedPriceMin
                      ? `₹${l.suggestedPriceMin}–₹${l.suggestedPriceMax}/kg`
                      : '—'}
                  </td>
                  <td>
                    <span className={`badge ${statusColor[l.status] || 'badge-gray'}`}>
                      {l.status}
                    </span>
                  </td>
                  <td>{new Date(l.createdAt).toLocaleDateString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
