import React from 'react';

interface RoomStatusBadgeProps {
  status: 'waiting' | 'active' | 'ended';
}

export const RoomStatusBadge: React.FC<RoomStatusBadgeProps> = ({ status }) => {
  const colors: Record<string, { bg: string; color: string }> = {
    waiting: { bg: '#eab308', color: '#fff' },
    active: { bg: '#22c55e', color: '#fff' },
    ended: { bg: '#6b7280', color: '#fff' },
  };

  const style = colors[status] || { bg: 'var(--bg-surface)', color: 'var(--text-primary)' };

  return (
    <span style={{ backgroundColor: style.bg, color: style.color, textTransform: 'capitalize', padding: '0.25rem 0.5rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 500, display: 'inline-block' }}>
      {status}
    </span>
  );
};
