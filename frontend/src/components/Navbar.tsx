import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, User, Code2, Bookmark, Trophy, Shield, Settings } from 'lucide-react';
import { SearchBar } from './SearchBar';
import { NotificationBell } from './NotificationBell';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <nav className="glass" style={{ position: 'sticky', top: 0, zIndex: 50 }}>
      <div className="container flex-between" style={{ height: '64px', gap: '1rem' }}>
        {/* Logo */}
        <Link to="/" className="flex-center" style={{ gap: '0.5rem', flexShrink: 0 }}>
          <Code2 size={26} color="#f8fafc" />
          <span style={{ fontSize: '1.25rem', fontWeight: 700, color: '#f8fafc', letterSpacing: '-0.02em', fontFamily: 'var(--font-mono)' }}>
            JUST-CODE
          </span>
        </Link>

        {/* Global Search Bar */}
        <div style={{ flex: '1 1 300px', maxWidth: '480px' }}>
          <SearchBar placeholder="Search problems..." />
        </div>

        {/* Nav links + Auth */}
        <div className="flex-center" style={{ gap: '1.25rem', flexShrink: 0 }}>
          <Link to="/problems" style={{ fontWeight: 500 }}>Problems</Link>
          <Link to="/contests" style={{ fontWeight: 500, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <Trophy size={16} color="var(--warning)" />
            Contests
          </Link>
          <Link to="/leaderboard" style={{ fontWeight: 500, color: 'var(--accent-primary)' }}>Leaderboard</Link>
          
          {user ? (
            <div className="flex-center" style={{ gap: '0.75rem' }}>
              {user.role === 'admin' && (
                <Link to="/admin" title="Admin Dashboard" style={{ color: 'var(--accent-primary)', display: 'flex', alignItems: 'center' }}>
                  <Shield size={18} />
                </Link>
              )}
              <Link
                to="/bookmarks"
                title="My Bookmarks"
                style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}
              >
                <Bookmark size={18} />
              </Link>
              <NotificationBell />
              <Link to="/profile" className="flex-center" style={{ gap: '0.4rem', color: 'var(--text-secondary)' }}>
                <User size={18} />
                <span>{user.username}</span>
              </Link>
              <Link to="/settings" title="Settings" style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center' }}>
                <Settings size={18} />
              </Link>
              <button onClick={handleLogout} className="btn btn-secondary" style={{ padding: '0.4rem 0.9rem' }}>
                <LogOut size={15} />
                Logout
              </button>
            </div>
          ) : (
            <div className="flex-center" style={{ gap: '0.75rem' }}>
              <Link to="/login" className="btn btn-secondary" style={{ padding: '0.4rem 0.9rem' }}>Login</Link>
              <Link to="/signup" className="btn btn-primary" style={{ padding: '0.4rem 0.9rem' }}>Sign Up</Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};
