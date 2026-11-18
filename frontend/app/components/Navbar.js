'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Navbar() {
  const [user, setUser] = useState(null);
  const pathname = usePathname();

  useEffect(() => {
    function loadUser() {
      const token = localStorage.getItem('sf_token');
      const userData = localStorage.getItem('sf_user');
      if (token && userData) {
        try { setUser(JSON.parse(userData)); } catch { setUser(null); }
      } else {
        setUser(null);
      }
    }
    loadUser();
    window.addEventListener('storage', loadUser);
    return () => window.removeEventListener('storage', loadUser);
  }, [pathname]);

  function logout() {
    localStorage.removeItem('sf_token');
    localStorage.removeItem('sf_user');
    setUser(null);
    window.location.href = '/';
  }

  const roleLinks = {
    FARMER: [
      { href: '/farmer', label: 'Dashboard' },
      { href: '/farmer/listings', label: 'My Listings' },
      { href: '/farmer/new-listing', label: '+ List Produce' },
    ],
    BUYER: [
      { href: '/buyer', label: 'Dashboard' },
      { href: '/buyer/browse', label: 'Browse' },
      { href: '/buyer/cart', label: '&#128722; Cart' },
    ],
    ADMIN: [
      { href: '/admin', label: 'Dashboard' },
      { href: '/admin/farmers', label: 'Farmers' },
      { href: '/admin/disputes', label: 'Disputes' },
    ],
  };

  const links = user ? (roleLinks[user.role] || []) : [];

  const roleBg = { FARMER: '#e8f5e9', BUYER: '#e3f2fd', ADMIN: '#fce4ec', FIELD_AGENT: '#e8f5e9' };
  const roleColor = { FARMER: '#2e7d32', BUYER: '#1565c0', ADMIN: '#c62828', FIELD_AGENT: '#2e7d32' };

  // Hide navbar on login page (auth page has its own design)
  if (pathname === '/login') return null;

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        {/* Brand */}
        <Link href="/" className="navbar-brand">
          <span className="brand-icon">&#127807;</span>
          <span>SmartFarmer</span>
        </Link>

        {/* Nav links */}
        {links.length > 0 && (
          <div className="navbar-nav">
            {links.map(l => (
              <Link
                key={l.href}
                href={l.href}
                className={`nav-link ${pathname === l.href ? 'active' : ''}`}
                dangerouslySetInnerHTML={{ __html: l.label }}
              />
            ))}
          </div>
        )}

        {/* Right: user info or login */}
        <div className="navbar-actions">
          {user ? (
            <>
              <span
                className="role-pill"
                style={{
                  background: roleBg[user.role] || '#e8f5e9',
                  color: roleColor[user.role] || '#2e7d32',
                  border: 'none',
                }}
              >
                {user.role}
              </span>
              <span className="user-name" style={{ display: 'none', ['@media (min-width: 640px)']: { display: 'block' } }}>
                {user.name}
              </span>
              <button onClick={logout} className="btn btn-sm btn-ghost">
                Sign out
              </button>
            </>
          ) : (
            <Link href="/login" className="btn btn-sm btn-primary">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
