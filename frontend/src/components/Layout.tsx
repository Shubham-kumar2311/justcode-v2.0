import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';

export const Layout: React.FC = () => {
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: '#ffffff' }}>
      <Navbar />
      <main style={{ flex: 1 }}>
        <Outlet />
      </main>
      {isHome && (
        <footer style={{ background: '#ffffff', borderTop: '1px solid #f3f4f6', padding: '5rem 0 3rem', color: '#4b5563', fontFamily: 'var(--font-sans)' }}>
          <div className="container" style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 1.5rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '3.5rem', marginBottom: '4rem' }}>
              {/* Col 1: Brand & Desc */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', minWidth: '260px' }}>
                <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', textDecoration: 'none' }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#f3f4f6', border: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '0.85rem', color: '#111827' }}>
                    &gt;_
                  </div>
                  <span style={{ fontSize: '1.25rem', fontWeight: 700, color: '#111827', letterSpacing: '-0.02em' }}>
                    JUSTCODE
                  </span>
                </Link>
                <p style={{ fontSize: '0.95rem', color: '#6b7280', lineHeight: 1.6, maxWidth: '300px' }}>
                  The complete platform for competitive programming and coding interview preparation.
                </p>
                <div>
                  <a 
                    href="https://github.com" 
                    target="_blank" 
                    rel="noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '38px', height: '38px', borderRadius: '8px', border: '1px solid #e5e7eb', color: '#4b5563', background: '#ffffff', textDecoration: 'none', boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)' }}
                    title="GitHub"
                  >
                    <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"></path>
                      <path d="M9 18c-4.51 2-5-2-7-2"></path>
                    </svg>
                  </a>
                </div>
              </div>

              {/* Col 2: Company */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#111827', marginBottom: '0.25rem' }}>Company</h4>
                <Link to="/about" style={{ color: '#6b7280', fontSize: '0.95rem', textDecoration: 'none' }}>About</Link>
                <Link to="/careers" style={{ color: '#6b7280', fontSize: '0.95rem', textDecoration: 'none' }}>Careers</Link>
                <Link to="/contact" style={{ color: '#6b7280', fontSize: '0.95rem', textDecoration: 'none' }}>Contact</Link>
              </div>

              {/* Col 3: Resources */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#111827', marginBottom: '0.25rem' }}>Resources</h4>
                <Link to="/docs" style={{ color: '#6b7280', fontSize: '0.95rem', textDecoration: 'none' }}>Docs</Link>
                <Link to="/blog" style={{ color: '#6b7280', fontSize: '0.95rem', textDecoration: 'none' }}>Blog</Link>
                <a href="https://github.com" target="_blank" rel="noreferrer" style={{ color: '#6b7280', fontSize: '0.95rem', textDecoration: 'none' }}>GitHub</a>
              </div>

              {/* Col 4: Legal */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#111827', marginBottom: '0.25rem' }}>Legal</h4>
                <Link to="/privacy" style={{ color: '#6b7280', fontSize: '0.95rem', textDecoration: 'none' }}>Privacy Policy</Link>
                <Link to="/terms" style={{ color: '#6b7280', fontSize: '0.95rem', textDecoration: 'none' }}>Terms</Link>
              </div>
            </div>

            {/* Bottom border & copyright */}
            <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: '2.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', fontSize: '0.9rem', color: '#6b7280' }}>
              <span>&copy; {new Date().getFullYear()} JUSTCODE, Inc. All rights reserved.</span>
              <span>Built for engineers, by engineers.</span>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};

