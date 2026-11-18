'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const CATEGORIES = ['Vegetables', 'Fruits', 'Grains', 'Pulses', 'Dairy', 'Spices', 'Other'];
const UNITS = ['kg', 'gram', 'litre', 'dozen', 'piece', 'quintal', 'bundle'];

export default function NewListing() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '',
    category: 'Vegetables',
    description: '',
    price: '',
    unit: 'kg',
    quantityAvailable: '',
  });
  const [marketRate, setMarketRate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function set(k, v) { setForm(f => ({ ...f, [k]: v })); }

  // Fetch market rate suggestion when crop name changes
  useEffect(() => {
    if (!form.name || form.name.length < 3) { setMarketRate(null); return; }
    const t = setTimeout(() => {
      fetch(`http://localhost:5000/api/market-prices/suggest?crop=${encodeURIComponent(form.name)}&district=Chennai`)
        .then(r => r.json())
        .then(data => { if (data && data.data !== null) setMarketRate(data); })
        .catch(() => {});
    }, 600);
    return () => clearTimeout(t);
  }, [form.name]);

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    const token = localStorage.getItem('sf_token');
    try {
      const res = await fetch('http://localhost:5000/api/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          quantityAvailable: Number(form.quantityAvailable),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      router.push('/farmer/listings');
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  }

  return (
    <main className="page">
      <h1>List Your Produce 🌾</h1>
      <p style={{ color: 'var(--muted)', marginBottom: 32 }}>
        Fill in the details below. Your listing will be reviewed before going live.
      </p>

      {error && <div className="alert alert-error">{error}</div>}

      <div style={{ maxWidth: 600 }}>
        <form onSubmit={submit}>
          <div className="form-group">
            <label>Crop / Product Name *</label>
            <input
              value={form.name}
              onChange={e => set('name', e.target.value)}
              placeholder="e.g. Tomato, Onion, Rice"
              required
            />
          </div>

          {marketRate && (
            <div className="alert alert-success">
              📊 Today&apos;s market rate for <strong>{marketRate.crop}</strong> in <strong>{marketRate.district}</strong>:<br />
              ₹{marketRate.perKg?.min} – ₹{marketRate.perKg?.max} per kg (modal: ₹{marketRate.perKg?.modal}/kg)<br />
              <small>Source: {marketRate.source} · {marketRate.date}</small>
            </div>
          )}

          <div className="form-group">
            <label>Category *</label>
            <select value={form.category} onChange={e => set('category', e.target.value)}>
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              value={form.description}
              onChange={e => set('description', e.target.value)}
              placeholder="Describe your produce — variety, how it was grown, etc."
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="form-group">
              <label>Your Price (₹) *</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={form.price}
                onChange={e => set('price', e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Unit *</label>
              <select value={form.unit} onChange={e => set('unit', e.target.value)}>
                {UNITS.map(u => <option key={u}>{u}</option>)}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>Quantity Available *</label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={form.quantityAvailable}
              onChange={e => set('quantityAvailable', e.target.value)}
              required
            />
          </div>

          <div className="alert alert-info" style={{ marginBottom: 20 }}>
            📷 <strong>Photo upload</strong> coming soon — AI quality check will auto-flag blurry or damaged produce.
            <br />🎙️ <strong>Voice listing</strong> coming soon — speak in your language, we&apos;ll fill in the details.
          </div>

          <button
            className="btn btn-primary"
            style={{ width: '100%', fontSize: '1rem', padding: '14px' }}
            disabled={loading}
          >
            {loading ? 'Submitting…' : 'Submit Listing for Review'}
          </button>
        </form>
      </div>
    </main>
  );
}
