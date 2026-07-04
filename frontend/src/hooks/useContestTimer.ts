import { useState, useEffect } from 'react';

export interface ContestTimerResult {
  hours: number;
  minutes: number;
  seconds: number;
  formatted: string; // "HH:MM:SS"
  expired: boolean;
  totalSeconds: number;
}

/**
 * useContestTimer — countdown to a target date, updating every second.
 *
 * @param targetDate  The future date to count down to.
 * @returns           Live HH:MM:SS breakdown plus an `expired` flag.
 */
export function useContestTimer(targetDate: Date | string | null): ContestTimerResult {
  const getRemaining = (): ContestTimerResult => {
    if (!targetDate) {
      return { hours: 0, minutes: 0, seconds: 0, formatted: '00:00:00', expired: true, totalSeconds: 0 };
    }
    const diff = new Date(targetDate).getTime() - Date.now();
    if (diff <= 0) {
      return { hours: 0, minutes: 0, seconds: 0, formatted: '00:00:00', expired: true, totalSeconds: 0 };
    }
    const totalSeconds = Math.floor(diff / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return {
      hours,
      minutes,
      seconds,
      formatted: `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`,
      expired: false,
      totalSeconds,
    };
  };

  const [state, setState] = useState<ContestTimerResult>(getRemaining);

  useEffect(() => {
    if (!targetDate) return;

    // Update immediately in case targetDate just changed
    setState(getRemaining());

    const interval = setInterval(() => {
      const next = getRemaining();
      setState(next);
      if (next.expired) clearInterval(interval);
    }, 1000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetDate]);

  return state;
}
