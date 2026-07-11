import React from 'react';
import { Link } from 'react-router-dom';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 'calc(100vh - 200px)', padding: '2rem' }}>
      <h1 style={{ fontSize: '4rem', fontWeight: 800, marginBottom: '0.5rem', color: '#111827' }}>404</h1>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '1rem', color: '#374151' }}>Page Not Found</h2>
      <p style={{ fontSize: '1rem', color: '#6b7280', marginBottom: '2rem', textAlign: 'center', maxWidth: '400px' }}>
        Oops! We couldn't find the page you're looking for. It might have been removed or the URL is incorrect.
      </p>
      <Link to="/" style={{ background: '#000000', color: '#ffffff', padding: '0.85rem 1.75rem', borderRadius: '6px', fontWeight: 600, textDecoration: 'none' }}>
        Go Back Home
      </Link>
    </div>
  );
};
