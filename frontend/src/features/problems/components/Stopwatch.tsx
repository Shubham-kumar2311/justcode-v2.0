import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Timer } from 'lucide-react';

export const Stopwatch: React.FC = () => {
  const [time, setTime] = useState(0);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    let interval: number;
    if (isRunning) {
      interval = setInterval(() => {
        setTime((prevTime) => prevTime + 10);
      }, 10) as unknown as number;
    } else if (!isRunning) {
      clearInterval(interval!);
    }
    return () => clearInterval(interval!);
  }, [isRunning]);

  const formatTime = (ms: number) => {
    const hours = Math.floor(ms / 3600000);
    const minutes = Math.floor((ms % 3600000) / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);

    if (hours > 0) {
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.5rem',
        padding: '0.25rem 0.65rem',
        background: isRunning ? 'rgba(16, 185, 129, 0.08)' : '#f3f4f6',
        border: `1px solid ${isRunning ? 'rgba(16, 185, 129, 0.3)' : '#e5e7eb'}`,
        borderRadius: '20px',
        transition: 'all 0.2s ease',
        userSelect: 'none',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: isRunning ? '#059669' : '#4b5563' }}>
        <Timer size={13} strokeWidth={2.2} />
        <span style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '0.82rem',
          fontWeight: 600,
          letterSpacing: '0.02em',
          minWidth: time >= 3600000 ? '58px' : '38px',
          textAlign: 'center',
          fontVariantNumeric: 'tabular-nums',
        }}>
          {formatTime(time)}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', borderLeft: '1px solid #d1d5db', paddingLeft: '0.4rem' }}>
        <button
          onClick={() => setIsRunning(!isRunning)}
          style={{
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            color: isRunning ? '#d97706' : '#059669',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2px',
            borderRadius: '4px',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(0,0,0,0.06)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
          title={isRunning ? 'Pause timer' : 'Start timer'}
        >
          {isRunning ? <Pause size={13} strokeWidth={2.5} /> : <Play size={13} strokeWidth={2.5} />}
        </button>

        <button
          onClick={() => {
            setIsRunning(false);
            setTime(0);
          }}
          style={{
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            color: '#6b7280',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2px',
            borderRadius: '4px',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(0,0,0,0.06)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
          title="Reset timer"
        >
          <RotateCcw size={13} strokeWidth={2.2} />
        </button>
      </div>
    </div>
  );
};

