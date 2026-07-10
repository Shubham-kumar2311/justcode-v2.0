import React, { useRef, useEffect } from 'react';

interface ActivityHeatmapProps {
  data: { date: string; count: number }[];
}

export const ActivityHeatmap: React.FC<ActivityHeatmapProps> = ({ data }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Scroll to the far right on mount to show the most recent months
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    }
  }, [data]);

  // Generate last 365 days
  const today = new Date();
  const days = Array.from({ length: 365 }).map((_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (364 - i));
    return d.toISOString().split('T')[0];
  });

  const dataMap = new Map(data.map((item) => [item.date, item.count]));

  const getColor = (count: number) => {
    if (count === 0) return 'var(--border-color)';
    if (count <= 2) return 'rgba(16, 185, 129, 0.4)'; // Light emerald
    if (count <= 4) return 'rgba(16, 185, 129, 0.6)';
    if (count <= 6) return 'rgba(16, 185, 129, 0.8)';
    return 'rgba(16, 185, 129, 1)'; // Full emerald
  };

  // Group days by month perfectly
  const months: { label: string; weeks: { date?: string; count?: number; empty: boolean }[][] }[] = [];

  let currentMonthWeeks: any[][] = [];
  let currentWeek: any[] = [];
  let currentMonthIndex = -1;

  days.forEach((dayStr) => {
    const d = new Date(dayStr);
    const monthIndex = d.getMonth();
    const dayOfWeek = d.getDay(); // 0 = Sun, 6 = Sat

    if (monthIndex !== currentMonthIndex) {
      // Finish the previous month's current week
      if (currentWeek.length > 0) {
        while (currentWeek.length < 7) {
          currentWeek.push({ empty: true });
        }
        currentMonthWeeks.push(currentWeek);
      }
      
      // Save the previous month
      if (currentMonthIndex !== -1 && currentMonthWeeks.length > 0) {
        const prevMonthDate = new Date();
        prevMonthDate.setMonth(currentMonthIndex);
        months.push({
          label: prevMonthDate.toLocaleString('default', { month: 'short' }),
          weeks: currentMonthWeeks,
        });
      }

      // Start new month
      currentMonthIndex = monthIndex;
      currentMonthWeeks = [];
      currentWeek = [];
      
      // Pad the start of the new month's first week
      for (let i = 0; i < dayOfWeek; i++) {
        currentWeek.push({ empty: true });
      }
    }

    currentWeek.push({
      date: dayStr,
      count: dataMap.get(dayStr) || 0,
      empty: false,
    });

    if (currentWeek.length === 7) {
      currentMonthWeeks.push(currentWeek);
      currentWeek = [];
    }
  });

  // Finish the last month
  if (currentWeek.length > 0) {
    while (currentWeek.length < 7) {
      currentWeek.push({ empty: true });
    }
    currentMonthWeeks.push(currentWeek);
  }
  if (currentMonthWeeks.length > 0) {
    const lastMonthDate = new Date();
    lastMonthDate.setMonth(currentMonthIndex);
    months.push({
      label: lastMonthDate.toLocaleString('default', { month: 'short' }),
      weeks: currentMonthWeeks,
    });
  }

  return (
    <div className="glass-card" style={{ padding: '1.5rem', overflowX: 'auto' }} ref={scrollRef}>
      <h3 style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginBottom: '1rem', position: 'sticky', left: 0 }}>Activity</h3>
      
      <div style={{ display: 'flex', gap: '8px' }}>
        {months.map((month, mIdx) => (
          <div key={mIdx} style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', gap: '4px' }}>
              {month.weeks.map((week, wIdx) => (
                <div key={wIdx} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {week.map((cell, cIdx) => {
                    if (cell.empty) {
                      return <div key={cIdx} style={{ width: '12px', height: '12px' }} />;
                    }
                    return (
                      <div
                        key={cell.date}
                        title={`${cell.date}: ${cell.count} submissions`}
                        style={{
                          width: '12px',
                          height: '12px',
                          borderRadius: '2px',
                          backgroundColor: getColor(cell.count!),
                        }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
            <div style={{ marginTop: '0.75rem', textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              {month.label}
            </div>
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
