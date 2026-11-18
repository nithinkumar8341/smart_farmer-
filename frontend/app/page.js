'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import ProductCard from './components/ProductCard';

export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('http://localhost:5000/api/products?limit=6')
      .then(r => r.json())
      .then(d => { setProducts(d.products || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  return (
    <main className="page">

      {/* Hero */}
      <section className="hero" style={{ marginBottom: 52 }}>
        <div className="hero-content">
          <h1>Farm Fresh,<br />Straight to You</h1>
          <p>Buy directly from verified local farmers — no middlemen, fair prices, fresher produce every day.</p>
          <div className="hero-cta">
            <Link href="/buyer/browse" className="btn btn-primary btn-lg" style={{ textDecoration: 'none' }}>
              &#128722; Browse Produce
            </Link>
            <Link href="/login?role=FARMER" className="btn btn-secondary btn-lg" style={{ textDecoration: 'none' }}>
              &#127807; Sell as Farmer
            </Link>
          </div>
        </div>
      </section>

      {/* Trust signals */}
      <section className="section">
        <div className="grid-4">
          {[
            { icon: '&#10003;', emoji: '&#9989;', title: 'Verified Farmers', desc: 'Every farmer is verified in-person by a trusted field agent', color: '#e8f5ee' },
            { icon: '$', emoji: '&#128202;', title: 'Fair Market Prices', desc: 'Prices aligned with daily government Agmarknet data', color: '#e8f5ee' },
            { icon: '*', emoji: '&#11088;', title: 'Buyer Reviews', desc: 'Ratings on freshness, quality, packaging & timeliness', color: '#e8f5ee' },
            { icon: '!', emoji: '&#128737;&#65039;', title: 'Refund Guarantee', desc: 'Full protection on every order placed through the app', color: '#e8f5ee' },
          ].map(t => (
            <div key={t.title} className="card" style={{ padding: '24px 20px', textAlign: 'center', border: 'none', background: t.color }}>
              <div style={{ fontSize: '2.2rem', marginBottom: 12 }} dangerouslySetInnerHTML={{ __html: t.emoji }} />
              <h3 style={{ fontSize: '0.95rem', fontWeight: 800, marginBottom: 6, color: 'var(--text)' }}>{t.title}</h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--muted)', lineHeight: 1.6, margin: 0 }}>{t.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="section">
        <div className="section-header">
          <h2 className="section-title">Fresh from the Farm</h2>
          <Link href="/buyer/browse" className="btn btn-outline btn-sm" style={{ textDecoration: 'none' }}>
            View all &#8594;
          </Link>
        </div>
        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">&#127807;</div>
            <h3>No products yet</h3>
            <p>Be the first farmer to list your produce!</p>
            <Link href="/login?role=FARMER" className="btn btn-primary" style={{ textDecoration: 'none' }}>
              Start Selling
            </Link>
          </div>
        ) : (
          <div className="grid-3">
            {products.map(p => <ProductCard key={p.id} product={p} showButton />)}
          </div>
        )}
      </section>

      {/* How it works */}
      <section className="section">
        <h2 className="section-title">How It Works</h2>
        <div className="grid-2">
          {[
            { step: '1', title: 'Farmer lists produce', desc: 'Upload a photo and describe your crop. AI checks quality automatically. Suggested price comes from real daily market data.', icon: '&#127807;' },
            { step: '2', title: 'Buyer browses & orders', desc: 'Filter by location, category and verified farmers. Add items from multiple farms into one cart and checkout once.', icon: '&#128722;' },
            { step: '3', title: 'Field agent delivers', desc: 'A trusted local agent consolidates orders and delivers. Transparent commission shown to both farmer and buyer.', icon: '&#128666;' },
            { step: '4', title: 'Rate your experience', desc: 'After delivery, buyers rate each farmer on freshness, quality, packaging and timeliness — building real trust.', icon: '&#11088;' },
          ].map(s => (
            <div key={s.step} style={{ display: 'flex', gap: 20, padding: '24px 24px', background: 'white', borderRadius: 'var(--radius)', border: '1px solid var(--border)', boxShadow: '0 2px 10px var(--shadow)' }}>
              <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--green)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '1.1rem', flexShrink: 0 }}>
                {s.step}
              </div>
              <div>
                <h4 style={{ margin: '0 0 8px', fontWeight: 700, fontSize: '1rem' }}>{s.title}</h4>
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--muted)', lineHeight: 1.7 }}>{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Banner */}
      <section style={{ background: 'linear-gradient(135deg, var(--green) 0%, var(--green-dark) 100%)', borderRadius: 'var(--radius)', padding: '48px 40px', textAlign: 'center', marginBottom: 24 }}>
        <h2 style={{ color: 'white', fontSize: '1.8rem', fontWeight: 900, marginBottom: 12 }}>Are you a farmer?</h2>
        <p style={{ color: 'rgba(255,255,255,0.82)', marginBottom: 28, fontSize: '1rem' }}>
          Join hundreds of farmers already selling directly to buyers near you.
        </p>
        <Link href="/login?role=FARMER" className="btn btn-secondary btn-lg" style={{ textDecoration: 'none' }}>
          Register as Farmer &#8594;
        </Link>
      </section>

    </main>
  );
}
