import React, { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import { useAuth } from '../../../context/AuthContext';
import { Trophy, Clock, Target, AlertCircle } from 'lucide-react';
import { getSocket } from '../../../lib/socket';

export const ContestArenaPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  const { data: contest, isLoading } = useQuery({
    queryKey: ['contest', id],
    queryFn: async () => {
      const res = await api.get(`/contests/${id}`);
      return res.data.data;
    }
  });

  const { data: leaderboard, refetch: refetchLeaderboard } = useQuery({
    queryKey: ['contest-leaderboard', id],
    queryFn: async () => {
      const res = await api.get(`/contests/${id}/leaderboard`);
      return res.data.data;
    }
  });

  useEffect(() => {
    if (!id) return;
    const socket = getSocket();
    
    // Join the contest room
    socket.emit('join_room', `contest_${id}`);

    const handleLeaderboardUpdate = () => {
      refetchLeaderboard();
    };

    socket.on('leaderboard_update', handleLeaderboardUpdate);

    return () => {
      socket.off('leaderboard_update', handleLeaderboardUpdate);
      socket.emit('leave_room', `contest_${id}`);
    };
  }, [id, refetchLeaderboard]);

  if (isLoading || !contest) return <div className="flex-center" style={{ minHeight: '50vh' }}>Loading arena...</div>;

  if (contest.status === 'upcoming') {
    return (
      <div className="flex-center" style={{ minHeight: '50vh', flexDirection: 'column', gap: '1rem' }}>
        <AlertCircle size={48} color="var(--warning)" />
        <h2>Contest has not started yet!</h2>
        <Link to={`/contests/${id}`} className="btn btn-secondary">Go Back</Link>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 64px)' }}>
      {/* Problems List */}
      <div style={{ width: '30%', borderRight: '1px solid var(--border-color)', padding: '1rem', overflowY: 'auto' }}>
        <div style={{ marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>{contest.title}</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)' }}>
            <Clock size={16} /> Ends at {new Date(contest.endTime).toLocaleTimeString()}
          </div>
        </div>

        <h3 style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>Problems</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {contest.problemIds.map((p: any, idx: number) => (
            <Link 
              key={p._id} 
              to={`/problems/${p._id}`} 
              target="_blank" // Open in new tab so they stay in arena
              className="glass-card" 
              style={{ padding: '1rem', textDecoration: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center', transition: 'transform 0.2s' }}
              onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
              onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
            >
              <div>
                <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                  {String.fromCharCode(65 + idx)}. {p.title}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{p.difficulty}</div>
              </div>
              <Target size={20} color="var(--accent-primary)" />
            </Link>
          ))}
        </div>
      </div>

      {/* Leaderboard */}
      <div style={{ width: '70%', padding: '1.5rem', overflowY: 'auto', background: 'var(--bg-primary)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
          <Trophy size={24} color="var(--warning)" />
          <h2 style={{ margin: 0 }}>Live Leaderboard</h2>
        </div>

        <div className="table-container">
          <table className="glass-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                <th style={{ padding: '1rem' }}>Rank</th>
                <th style={{ padding: '1rem' }}>User</th>
                <th style={{ padding: '1rem' }}>Score</th>
                <th style={{ padding: '1rem' }}>Penalty</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard?.map((entry: any, index: number) => (
                <tr key={entry.userId} style={{ borderBottom: '1px solid var(--border-color)', background: entry.userId === user?._id ? 'rgba(99, 102, 241, 0.1)' : 'transparent' }}>
                  <td style={{ padding: '1rem', fontWeight: 600 }}>#{index + 1}</td>
                  <td style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--bg-tertiary)', overflow: 'hidden' }}>
                      {entry.avatar && <img src={entry.avatar} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                    </div>
                    {entry.username}
                  </td>
                  <td style={{ padding: '1rem', fontWeight: 600, color: 'var(--success)' }}>{entry.totalScore}</td>
                  <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>{entry.totalPenalty}</td>
                </tr>
              ))}
              {leaderboard?.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    No submissions yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
