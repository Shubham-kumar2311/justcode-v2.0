import React from 'react';
import { Flame } from 'lucide-react';

interface StreakCounterProps {
  currentStreak: number;
  maxStreak: number;
}

export const StreakCounter: React.FC<StreakCounterProps> = ({ currentStreak, maxStreak }) => {
  const isHot = currentStreak > 0;

  return (
    <div className="glass-card" style={{ padding: '1.5rem', borderLeft: '4px solid var(--accent-primary)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
        <h3 style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>Active Streak</h3>
        {isHot && <Flame size={18} color="#f59e0b" className="animate-pulse" />}
      </div>
      
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginBottom: '1rem' }}>
        <span style={{ fontSize: '2.5rem', fontWeight: 700, color: isHot ? '#f59e0b' : 'var(--text-primary)' }}>{currentStreak}</span>
        <span style={{ color: 'var(--text-secondary)' }}>days</span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
        <span>Max Streak</span>
        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{maxStreak} days</span>
      </div>
    </div>
  );
};
