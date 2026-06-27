import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import { Calendar, ChevronRight } from 'lucide-react';

export const DailyChallengeBanner: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['daily-challenge'],
    queryFn: async () => {
      const res = await api.get('/daily-challenge');
      return res.data.challenge;
    },
  });

  if (isLoading || !data) return null;

  const getDifficultyColor = (diff: string) => {
    switch (diff) {
      case 'Easy': return 'var(--success)';
      case 'Medium': return 'var(--warning)';
      case 'Hard': return 'var(--error)';
      default: return 'var(--text-secondary)';
    }
  };

  return (
    <Link to={`/problems/${data.problemId._id}`} style={{ textDecoration: 'none' }}>
      <div 
        className="glass-card animate-fade-in" 
        style={{ 
          padding: '1.5rem', 
          marginBottom: '2rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'linear-gradient(to right, rgba(99, 102, 241, 0.1), rgba(99, 102, 241, 0.02))',
          borderLeft: '4px solid var(--accent-primary)',
          cursor: 'pointer',
          transition: 'transform 0.2s',
        }}
        onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
        onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <div style={{ 
            width: '48px', 
            height: '48px', 
            borderRadius: '12px', 
            background: 'rgba(99, 102, 241, 0.2)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center' 
          }}>
            <Calendar size={24} color="var(--accent-primary)" />
          </div>
          <div>
            <h3 style={{ margin: '0 0 0.25rem 0', fontSize: '0.875rem', color: 'var(--accent-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Daily Challenge
            </h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                {data.problemId.title}
              </span>
              <span style={{ 
                fontSize: '0.75rem', 
                padding: '2px 8px', 
                borderRadius: '999px', 
                background: 'rgba(255, 255, 255, 0.05)', 
                color: getDifficultyColor(data.difficulty) 
              }}>
                {data.difficulty}
              </span>
            </div>
          </div>
        </div>
        <ChevronRight size={24} color="var(--text-muted)" />
      </div>
    </Link>
  );
};
