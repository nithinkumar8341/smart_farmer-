import Link from 'next/link';

export default function ProductCard({ product, showButton }) {
  const images = (() => {
    try { return JSON.parse(product.imageUrls || '[]'); } catch { return []; }
  })();
  const img = images[0] || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400';

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
      <img src={img} alt={product.name} className="card-img" />
      <div className="card-body" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span className="badge badge-green">{product.category}</span>
          {product.farmer?.isVerified && (
            <span className="verified-badge">&#10003; Verified</span>
          )}
        </div>
        <h3 style={{ marginTop: 10 }}>{product.name}</h3>
        <p style={{ flex: 1 }}>{product.description}</p>
        {product.farmer && (
          <p style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: 6 }}>
            &#127807; {product.farmer.name}
            {product.farmer.district && ` · ${product.farmer.district}`}
          </p>
        )}
        <div className="meta-row" style={{ marginTop: 14 }}>
          <span className="price">&#8377;{product.price}<span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--muted)' }}>/{product.unit}</span></span>
          <span className="stock">{product.quantityAvailable} {product.unit} left</span>
        </div>
        {product.suggestedPriceMin && (
          <div style={{ marginTop: 8, padding: '6px 10px', background: 'var(--green-light)', borderRadius: 8, fontSize: '0.76rem', color: 'var(--green)', fontWeight: 600 }}>
            &#128202; Market rate: &#8377;{product.suggestedPriceMin}–&#8377;{product.suggestedPriceMax}/kg
          </div>
        )}
      </div>
      {showButton && (
        <div style={{ padding: '0 18px 18px' }}>
          <Link href="/buyer/browse" className="btn btn-outline btn-sm btn-block" style={{ textDecoration: 'none', textAlign: 'center' }}>
            View in Browse
          </Link>
        </div>
      )}
    </div>
  );
}
