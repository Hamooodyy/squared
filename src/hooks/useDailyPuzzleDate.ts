import { useEffect, useState } from 'react';
import { getTodaySeedString } from '@/lib/puzzleGenerator';

// Recheck on resume too: background tabs can suspend interval callbacks.
export function useDailyPuzzleDate() {
  const [date, setDate] = useState(() => getTodaySeedString());
  useEffect(() => {
    const checkDate = () => setDate(getTodaySeedString());
    const interval = window.setInterval(checkDate, 1000);
    window.addEventListener('focus', checkDate);
    document.addEventListener('visibilitychange', checkDate);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', checkDate);
      document.removeEventListener('visibilitychange', checkDate);
    };
  }, []);
  return date;
}