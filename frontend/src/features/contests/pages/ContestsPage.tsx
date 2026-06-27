import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import { Link } from 'react-router-dom';
import { Trophy, Clock, Users, Calendar } from 'lucide-react';

export const ContestsPage: React.FC = () => {
  const { data: contests, isLoading } = useQuery({
    queryKey: ['contests'],
    queryFn: async () => {
      const res = await api.get('/contests');
      return res.data.data;
    }
  });

  if (isLoading) return <div className="flex-center" style={{ minHeight: '50vh' }}>Loading contests...</div>;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'var(--success)';
      case 'upcoming': return 'var(--warning)';
      case 'ended': return 'var(--text-muted)';
      default: return 'var(--text-primary)';
    }
  };

  return (
    <div className="container" style={{ paddingTop: '2rem' }}>
      <div className="flex-between" style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Trophy color="var(--accent-primary)" size={32} />
          Contests
        </h1>
      </div>

      <div style={{ display: 'grid', gap: '1.5rem', gridTemplateColumns: '1fr' }}>
        {contests?.map((contest: any) => (
          <div key={contest._id} className="glass-card" style={{ padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.5rem' }}>{contest.title}</h3>
                <span className="badge" style={{ background: 'rgba(255,255,255,0.05)', color: getStatusColor(contest.status), textTransform: 'uppercase', fontSize: '0.75rem', fontWeight: 600 }}>
                  {contest.status}
                </span>
              </div>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>{contest.description}</p>
              
              <div style={{ display: 'flex', gap: '1.5rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Calendar size={16} /> 
                  {new Date(contest.startTime).toLocaleString()}
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Clock size={16} /> 
                  {contest.duration} Minutes
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Users size={16} /> 
                  {contest.scoringType.toUpperCase()} Rules
                </span>
              </div>
            </div>

            <div>
              <Link to={`/contests/${contest._id}`} className="btn btn-primary" style={{ textDecoration: 'none' }}>
                {contest.status === 'upcoming' ? 'Register' : contest.status === 'active' ? 'Enter Arena' : 'View Results'}
              </Link>
            </div>
          </div>
        ))}

        {contests?.length === 0 && (
          <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '4rem 0' }}>
            <Trophy size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
            <p>No contests available right now. Check back later!</p>
          </div>
        )}
      </div>
    </div>
  );
};
