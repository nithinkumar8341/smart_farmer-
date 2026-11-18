'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function CartPage() {
  const router = useRouter();
  const [cart, setCart] = useState([]);
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    try { setCart(JSON.parse(localStorage.getItem('sf_cart') || '[]')); } catch {}
  }, []);

  function updateQty(productId, delta) {
    const newCart = cart
      .map(i => i.productId === productId ? { ...i, quantity: Math.max(0, i.quantity + delta) } : i)
      .filter(i => i.quantity > 0);
    setCart(newCart);
    localStorage.setItem('sf_cart', JSON.stringify(newCart));
  }

  function remove(productId) {
    const newCart = cart.filter(i => i.productId !== productId);
    setCart(newCart);
    localStorage.setItem('sf_cart', JSON.stringify(newCart));
  }

  const total = cart.reduce((s, i) => s + (i.product?.price || 0) * i.quantity, 0);

  // Group by farmer for display
  const byFarmer = cart.reduce((acc, item) => {
    const fName = item.product?.farmer?.name || 'Unknown Farmer';
    if (!acc[fName]) acc[fName] = [];
    acc[fName].push(item);
    return acc;
  }, {});

  async function checkout(e) {
    e.preventDefault();
    setLoading(true); setError('');
    const token = localStorage.getItem('sf_token');
    if (!token) { router.push('/login'); return; }
    try {
      const res = await fetch('http://localhost:5000/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          items: cart.map(i => ({ productId: i.productId, quantity: i.quantity })),
          deliveryAddress: address
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Order failed');
      localStorage.removeItem('sf_cart');
      setSuccess(true);
      setTimeout(() => router.push('/buyer'), 2500);
    } catch (err) { setError(err.message); }
    setLoading(false);
  }

  if (success) {
    return (
      <main className="page">
        <div style={{ textAlign: 'center', padding: '80px 20px' }}>
          <div style={{ fontSize: '4rem', marginBottom: 20 }}>🎉</div>
          <h2>Order Placed Successfully!</h2>
          <p style={{ color: 'var(--muted)' }}>Redirecting to your dashboard…</p>
        </div>
      </main>
    );
  }

  return (
    <main className="page">
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 32 }}>
        <a href="/buyer/browse" style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '0.9rem' }}>← Back to browse</a>
        <h1 style={{ margin: 0 }}>Your Cart 🛒</h1>
      </div>

      {cart.length === 0 ? (
        <div className="empty-state">
          <div className="icon">🛒</div>
          <p>Your cart is empty.</p>
          <a href="/buyer/browse" className="btn btn-primary" style={{ textDecoration: 'none', display: 'inline-block', marginTop: 16 }}>
            Browse Produce
          </a>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr min(340px, 100%)', gap: 32, alignItems: 'start' }}>
          {/* Cart items */}
          <div>
            {Object.entries(byFarmer).map(([farmerName, items]) => (
              <div key={farmerName} style={{ marginBottom: 24 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    From {farmerName}
                  </span>
                  {items[0].product?.farmer?.isVerified && <span className="verified-badge">✓ Verified</span>}
                </div>
                {items.map(item => {
                  const imgs = (() => { try { return JSON.parse(item.product?.imageUrls || '[]'); } catch { return []; } })();
                  return (
                    <div key={item.productId} className="card" style={{ display: 'flex', gap: 16, padding: 16, marginBottom: 10 }}>
                      {imgs[0] && <img src={imgs[0]} alt={item.product?.name} style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 10, flexShrink: 0 }} />}
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <div>
                            <h3 style={{ margin: '0 0 4px', fontSize: '1rem' }}>{item.product?.name}</h3>
                            <p style={{ color: 'var(--muted)', margin: 0, fontSize: '0.85rem' }}>₹{item.product?.price}/{item.product?.unit}</p>
                          </div>
                          <button onClick={() => remove(item.productId)} style={{ background: 'transparent', border: 0, color: '#dc2626', cursor: 'pointer', fontSize: '0.8rem', padding: '4px 8px' }}>Remove</button>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 12 }}>
                          <button onClick={() => updateQty(item.productId, -1)} style={{ width: 32, height: 32, borderRadius: '50%', border: '1.5px solid var(--border)', background: 'white', cursor: 'pointer', fontSize: '1.1rem', lineHeight: 1 }}>−</button>
                          <span style={{ fontWeight: 700, minWidth: 24, textAlign: 'center' }}>{item.quantity}</span>
                          <button onClick={() => updateQty(item.productId, 1)} style={{ width: 32, height: 32, borderRadius: '50%', border: '1.5px solid var(--border)', background: 'white', cursor: 'pointer', fontSize: '1.1rem', lineHeight: 1 }}>+</button>
                          <span style={{ marginLeft: 'auto', fontWeight: 700, fontSize: '1rem' }}>₹{((item.product?.price || 0) * item.quantity).toFixed(0)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Order summary */}
          <div className="card" style={{ padding: 24, position: 'sticky', top: 80 }}>
            <h2 style={{ margin: '0 0 20px', fontSize: '1.2rem' }}>Order Summary</h2>
            {cart.map(i => (
              <div key={i.productId} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.88rem' }}>
                <span style={{ color: 'var(--muted)' }}>{i.product?.name} × {i.quantity}</span>
                <span>₹{((i.product?.price || 0) * i.quantity).toFixed(0)}</span>
              </div>
            ))}
            <div style={{ borderTop: '1px solid var(--border)', margin: '16px 0', paddingTop: 16, display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '1.1rem' }}>
              <span>Total</span>
              <span style={{ color: 'var(--green)' }}>₹{total.toFixed(0)}</span>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            <form onSubmit={checkout}>
              <div className="form-group">
                <label>Delivery Address *</label>
                <textarea
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  placeholder="House/flat no., street, area, city, pin code"
                  required
                  style={{ minHeight: 90 }}
                />
              </div>
              <button className="btn btn-primary" style={{ width: '100%', fontSize: '1rem', padding: 14 }} disabled={loading}>
                {loading ? 'Placing Order…' : `Place Order · ₹${total.toFixed(0)}`}
              </button>
            </form>

            <div style={{ marginTop: 16, fontSize: '0.78rem', color: 'var(--muted)', textAlign: 'center', lineHeight: 1.6 }}>
              🛡️ All orders are covered by our refund guarantee.<br />
              Payment collected on delivery.
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

