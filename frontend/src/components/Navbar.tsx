import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, User, Bookmark, Trophy, Shield, Settings, ChevronDown } from 'lucide-react';
import { SearchBar } from './SearchBar';
import { NotificationBell } from './NotificationBell';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <nav className="glass" style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(255, 255, 255, 0.9)', borderBottom: '1px solid #e5e7eb' }}>
      <div className="container flex-between" style={{ height: '64px', gap: '1rem', maxWidth: '1280px', margin: '0 auto', padding: '0 1.5rem' }}>
        {/* Left: Logo + Navigation Links */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '2.5rem' }}>
          {/* Logo */}
          <Link to="/" className="flex-center" style={{ gap: '0.6rem', flexShrink: 0, textDecoration: 'none' }}>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: '#f3f4f6',
              border: '1px solid #e5e7eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: 'var(--font-mono)',
              fontWeight: 700,
              fontSize: '0.85rem',
              color: '#111827'
            }}>
              &gt;_
            </div>
            <span style={{ fontSize: '1.25rem', fontWeight: 700, color: '#111827', letterSpacing: '-0.02em', fontFamily: 'var(--font-sans)' }}>
              JUSTCODE
            </span>
          </Link>

          {/* Nav links */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexShrink: 0 }}>
            <Link to="/problems" style={{ fontWeight: 500, color: '#4b5563', fontSize: '0.95rem', textDecoration: 'none' }}>Problems</Link>
            <Link to="/rooms" style={{ fontWeight: 500, color: '#4b5563', fontSize: '0.95rem', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              Rooms
            </Link>
            <Link to="/contests" style={{ fontWeight: 500, color: '#4b5563', fontSize: '0.95rem', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <Trophy size={15} color="#f59e0b" />
              Contests
            </Link>
            <Link to="/leaderboard" style={{ fontWeight: 500, color: '#4b5563', fontSize: '0.95rem', textDecoration: 'none' }}>Leaderboard</Link>
          </div>
        </div>

        {/* Right: Search Bar + Auth/Profile */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexShrink: 0 }}>
          {/* Global Search Bar */}
          <div style={{ width: '240px' }}>
            <SearchBar placeholder="Search problems..." />
          </div>

          {user ? (
            <div className="flex-center" style={{ gap: '0.75rem' }}>
              {user.role === 'admin' && (
                <Link to="/admin" title="Admin Dashboard" style={{ color: '#111827', display: 'flex', alignItems: 'center' }}>
                  <Shield size={18} />
                </Link>
              )}
              <Link
                to="/bookmarks"
                title="My Bookmarks"
                style={{ color: '#6b7280', display: 'flex', alignItems: 'center' }}
              >
                <Bookmark size={18} />
              </Link>
              <NotificationBell />

              {/* User Pill with Dropdown */}
              <div ref={dropdownRef} style={{ position: 'relative' }}>
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex-center"
                  style={{
                    gap: '0.4rem',
                    color: '#111827',
                    background: dropdownOpen ? 'rgba(0, 0, 0, 0.05)' : 'transparent',
                    border: '1px solid #e5e7eb',
                    padding: '0.35rem 0.75rem',
                    borderRadius: '20px',
                    cursor: 'pointer',
                    fontWeight: 500,
                    fontSize: '0.9rem',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <User size={16} color="#4b5563" />
                  <span>{user.username}</span>
                  <ChevronDown size={14} color="#6b7280" style={{ transform: dropdownOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
                </button>

                {dropdownOpen && (
                  <div style={{
                    position: 'absolute',
                    top: 'calc(100% + 8px)',
                    right: 0,
                    width: '180px',
                    background: '#ffffff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '10px',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
                    padding: '0.4rem',
                    zIndex: 100,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '2px'
                  }}>
                    <Link
                      to={user ? `/profile/${user.username}` : '/profile'}
                      onClick={() => setDropdownOpen(false)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.6rem',
                        padding: '0.5rem 0.75rem',
                        borderRadius: '6px',
                        color: '#374151',
                        textDecoration: 'none',
                        fontSize: '0.85rem',
                        fontWeight: 500
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#f3f4f6'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                    >
                      <User size={15} color="#6b7280" />
                      Profile
                    </Link>

                    <Link
                      to="/settings"
                      onClick={() => setDropdownOpen(false)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.6rem',
                        padding: '0.5rem 0.75rem',
                        borderRadius: '6px',
                        color: '#374151',
                        textDecoration: 'none',
                        fontSize: '0.85rem',
                        fontWeight: 500
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#f3f4f6'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                    >
                      <Settings size={15} color="#6b7280" />
                      Settings
                    </Link>

                    <div style={{ height: '1px', background: '#e5e7eb', margin: '0.25rem 0' }} />

                    <button
                      onClick={() => {
                        setDropdownOpen(false);
                        handleLogout();
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.6rem',
                        padding: '0.5rem 0.75rem',
                        borderRadius: '6px',
                        color: '#ef4444',
                        background: 'transparent',
                        border: 'none',
                        width: '100%',
                        textAlign: 'left',
                        cursor: 'pointer',
                        fontSize: '0.85rem',
                        fontWeight: 500
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(239, 68, 68, 0.08)'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                    >
                      <LogOut size={15} color="#ef4444" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex-center" style={{ gap: '0.75rem' }}>
              <Link to="/login" style={{ padding: '0.4rem 0.75rem', fontWeight: 500, color: '#4b5563', textDecoration: 'none', fontSize: '0.95rem' }}>Login</Link>
              <Link to="/signup" className="btn btn-primary" style={{ padding: '0.45rem 1rem', borderRadius: '8px', fontWeight: 600, fontSize: '0.9rem', textDecoration: 'none' }}>Sign Up</Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};


