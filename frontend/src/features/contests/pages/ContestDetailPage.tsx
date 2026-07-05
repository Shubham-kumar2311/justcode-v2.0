import React, { useEffect } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import { useAuth } from '../../../context/AuthContext';
import { useContestTimer } from '../../../hooks/useContestTimer';
import { useMyContestRegistration } from '../../../hooks/useMyContestRegistration';
import { getSocket } from '../../../lib/socket';
import {
  Trophy, Users, ArrowRight, Clock, Calendar, Zap, AlertCircle,
  CheckCircle2, BookOpen, Code2, Lock, Medal,
} from 'lucide-react';

// ─── Difficulty badge colours ─────────────────────────────────────────────────
const difficultyColor: Record<string, string> = {
  Easy: '#10b981',
  Medium: '#f59e0b',
  Hard: '#ef4444',
};

const RANK_ICONS: Record<number, React.ReactNode> = {
  1: <Medal size={18} color="#f59e0b" />,
  2: <Medal size={18} color="#9ca3af" />,
  3: <Medal size={18} color="#cd7c3f" />,
};

// ─── ContestDetailPage ────────────────────────────────────────────────────────

export const ContestDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const queryParams = new URLSearchParams(location.search);
  const [activeTab, setActiveTab] = React.useState<'overview' | 'leaderboard'>(
    queryParams.get('tab') === 'leaderboard' ? 'leaderboard' : 'overview'
  );

  useEffect(() => {
    const tab = new URLSearchParams(location.search).get('tab');
    if (tab === 'leaderboard') setActiveTab('leaderboard');
    else if (tab === 'overview' || !tab) setActiveTab('overview');
  }, [location.search]);

  // ── Data fetching ────────────────────────────────────────────────────────
  const { data: contest, isLoading } = useQuery({
    queryKey: ['contest', id],
    queryFn: async () => {
      const res = await api.get(`/contests/${id}`);
      return res.data.data;
    },
    refetchInterval: 30_000,
  });

  const { data: leaderboard, isLoading: lbLoading } = useQuery({
    queryKey: ['contest-leaderboard', id],
    queryFn: async () => {
      const res = await api.get(`/contests/${id}/leaderboard`);
      return res.data.data as any[];
    },
    enabled: activeTab === 'leaderboard',
    refetchInterval: 15_000,
  });

  const { registered, loading: regLoading } = useMyContestRegistration(id);

  const registerMutation = useMutation({
    mutationFn: async () => {
      await api.post(`/contests/${id}/register`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contest-my-registration', id] });
      queryClient.invalidateQueries({ queryKey: ['contest', id] });
    },
  });

  // ── Countdown timer ──────────────────────────────────────────────────────
  const targetDate =
    contest?.status === 'upcoming' ? contest.startTime :
      contest?.status === 'active' ? contest.endTime : null;

  const timer = useContestTimer(targetDate);

  // ── Socket: listen for contest_started ──────────────────────────────────
  useEffect(() => {
    if (!id) return;
    const socket = getSocket();

    socket.emit('join_room', `contest_${id}`);

    const handleStarted = (data: { contestId: string }) => {
      if (data.contestId === id) {
        queryClient.invalidateQueries({ queryKey: ['contest', id] });
        if (registered) {
          navigate(`/contests/${id}/arena`);
        }
      }
    };

    socket.on('contest_started', handleStarted);

    return () => {
      socket.off('contest_started', handleStarted);
      socket.emit('leave_room', `contest_${id}`);
    };
  }, [id, registered, navigate, queryClient]);

  // ── Loading / error states ───────────────────────────────────────────────
  if (isLoading || !contest) {
    return (
      <div className="flex-center" style={{ minHeight: '60vh', flexDirection: 'column', gap: '1rem' }}>
        <div className="animate-pulse" style={{ color: 'var(--text-muted)' }}>Loading contest...</div>
      </div>
    );
  }

  // ── Helpers ──────────────────────────────────────────────────────────────
  const isEnded = contest.status === 'ended';
  const isActive = contest.status === 'active';
  const isUpcoming = contest.status === 'upcoming';

  const statusLabel = isActive ? 'LIVE NOW' : isUpcoming ? 'UPCOMING' : 'ENDED';
  const statusColor = isActive ? '#10b981' : isUpcoming ? '#f59e0b' : '#6b7280';

  const canRegister = !regLoading && !registered && !isEnded &&
    !(isActive && !contest.allowLateRegistration);

  const defaultRules = `Standard contest rules apply:\n• Do not share code or solutions during the contest.\n• Each submission is judged automatically.\n• Scoring: ${(contest.scoringType ?? 'icpc').toUpperCase()} rules.\n${contest.scoringType === 'icpc' ? `• Penalty: ${contest.penaltyPerWrongSubmission ?? 20} minutes per wrong answer.\n• Problems ranked by: solved count → penalty → earliest accepted submission.` : '• Score is based on partial test case results.'}`;

  return (
    <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem', maxWidth: '900px' }}>

      {/* ── Hero Section (Borderless) ─────────────────────────────────────────────────── */}
      <div style={{ padding: '1rem 0 3rem 0', textAlign: 'center', marginBottom: '1rem', position: 'relative' }}>
        {/* Status badge */}
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
          padding: '0.4rem 1.25rem', borderRadius: '999px', fontSize: '0.85rem', fontWeight: 800, letterSpacing: '0.5px',
          color: statusColor, background: `${statusColor}15`, marginBottom: '2rem',
          border: `1px solid ${statusColor}30`, textTransform: 'uppercase'
        }}>
          <Zap size={14} /> {statusLabel}
        </span>

        <h1 style={{ fontSize: '3rem', marginBottom: '1rem', fontWeight: 900, letterSpacing: '-1px', color: 'var(--text-primary)' }}>
          {contest.title}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', maxWidth: '600px', margin: '0 auto 2rem auto', lineHeight: 1.6 }}>
          {contest.description}
        </p>

        {/* Stats row */}
        <div style={{ 
          display: 'flex', justifyContent: 'center', gap: '3rem', marginBottom: '3rem', flexWrap: 'wrap',
          borderTop: '1px solid var(--border-color)', borderBottom: '1px solid var(--border-color)',
          padding: '1.5rem 0'
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>Start</div>
            <div style={{ fontWeight: 700, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)' }}>
              <Calendar size={16} color="var(--text-muted)" />
              {new Date(contest.startTime).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </div>
          </div>
          <div style={{ width: '1px', background: 'var(--border-color)' }} />
          <div style={{ textAlign: 'center' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>Duration</div>
            <div style={{ fontWeight: 700, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)' }}>
              <Clock size={16} color="var(--text-muted)" /> {contest.duration} min
            </div>
          </div>
          <div style={{ width: '1px', background: 'var(--border-color)' }} />
          <div style={{ textAlign: 'center' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>Participants</div>
            <div style={{ fontWeight: 700, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)' }}>
              <Users size={16} color="var(--text-muted)" /> {contest.registrationCount ?? 0}
            </div>
          </div>
          <div style={{ width: '1px', background: 'var(--border-color)' }} />
          <div style={{ textAlign: 'center' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>Scoring</div>
            <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-primary)' }}>{(contest.scoringType ?? 'icpc').toUpperCase()}</div>
          </div>
        </div>

        {/* Live countdown */}
        {!timer.expired && targetDate && (
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.75rem',
            padding: '1rem 2rem', borderRadius: '16px',
            background: isActive ? `${statusColor}10` : 'var(--bg-secondary)',
            border: `1px solid ${isActive ? statusColor + '30' : 'var(--border-color)'}`,
            marginBottom: '2rem',
            fontFamily: 'var(--font-mono)',
            fontSize: '2rem', fontWeight: 800,
            color: isActive && timer.totalSeconds < 600 ? '#ef4444' : isActive ? statusColor : 'var(--text-primary)',
          }}>
            <Clock size={28} />
            <span style={{ fontSize: '1rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--text-muted)', marginRight: '0.5rem' }}>
              {isUpcoming ? 'Starts in' : 'Ends in'}
            </span>
            {timer.formatted}
          </div>
        )}

        {/* CTA section */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          {/* Not logged in */}
          {!user && (isUpcoming || isActive) && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                <Lock size={16} /> You must be logged in to register
              </div>
              <Link to="/login" className="btn btn-primary" style={{ textDecoration: 'none' }}>
                Log in to Register
              </Link>
            </div>
          )}

          {/* Registered + upcoming */}
          {user && registered && isUpcoming && (
            <div style={{ padding: '0.75rem 1.5rem', background: 'rgba(16,185,129,0.1)', color: '#10b981', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
              <CheckCircle2 size={18} /> You are registered! The arena opens when the contest starts.
            </div>
          )}

          {/* Register button */}
          {user && canRegister && (
            <button
              className="btn btn-primary"
              style={{ fontSize: '1.1rem', padding: '0.9rem 2rem' }}
              onClick={() => registerMutation.mutate()}
              disabled={registerMutation.isPending}
            >
              {registerMutation.isPending ? 'Registering...' : isActive ? 'Register & Join' : 'Register Now'}
            </button>
          )}

          {/* Late registration not allowed */}
          {user && !registered && isActive && !contest.allowLateRegistration && (
            <div style={{ padding: '0.75rem 1.5rem', background: 'rgba(239,68,68,0.1)', color: '#ef4444', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertCircle size={18} /> Late registration is disabled for this contest.
            </div>
          )}

          {/* Enter Arena */}
          {user && registered && isActive && (
            <Link
              to={contest.problemIds?.[0]?._id ? `/problems/${contest.problemIds[0]._id}?contestId=${contest._id}` : `/contests/${contest._id}/arena`}
              className="btn btn-primary"
              style={{ fontSize: '1.1rem', padding: '0.9rem 2rem', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}
            >
              Enter Arena <ArrowRight size={20} />
            </Link>
          )}

          {/* View results / Arena */}
          {isEnded && (
            <Link
              to={contest.problemIds?.[0]?._id ? `/problems/${contest.problemIds[0]._id}?contestId=${contest._id}` : `/contests/${contest._id}/arena`}
              className="btn btn-secondary"
              style={{ fontSize: '1.1rem', padding: '0.9rem 2rem', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}
            >
              View Problems & Results
            </Link>
          )}

          {/* Mutation error */}
          {registerMutation.isError && (
            <div style={{ color: '#ef4444', fontSize: '0.9rem', textAlign: 'center', marginTop: '0.5rem', width: '100%' }}>
              {(registerMutation.error as any)?.response?.data?.message ?? 'Registration failed. Please try again.'}
            </div>
          )}
        </div>
      </div>

      {/* ── Tab Bar ────────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.75rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
        <button
          onClick={() => setActiveTab('overview')}
          className={`btn ${activeTab === 'overview' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ padding: '0.6rem 1.5rem', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <BookOpen size={16} /> Overview & Problems
        </button>
        <button
          onClick={() => setActiveTab('leaderboard')}
          className={`btn ${activeTab === 'leaderboard' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ padding: '0.6rem 1.5rem', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Trophy size={16} color={activeTab === 'leaderboard' ? '#fff' : '#f59e0b'} /> Standings / Leaderboard
        </button>
      </div>

      {activeTab === 'overview' ? (
        <>
          {/* ── Problem preview ────────────────────────────────────────────── */}
          {(contest.problemCount > 0 || contest.problemIds?.length > 0) && (
            <div className="glass-card" style={{ padding: '1.75rem', marginBottom: '1.5rem' }}>
              <h3 style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <Code2 size={20} color="var(--accent-primary)" /> Problems ({contest.problemCount || contest.problemIds?.length || 0})
              </h3>
              {!registered && !user?.role?.includes('admin') ? (
                <div style={{
                  padding: '2.5rem 1rem', textAlign: 'center', background: 'var(--bg-secondary)',
                  borderRadius: '12px', border: '1px dashed var(--border-color)',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.85rem'
                }}>
                  <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'rgba(245, 158, 11, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Lock size={24} color="var(--warning)" />
                  </div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>Questions are Hidden</div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', maxWidth: '420px', lineHeight: 1.5 }}>
                    To maintain fairness, contest problems and starter templates remain hidden until you register for this contest.
                  </div>
                  {user && canRegister && (
                    <button
                      className="btn btn-primary"
                      style={{ marginTop: '0.5rem' }}
                      onClick={() => registerMutation.mutate()}
                      disabled={registerMutation.isPending}
                    >
                      {registerMutation.isPending ? 'Registering...' : 'Register Now to View Questions'}
                    </button>
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {contest.problemIds?.map((p: any, idx: number) => (
                    <Link
                      key={p._id}
                      to={`/problems/${p._id}?contestId=${contest._id}`}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '1rem',
                        padding: '0.75rem 1rem', borderRadius: '8px',
                        background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)',
                        textDecoration: 'none', color: 'inherit',
                        transition: 'transform 0.15s, border-color 0.15s',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--accent-primary)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border-color)'; e.currentTarget.style.transform = 'translateY(0)'; }}
                    >
                      <span style={{ fontWeight: 700, color: 'var(--text-muted)', minWidth: '28px' }}>
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      <span style={{ flex: 1, fontWeight: 600 }}>{p.title}</span>
                      <span style={{
                        padding: '0.2rem 0.6rem', borderRadius: '6px', fontSize: '0.78rem', fontWeight: 700,
                        color: difficultyColor[p.difficulty] ?? 'var(--text-muted)',
                        background: `${difficultyColor[p.difficulty] ?? '#888'}18`,
                      }}>
                        {p.difficulty}
                      </span>
                      <ArrowRight size={16} color="var(--accent-primary)" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── Rules ─────────────────────────────────────────────────────── */}
          <div className="glass-card" style={{ padding: '1.75rem' }}>
            <h3 style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <BookOpen size={20} color="var(--accent-primary)" /> Rules &amp; Scoring
            </h3>
            <div style={{
              color: 'var(--text-secondary)', lineHeight: 1.8, whiteSpace: 'pre-wrap',
              background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '8px',
              borderLeft: '3px solid var(--accent-primary)',
            }}>
              {contest.rules && contest.rules.trim() ? contest.rules : defaultRules}
            </div>
          </div>
        </>
      ) : (
        <div className="glass-card" style={{ padding: '1.75rem' }}>
          <h3 style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Trophy size={20} color="#f59e0b" /> Live Standings
          </h3>
          {lbLoading ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading standings...</div>
          ) : !leaderboard || leaderboard.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-secondary)', borderRadius: '12px' }}>
              No submissions yet. Standings will update dynamically as participants solve problems!
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.85rem', textTransform: 'uppercase' }}>
                    <th style={{ padding: '0.75rem 1rem', width: '70px' }}>Rank</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Participant</th>
                    <th style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>Solved</th>
                    <th style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>Total Penalty</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.map((entry: any, idx: number) => {
                    const uid = typeof entry.userId === 'object' ? entry.userId._id : entry.userId;
                    const uname = typeof entry.userId === 'object' ? entry.userId.username : entry.username;
                    const uavatar = typeof entry.userId === 'object' ? entry.userId.avatar : entry.avatar;
                    const isMe = uid === user?._id || (user as any)?.id === uid;
                    const rankNum = idx + 1;
                    return (
                      <tr
                        key={uid || idx}
                        style={{
                          borderBottom: '1px solid var(--border-color)',
                          background: isMe ? 'rgba(99, 102, 241, 0.12)' : 'transparent',
                          transition: 'background 0.15s',
                        }}
                      >
                        <td style={{ padding: '0.85rem 1rem', fontWeight: 700 }}>
                          {RANK_ICONS[rankNum] ?? <span style={{ color: 'var(--text-muted)' }}>#{rankNum}</span>}
                        </td>
                        <td style={{ padding: '0.85rem 1rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                            {uavatar ? (
                              <img src={uavatar} alt="" style={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover' }} />
                            ) : (
                              <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                                {uname?.[0]?.toUpperCase() || '?'}
                              </div>
                            )}
                            <span style={{ fontWeight: isMe ? 700 : 500, color: isMe ? 'var(--accent-primary)' : 'var(--text-primary)' }}>
                              {uname || 'Anonymous'}
                            </span>
                            {isMe && <span style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', fontWeight: 600 }}>(you)</span>}
                          </div>
                        </td>
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'center', fontWeight: 700, color: '#10b981', fontSize: '1rem' }}>
                          {entry.solved ?? 0}
                        </td>
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'center', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                          {entry.penalty ?? 0} min
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
