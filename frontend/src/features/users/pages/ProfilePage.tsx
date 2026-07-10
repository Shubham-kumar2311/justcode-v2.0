import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { api } from '../../../lib/axios';
import { useAuth } from '../../../context/AuthContext';
import { User, Settings, Activity, Calendar, ShieldCheck } from 'lucide-react';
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

  useEffect(() => {
    if (data?.user) {
      setUsernameInput(data.user.username || '');
      setEmailInput(data.user.email || '');
    }
  }, [data?.user]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdateMsg({ type: '', text: '' });
    setIsUpdating(true);

    try {
      const payload: any = {};
      if (usernameInput !== user?.username) payload.username = usernameInput;
      if (emailInput !== user?.email) payload.email = emailInput;
      if (passwordInput) payload.password = passwordInput;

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
                width: '88px',
                height: '88px',
                borderRadius: '50%',
                background: 'var(--bg-secondary)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1rem',
                border: '2px solid var(--accent-primary)',
                boxShadow: '0 0 20px rgba(99, 102, 241, 0.2)',
              }}
            >
              <User size={44} color="var(--accent-primary)" />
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
            <div className="animate-fade-in glass-card" style={{ padding: '2rem' }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShieldCheck size={24} color="var(--accent-primary)" /> Account Settings
              </h2>

              {updateMsg.text && (
                <div
                  style={{
                    padding: '1rem',
                    marginBottom: '1.5rem',
                    borderRadius: '8px',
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
                  {updateMsg.text}
                </div>
              )}

              <form onSubmit={handleUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: '500px' }}>
                <div>
                  <label htmlFor="username" style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>
                    Username
                  </label>
                  <input
                    id="username"
                    type="text"
                    className="input-field"
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    required
                    minLength={3}
                  />
                </div>

                <div>
                  <label htmlFor="email" style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    className="input-field"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="password" style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>
                    New Password (leave blank to keep current)
                  </label>
                  <input
                    id="password"
                    type="password"
                    className="input-field"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="••••••••"
                    minLength={6}
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isUpdating}
                  style={{ marginTop: '1rem', alignSelf: 'flex-start' }}
                >
                  {isUpdating ? 'Saving...' : 'Save Changes'}
                </button>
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
