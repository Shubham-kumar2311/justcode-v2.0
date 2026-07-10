import React from 'react';

interface RoomModeBadgeProps {
  mode: 'collaborative' | 'contest' | 'interview' | 'classroom' | 'practice';
}

export const RoomModeBadge: React.FC<RoomModeBadgeProps> = ({ mode }) => {
  const colors: Record<string, { bg: string; color: string }> = {
    collaborative: { bg: '#3b82f6', color: '#fff' },
    contest: { bg: '#ef4444', color: '#fff' },
    interview: { bg: '#a855f7', color: '#fff' },
    classroom: { bg: '#22c55e', color: '#fff' },
    practice: { bg: '#6b7280', color: '#fff' },
  };

  const style = colors[mode] || { bg: 'var(--bg-surface)', color: 'var(--text-primary)' };

  return (
    <span style={{ backgroundColor: style.bg, color: style.color, textTransform: 'capitalize', padding: '0.25rem 0.5rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 500, display: 'inline-block' }}>
      {mode}
    </span>
  );
};
