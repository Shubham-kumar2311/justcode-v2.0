import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import { BookOpen, Clock, BarChart } from 'lucide-react';

export const LearningPathsPage: React.FC = () => {
  const { data: paths, isLoading } = useQuery({
    queryKey: ['learning-paths'],
    queryFn: async () => {
      const res = await api.get('/learning-paths');
      return res.data.data;
    }
  });

  if (isLoading) return <div className="flex-center" style={{ minHeight: '50vh' }}>Loading...</div>;

  return (
    <div className="container" style={{ paddingTop: '2rem' }}>
      <h1 style={{ fontSize: '2rem', marginBottom: '2rem' }}>Learning Paths</h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '1.5rem' }}>
        {paths?.map((path: any) => (
          <div key={path._id} className="glass-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column' }}>
            <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.35rem' }}>{path.title}</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.95rem', flex: 1 }}>
              {path.description}
            </p>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
              <span className="badge" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', background: 'rgba(99, 102, 241, 0.1)', color: 'var(--accent-primary)', padding: '0.25rem 0.75rem', borderRadius: '999px', fontSize: '0.8rem' }}>
                <BarChart size={14} /> {path.difficulty}
              </span>
              <span className="badge" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-secondary)', padding: '0.25rem 0.75rem', borderRadius: '999px', fontSize: '0.8rem' }}>
                <Clock size={14} /> {path.estimatedHours} Hours
              </span>
              <span className="badge" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-secondary)', padding: '0.25rem 0.75rem', borderRadius: '999px', fontSize: '0.8rem' }}>
                <BookOpen size={14} /> {path.stages.length} Stages
              </span>
            </div>
            <button className="btn btn-primary" style={{ width: '100%' }}>
              Start Path
            </button>
          </div>
        ))}
        {paths?.length === 0 && (
          <div style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--text-secondary)', padding: '3rem 0' }}>
            No learning paths available yet.
          </div>
        )}
      </div>
    </div>
  );
};
