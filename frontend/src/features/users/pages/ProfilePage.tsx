import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { api } from '../../../lib/axios';
import { useAuth } from '../../../context/AuthContext';
import { User, Settings, Activity, Calendar, ShieldCheck, Camera } from 'lucide-react';
import { StreakCounter } from '../components/StreakCounter';
import { ActivityHeatmap } from '../components/ActivityHeatmap';
import { AchievementsPanel } from '../components/AchievementsPanel';

export const ProfilePage: React.FC = () => {
  const { username: paramUsername } = useParams<{ username?: string }>();
  const navigate = useNavigate();
  const { user, login } = useAuth();
  const [activeTab, setActiveTab] = useState<'stats' | 'settings'>('stats');

  // If visited /profile without username, redirect to /profile/username or /login
  useEffect(() => {
    if (!paramUsername) {
      if (user?.username) {
        navigate(`/profile/${user.username}`, { replace: true });
      } else {
        navigate('/login', { replace: true });
      }
    }
  }, [paramUsername, user, navigate]);

  const isOwnProfile = Boolean(
    user?.username &&
      paramUsername &&
      user.username.toLowerCase() === paramUsername.toLowerCase()
  );

  const { data, isLoading, isError } = useQuery({
    queryKey: ['profile', paramUsername],
    queryFn: async () => {
      const res = await api.get(`/users/profile/${paramUsername}`);
      const d = res.data;
      return {
        user: d.user,
        stats: d.stats || {},
        totalProblems: d.totalProblems || { easy: 0, medium: 0, hard: 0 },
        activity: d.activity || [],
        submissions: d.submissions || [],
      };
    },
    enabled: !!paramUsername,
  });

  // Profile Update State
  const [usernameInput, setUsernameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [updateMsg, setUpdateMsg] = useState({ type: '', text: '' });
  const [isUpdating, setIsUpdating] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarBase64, setAvatarBase64] = useState<string | null>(null);
  const avatarInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (data?.user) {
      setUsernameInput(data.user.username || '');
      setEmailInput(data.user.email || '');
      if (data.user.avatar) {
        setAvatarPreview(data.user.avatar);
      }
    }
  }, [data?.user]);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setUpdateMsg({ type: 'error', text: 'Image must be under 2MB.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      setAvatarPreview(result);
      setAvatarBase64(result);
    };
    reader.readAsDataURL(file);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdateMsg({ type: '', text: '' });
    setIsUpdating(true);

    try {
      const payload: any = {};
      if (usernameInput !== user?.username) payload.username = usernameInput;
      if (emailInput !== user?.email) payload.email = emailInput;
      if (passwordInput) payload.password = passwordInput;
      if (avatarBase64) payload.avatar = avatarBase64;

      if (Object.keys(payload).length === 0) {
        setUpdateMsg({ type: 'warning', text: 'No changes made.' });
        setIsUpdating(false);
        return;
      }

      const response = await api.put('/users/profile', payload);
      if (response.data.success) {
        setUpdateMsg({ type: 'success', text: 'Profile updated successfully!' });
        login(response.data.user); // Update context
        setPasswordInput('');
        setAvatarBase64(null);
        if (payload.username && payload.username !== paramUsername) {
          navigate(`/profile/${payload.username}`, { replace: true });
        }
      }
    } catch (err: any) {
      setUpdateMsg({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update profile.',
      });
    } finally {
      setIsUpdating(false);
    }
  };

  if (!paramUsername) {
    return <div className="flex-center" style={{ minHeight: 'calc(100vh - 64px)' }}>Redirecting...</div>;
  }

  if (isLoading) {
    return <div className="flex-center" style={{ minHeight: 'calc(100vh - 64px)' }}>Loading profile...</div>;
  }

  if (isError || !data) {
    return (
      <div className="flex-center" style={{ minHeight: 'calc(100vh - 64px)', flexDirection: 'column', gap: '1rem' }}>
        <h2 style={{ color: 'var(--error)' }}>User not found</h2>
        <p style={{ color: 'var(--text-secondary)' }}>No profile found for "{paramUsername}".</p>
        <Link to="/problems" className="btn btn-primary">Back to Problems</Link>
      </div>
    );
  }

  const { user: profileUser, stats, totalProblems, submissions, activity } = data;

  return (
    <div className="container animate-fade-in" style={{ padding: '2rem 1.5rem', minHeight: 'calc(100vh - 64px - 80px)' }}>
      <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
        {/* Sidebar */}
        <div style={{ flex: '1', minWidth: '250px', maxWidth: '300px' }}>
          <div className="glass-card" style={{ padding: '2rem', textAlign: 'center', marginBottom: '1.5rem', position: 'relative' }}>
            {isOwnProfile && (
              <span
                style={{
                  position: 'absolute',
                  top: '12px',
                  right: '12px',
                  fontSize: '0.75rem',
                  padding: '2px 8px',
                  borderRadius: '12px',
                  background: 'rgba(99, 102, 241, 0.15)',
                  color: 'var(--accent-primary)',
                  border: '1px solid var(--accent-primary)',
                  fontWeight: 600,
                }}
              >
                You
              </span>
            )}
            <div
              style={{
                position: 'relative',
                display: 'inline-block',
                marginBottom: '1rem',
              }}
            >
              <div
                style={{
                  width: '88px',
                  height: '88px',
                  borderRadius: '50%',
                  background: 'var(--bg-secondary)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '2px solid var(--accent-primary)',
                  boxShadow: '0 0 20px rgba(99, 102, 241, 0.2)',
                  overflow: 'hidden',
                }}
              >
                {avatarPreview ? (
                  <img src={avatarPreview} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <User size={44} color="var(--accent-primary)" />
                )}
              </div>
              {isOwnProfile && (
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  title="Upload profile picture"
                  style={{
                    position: 'absolute',
                    bottom: '0',
                    right: '0',
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    background: 'var(--accent-primary)',
                    color: '#fff',
                    border: '2px solid var(--bg-surface)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  <Camera size={14} />
                </button>
              )}
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleAvatarChange}
              />
            </div>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '0.25rem', fontWeight: 700 }}>{profileUser?.username}</h2>
            {isOwnProfile && <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{profileUser?.email}</p>}
            {profileUser?.createdAt && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                  color: 'var(--text-muted)',
                  fontSize: '0.8rem',
                  marginTop: '0.75rem',
                }}
              >
                <Calendar size={14} />
                <span>Joined {new Date(profileUser.createdAt).toLocaleDateString()}</span>
              </div>
            )}
          </div>

          <div className="glass-card" style={{ padding: '0.5rem' }}>
            <button
              onClick={() => setActiveTab('stats')}
              style={{
                width: '100%',
                padding: '1rem',
                background: activeTab === 'stats' ? 'var(--bg-secondary)' : 'transparent',
                border: 'none',
                color: activeTab === 'stats' ? 'var(--text-primary)' : 'var(--text-secondary)',
                textAlign: 'left',
                borderRadius: '8px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontWeight: 500,
              }}
            >
              <Activity size={18} /> Activity & Stats
            </button>

            {isOwnProfile && (
              <button
                onClick={() => setActiveTab('settings')}
                style={{
                  width: '100%',
                  padding: '1rem',
                  background: activeTab === 'settings' ? 'var(--bg-secondary)' : 'transparent',
                  border: 'none',
                  color: activeTab === 'settings' ? 'var(--text-primary)' : 'var(--text-secondary)',
                  textAlign: 'left',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontWeight: 500,
                }}
              >
                <Settings size={18} /> Settings
              </button>
            )}
          </div>
        </div>

        {/* Main Content */}
        <div style={{ flex: '3', minWidth: '300px' }}>
          {activeTab === 'stats' && (
            <div className="animate-fade-in">
              <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem', fontWeight: 700 }}>Problem Solving Stats</h2>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '3rem' }}>
                <div style={{ gridColumn: '1 / -1', marginBottom: '1rem' }}>
                  <StreakCounter currentStreak={stats.currentStreak || 0} maxStreak={stats.maxStreak || 0} />
                </div>
                <StatCard title="Easy" solved={stats.easy || 0} total={totalProblems.easy || 0} color="var(--success)" />
                <StatCard title="Medium" solved={stats.medium || 0} total={totalProblems.medium || 0} color="var(--warning)" />
                <StatCard title="Hard" solved={stats.hard || 0} total={totalProblems.hard || 0} color="var(--error)" />
                <div style={{ gridColumn: '1 / -1', marginTop: '1rem' }}>
                  <ActivityHeatmap data={activity || []} />
                </div>
                <div style={{ gridColumn: '1 / -1', marginTop: '1rem' }}>
                  <AchievementsPanel userId={profileUser?._id || ''} />
                </div>
              </div>

              <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem', fontWeight: 700 }}>Recent Submissions</h2>
              <div className="glass-card" style={{ overflow: 'hidden' }}>
                {submissions.length === 0 ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>No submissions yet.</div>
                ) : (
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-color)', backgroundColor: 'rgba(255,255,255,0.02)' }}>
                        <th style={{ padding: '1rem 1.5rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Time Submitted</th>
                        <th style={{ padding: '1rem 1.5rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Problem</th>
                        <th style={{ padding: '1rem 1.5rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {submissions.slice(0, 10).map((sub: any, idx: number) => (
                        <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                          <td style={{ padding: '1rem 1.5rem', color: 'var(--text-secondary)' }}>
                            {sub.submittedAt || sub.createdAt ? new Date(sub.submittedAt || sub.createdAt).toLocaleString() : '-'}
                          </td>
                          <td style={{ padding: '1rem 1.5rem' }}>
                            {sub.problemId ? (
                              <Link to={`/problems/${sub.problemId?._id || sub.problemId}`} style={{ fontWeight: 500 }}>
                                {sub.problemId?.title || 'Problem'}
                              </Link>
                            ) : (
                              <span style={{ fontWeight: 500 }}>Unknown Problem</span>
                            )}
                          </td>
                          <td
                            style={{
                              padding: '1rem 1.5rem',
                              color:
                                sub.verdict === 'ACCEPTED' || sub.status === 'Solved' || sub.status === 'ACCEPTED'
                                  ? 'var(--success)'
                                  : 'var(--error)',
                              fontWeight: 600,
                            }}
                          >
                            {sub.verdict || sub.status}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {activeTab === 'settings' && isOwnProfile && (
            <div className="animate-fade-in glass-card" style={{ padding: '2.5rem', background: 'var(--bg-surface)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1.5rem' }}>
                <div style={{ padding: '0.75rem', background: 'rgba(99, 102, 241, 0.1)', borderRadius: '12px' }}>
                  <ShieldCheck size={28} color="var(--accent-primary)" />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.75rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>Account Settings</h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>Update your personal information and security settings.</p>
                </div>
              </div>

              {updateMsg.text && (
                <div
                  style={{
                    padding: '1rem 1.25rem',
                    marginBottom: '2rem',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    border: `1px solid ${
                      updateMsg.type === 'success'
                        ? 'rgba(16, 185, 129, 0.3)'
                        : updateMsg.type === 'warning'
                        ? 'rgba(245, 158, 11, 0.3)'
                        : 'rgba(239, 68, 68, 0.3)'
                    }`,
                    background:
                      updateMsg.type === 'success'
                        ? 'var(--success-bg)'
                        : updateMsg.type === 'warning'
                        ? 'rgba(245, 158, 11, 0.1)'
                        : 'var(--error-bg)',
                    color:
                      updateMsg.type === 'success'
                        ? 'var(--success)'
                        : updateMsg.type === 'warning'
                        ? 'var(--warning)'
                        : 'var(--error)',
                  }}
                >
                  <div style={{ fontWeight: 500 }}>{updateMsg.text}</div>
                </div>
              )}

              <form onSubmit={handleUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '540px' }}>
                {/* Avatar Upload Section */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <label style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    Profile Picture
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                    <div style={{ position: 'relative', flexShrink: 0 }}>
                      <div
                        style={{
                          width: '72px',
                          height: '72px',
                          borderRadius: '50%',
                          background: 'var(--bg-secondary)',
                          border: '2px solid var(--border-color)',
                          overflow: 'hidden',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {avatarPreview ? (
                          <img src={avatarPreview} alt="avatar preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <User size={32} color="var(--text-muted)" />
                        )}
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <button
                        type="button"
                        onClick={() => avatarInputRef.current?.click()}
                        className="btn btn-secondary"
                        style={{ fontSize: '0.85rem', padding: '0.45rem 1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                      >
                        <Camera size={15} />
                        {avatarPreview ? 'Change Photo' : 'Upload Photo'}
                      </button>
                      {avatarBase64 && (
                        <button
                          type="button"
                          onClick={() => { setAvatarPreview(data?.user?.avatar || null); setAvatarBase64(null); }}
                          style={{ fontSize: '0.8rem', color: 'var(--error)', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', padding: 0 }}
                        >
                          Remove new photo
                        </button>
                      )}
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>JPG, PNG or WebP. Max 2MB.</span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label htmlFor="username" style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    Username
                  </label>
                  <div style={{ position: 'relative' }}>
                    <div style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
                       <User size={18} />
                    </div>
                    <input
                      id="username"
                      type="text"
                      className="input-field"
                      style={{ paddingLeft: '2.75rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', transition: 'all 0.2s', width: '100%' }}
                      value={usernameInput}
                      onChange={(e) => setUsernameInput(e.target.value)}
                      required
                      minLength={3}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label htmlFor="email" style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    Email Address
                  </label>
                  <div style={{ position: 'relative' }}>
                    <div style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
                       <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
                    </div>
                    <input
                      id="email"
                      type="email"
                      className="input-field"
                      style={{ paddingLeft: '2.75rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', transition: 'all 0.2s', width: '100%' }}
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label htmlFor="password" style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    New Password <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(leave blank to keep current)</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <div style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
                       <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                    </div>
                    <input
                      id="password"
                      type="password"
                      className="input-field"
                      style={{ paddingLeft: '2.75rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', transition: 'all 0.2s', width: '100%' }}
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="••••••••"
                      minLength={6}
                    />
                  </div>
                </div>

                <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={isUpdating}
                    style={{ padding: '0.85rem 2rem', fontWeight: 600, letterSpacing: '0.02em', boxShadow: '0 4px 14px rgba(17, 24, 39, 0.2)' }}
                  >
                    {isUpdating ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setUsernameInput(data?.user?.username || '');
                      setEmailInput(data?.user?.email || '');
                      setPasswordInput('');
                    }}
                    style={{ padding: '0.85rem 1.5rem' }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, solved, total, color }: { title: string; solved: number; total: number; color: string }) => {
  const percentage = total === 0 ? 0 : Math.round((solved / total) * 100);

  return (
    <div className="glass-card" style={{ padding: '1.5rem', borderLeft: `4px solid ${color}` }}>
      <h3
        style={{
          color: 'var(--text-secondary)',
          fontSize: '0.875rem',
          marginBottom: '0.5rem',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
        }}
      >
        {title}
      </h3>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginBottom: '1rem' }}>
        <span style={{ fontSize: '2rem', fontWeight: 700 }}>{solved}</span>
        <span style={{ color: 'var(--text-secondary)' }}>/ {total}</span>
      </div>
      <div style={{ width: '100%', height: '6px', background: 'var(--bg-secondary)', borderRadius: '9999px', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${percentage}%`, background: color, transition: 'width 1s ease-out' }}></div>
      </div>
    </div>
  );
};

export default ProfilePage;
