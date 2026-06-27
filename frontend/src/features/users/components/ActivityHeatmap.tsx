import React from 'react';

interface ActivityHeatmapProps {
  data: { date: string; count: number }[];
}

export const ActivityHeatmap: React.FC<ActivityHeatmapProps> = ({ data }) => {
  // Generate last 365 days
  const today = new Date();
  const days = Array.from({ length: 365 }).map((_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (364 - i));
    return d.toISOString().split('T')[0];
  });

  const dataMap = new Map(data.map((item) => [item.date, item.count]));

  const getColor = (count: number) => {
    if (count === 0) return 'rgba(255, 255, 255, 0.05)';
    if (count <= 2) return 'rgba(16, 185, 129, 0.4)'; // Light emerald
    if (count <= 4) return 'rgba(16, 185, 129, 0.6)';
    if (count <= 6) return 'rgba(16, 185, 129, 0.8)';
    return 'rgba(16, 185, 129, 1)'; // Full emerald
  };

  // Group by weeks for the grid
  const weeks: string[][] = [];
  let currentWeek: string[] = [];
  
  // Align first day to its day of week (0 = Sunday, etc.)
  const firstDay = new Date(days[0]).getDay();
  for (let i = 0; i < firstDay; i++) {
    currentWeek.push('');
  }

  days.forEach((day) => {
    currentWeek.push(day);
    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  });

  if (currentWeek.length > 0) {
    while (currentWeek.length < 7) {
      currentWeek.push('');
    }
    weeks.push(currentWeek);
  }

  return (
    <div className="glass-card" style={{ padding: '1.5rem', overflowX: 'auto' }}>
      <h3 style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginBottom: '1rem' }}>Activity</h3>
      <div style={{ display: 'flex', gap: '4px' }}>
        {weeks.map((week, wIdx) => (
          <div key={wIdx} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {week.map((day, dIdx) => {
              if (!day) return <div key={dIdx} style={{ width: '12px', height: '12px' }} />;
              const count = dataMap.get(day) || 0;
              return (
                <div
                  key={day}
                  title={`${day}: ${count} submissions`}
                  style={{
                    width: '12px',
                    height: '12px',
                    borderRadius: '2px',
                    backgroundColor: getColor(count),
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.5rem', marginTop: '1rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
        <span>Less</span>
        <div style={{ width: '12px', height: '12px', borderRadius: '2px', backgroundColor: getColor(0) }} />
        <div style={{ width: '12px', height: '12px', borderRadius: '2px', backgroundColor: getColor(2) }} />
        <div style={{ width: '12px', height: '12px', borderRadius: '2px', backgroundColor: getColor(4) }} />
        <div style={{ width: '12px', height: '12px', borderRadius: '2px', backgroundColor: getColor(6) }} />
        <div style={{ width: '12px', height: '12px', borderRadius: '2px', backgroundColor: getColor(10) }} />
        <span>More</span>
      </div>
    </div>
  );
};
