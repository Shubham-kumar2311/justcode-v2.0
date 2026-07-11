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
    <Link to={`/problems/${data.problemId._id}`} style={{ textDecoration: 'none', height: '100%', display: 'block' }}>
      <div
        className="animate-fade-in"
        style={{
          padding: '1.5rem',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          background: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #eaeaea',
          cursor: 'pointer',
          transition: 'all 0.2s ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = '#d4d4d8';
          e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.04)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = '#eaeaea';
          e.currentTarget.style.boxShadow = 'none';
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '10px',
            background: '#f4f4f5',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1px solid #e4e4e7'
          }}>
            <Calendar size={20} color="#52525b" />
          </div>
          <span style={{
            fontSize: '0.7rem',
            fontWeight: 500,
            padding: '4px 8px',
            borderRadius: '6px',
            background: '#fafafa',
            color: getDifficultyColor(data.difficulty),
            border: '1px solid #eaeaea',
          }}>
            {data.difficulty}
          </span>
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
             <span style={{ fontSize: '0.7rem', fontWeight: 600, color: '#71717a', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
               Daily Challenge
             </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '1.15rem', fontWeight: 600, color: '#09090b', letterSpacing: '-0.01em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {data.problemId.title}
            </span>
            <ChevronRight size={16} color="#a1a1aa" style={{ flexShrink: 0 }} />
          </div>
        </div>
      </div>
    </Link>
  );
};
