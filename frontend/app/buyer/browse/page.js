'use client';
import { useEffect, useState } from 'react';
import ProductCard from '../../components/ProductCard';

const CATEGORIES = ['All', 'Vegetables', 'Fruits', 'Grains', 'Pulses', 'Dairy', 'Spices', 'Other'];

export default function BrowsePage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [cart, setCart] = useState([]);
  const [added, setAdded] = useState(null);

  useEffect(() => {
    try { setCart(JSON.parse(localStorage.getItem('sf_cart') || '[]')); } catch {}
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category !== 'All') params.set('category', category);
    if (search) params.set('search', search);
    if (verifiedOnly) params.set('verified', 'true');
    fetch(`http://localhost:5000/api/products?${params}`)
      .then(r => r.json())
      .then(d => { setProducts(d.products || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [category, verifiedOnly]);

  function addToCart(product) {
    const newCart = [...cart];
    const idx = newCart.findIndex(i => i.productId === product.id);
    if (idx >= 0) { newCart[idx].quantity += 1; } else { newCart.push({ productId: product.id, quantity: 1, product }); }
    setCart(newCart);
    localStorage.setItem('sf_cart', JSON.stringify(newCart));
    setAdded(product.id);
    setTimeout(() => setAdded(null), 1500);
  }

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);

  return (
    <main className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
        <div>
          <h1 style={{ margin: 0 }}>Browse Fresh Produce 🥬</h1>
          <p style={{ color: 'var(--muted)', marginTop: 6 }}>Directly from verified local farmers</p>
        </div>
        {cartCount > 0 && (
          <a href="/buyer/cart" className="btn btn-primary" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 8 }}>
            🛒 Cart · {cartCount} item{cartCount !== 1 ? 's' : ''}
          </a>
        )}
      </div>

      {/* Search & filters */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 20, alignItems: 'center' }}>
        <input
          placeholder="Search produce…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && (() => { setLoading(true); fetch(`http://localhost:5000/api/products?search=${encodeURIComponent(search)}${category !== 'All' ? `&category=${category}` : ''}`).then(r=>r.json()).then(d=>{setProducts(d.products||[]);setLoading(false);}).catch(()=>setLoading(false)); })()}
          style={{ padding: '10px 16px', border: '1.5px solid var(--border)', borderRadius: 10, fontSize: '0.95rem', minWidth: 220, outline: 'none' }}
        />
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem', color: 'var(--text)' }}>
          <input type="checkbox" checked={verifiedOnly} onChange={e => setVerifiedOnly(e.target.checked)} />
          Verified farmers only
        </label>
        <span style={{ marginLeft: 'auto', color: 'var(--muted)', fontSize: '0.9rem' }}>
          {products.length} product{products.length !== 1 ? 's' : ''} found
        </span>
      </div>

      {/* Category tabs */}
      <div className="tab-bar" style={{ overflowX: 'auto', flexWrap: 'nowrap' }}>
        {CATEGORIES.map(c => (
          <button key={c} className={`tab ${category === c ? 'active' : ''}`} onClick={() => setCategory(c)}>{c}</button>
        ))}
      </div>

      {/* Products grid */}
      {loading ? (
        <div className="loading-center"><div className="spinner" /></div>
      ) : products.length === 0 ? (
        <div className="empty-state">
          <div className="icon">🔍</div>
          <p>No products found matching your filters.</p>
          <button onClick={() => { setCategory('All'); setSearch(''); setVerifiedOnly(false); }} className="btn btn-outline" style={{ marginTop: 16 }}>
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid-3">
          {products.map(p => (
            <div key={p.id} style={{ display: 'flex', flexDirection: 'column' }}>
              <ProductCard product={p} />
              <div style={{ padding: '0 18px 18px', marginTop: -4 }}>
                <button
                  onClick={() => addToCart(p)}
                  className={`btn ${added === p.id ? 'btn-outline' : 'btn-primary'}`}
                  style={{ width: '100%', transition: 'all 0.3s' }}
                >
                  {added === p.id ? '✓ Added!' : '+ Add to Cart'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

