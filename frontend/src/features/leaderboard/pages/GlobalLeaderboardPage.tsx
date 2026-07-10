import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../../../lib/axios';
import { useAuth } from '../../../context/AuthContext';
import { Trophy, Medal, Award } from 'lucide-react';

export const GlobalLeaderboardPage: React.FC = () => {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const limit = 20;

  const { data, isLoading } = useQuery({
    queryKey: ['global-leaderboard', page],
    queryFn: async () => {
      const res = await api.get(`/leaderboard?page=${page}&limit=${limit}`);
      return res.data;
    }
  });

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return <Trophy size={24} color="#FBBF24" />; // Gold
      case 2: return <Medal size={24} color="#9CA3AF" />; // Silver
      case 3: return <Medal size={24} color="#B45309" />; // Bronze
      default: return <Award size={20} color="var(--text-muted)" />;
    }
  };

  return (
    <div className="container" style={{ paddingTop: '2rem', maxWidth: '800px' }}>
      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
          <Trophy color="var(--accent-primary)" size={40} />
          Global Leaderboard
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem' }}>
          Top coders ranked by total problems solved and contest performance.
        </p>
      </div>

      <div className="glass-card" style={{ padding: '0', overflow: 'hidden' }}>
        {isLoading ? (
          <div className="flex-center" style={{ padding: '4rem' }}>Loading leaderboard...</div>
        ) : (
          <table className="glass-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                <th style={{ padding: '1.25rem', width: '100px' }}>Rank</th>
                <th style={{ padding: '1.25rem' }}>User</th>
                <th style={{ padding: '1.25rem', textAlign: 'right' }}>Score</th>
              </tr>
            </thead>
            <tbody>
              {data?.data?.map((entry: any) => (
                <tr 
                  key={entry.userId} 
                  style={{ 
                    borderBottom: '1px solid var(--border-color)', 
                    background: entry.userId === user?._id ? 'rgba(99, 102, 241, 0.1)' : 'transparent',
                    transition: 'background 0.2s'
                  }}
                >
                  <td style={{ padding: '1.25rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: entry.rank <= 3 ? 700 : 500, fontSize: '1.1rem' }}>
                      {getRankIcon(entry.rank)}
                      {entry.rank > 3 && `#${entry.rank}`}
                    </div>
                  </td>
                  <td style={{ padding: '1.25rem' }}>
                    <Link to={`/profile/${entry.username}`} style={{ display: 'flex', alignItems: 'center', gap: '1rem', textDecoration: 'none' }}>
                      <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--bg-tertiary)', overflow: 'hidden' }}>
                        {entry.avatar ? (
                          <img src={entry.avatar} alt={entry.username} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <div className="flex-center" style={{ width: '100%', height: '100%', fontSize: '1.2rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                            {entry.username.charAt(0).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <span style={{ fontSize: '1.1rem', fontWeight: entry.userId === user?._id ? 600 : 400, color: entry.userId === user?._id ? 'var(--accent-primary)' : 'var(--text-primary)' }}>
                        {entry.username}
                      </span>
                    </Link>
                  </td>
                  <td style={{ padding: '1.25rem', textAlign: 'right', fontWeight: 600, fontSize: '1.2rem', color: 'var(--success)' }}>
                    {entry.score}
                  </td>
                </tr>
              ))}
              {data?.data?.length === 0 && (
                <tr>
                  <td colSpan={3} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    The leaderboard is currently empty.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination (if applicable) */}
      {data?.pagination?.totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginTop: '2rem' }}>
          <button 
            className="btn btn-secondary"
            disabled={page === 1}
            onClick={() => setPage(p => Math.max(1, p - 1))}
          >
            Previous
          </button>
          <span className="flex-center" style={{ color: 'var(--text-muted)' }}>
            Page {page} of {data.pagination.totalPages}
          </span>
          <button 
            className="btn btn-secondary"
            disabled={page === data.pagination.totalPages}
            onClick={() => setPage(p => Math.min(data.pagination.totalPages, p + 1))}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};
