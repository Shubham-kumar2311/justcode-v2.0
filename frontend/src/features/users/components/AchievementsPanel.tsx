import React from 'react';
import { Zap, Star, Award, Crown, Flame, FlameKindling, Swords, Globe, HelpCircle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../lib/axios';

const IconMap: Record<string, React.FC<any>> = {
  'Zap': Zap,
  'Star': Star,
  'Award': Award,
  'Crown': Crown,
  'Flame': Flame,
  'FlameKindling': FlameKindling,
  'Swords': Swords,
  'Globe': Globe
};

interface Achievement {
  _id: string;
  key: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  unlockedAt: string | null;
}

export const AchievementsPanel: React.FC<{ userId: string }> = ({ userId }) => {
  const { data, isLoading } = useQuery({
    queryKey: ['achievements', userId],
    queryFn: async () => {
      const res = await api.get(`/users/${userId}/achievements`);
      return res.data.achievements as Achievement[];
    },
    enabled: !!userId,
  });

  if (isLoading) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading achievements...</div>;
  }

  if (!data || data.length === 0) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>No achievements to display.</div>;
  }

  return (
    <div className="glass-card" style={{ padding: '1.5rem' }}>
      <h3 style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginBottom: '1.5rem' }}>Achievements</h3>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
        {data.map((ach) => {
          const Icon = IconMap[ach.icon] || HelpCircle;
          return (
            <div 
              key={ach.key}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                padding: '1rem',
                borderRadius: '8px',
                background: ach.unlocked ? 'rgba(99, 102, 241, 0.05)' : 'rgba(255, 255, 255, 0.02)',
                border: ach.unlocked ? '1px solid rgba(99, 102, 241, 0.3)' : '1px solid var(--border-color)',
                opacity: ach.unlocked ? 1 : 0.5,
                transition: 'all 0.2s',
              }}
            >
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                background: ach.unlocked ? 'var(--accent-primary)' : 'var(--bg-secondary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                <Icon size={24} color={ach.unlocked ? '#fff' : 'var(--text-muted)'} />
              </div>
              
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.25rem' }}>
                  <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600, color: ach.unlocked ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                    {ach.title}
                  </h4>
                  {ach.unlocked && ach.unlockedAt && (
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                      {new Date(ach.unlockedAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
                <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                  {ach.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
