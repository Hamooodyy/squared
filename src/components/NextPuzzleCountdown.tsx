import { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';

function getTimeUntilMidnight(): { hours: number; minutes: number; seconds: number } {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  
  const diff = midnight.getTime() - now.getTime();
  
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diff % (1000 * 60)) / 1000);
  
  return { hours, minutes, seconds };
}

function formatCountdown(time: { hours: number; minutes: number; seconds: number }): string {
  const h = time.hours.toString().padStart(2, '0');
  const m = time.minutes.toString().padStart(2, '0');
  const s = time.seconds.toString().padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function NextPuzzleCountdown() {
  const [timeLeft, setTimeLeft] = useState(getTimeUntilMidnight);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft(getTimeUntilMidnight());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col items-center gap-1 text-muted-foreground">
      <div className="flex items-center gap-2 text-sm">
        <Clock className="w-4 h-4" />
        <span>Next puzzle in</span>
      </div>
      <span className="font-mono text-lg font-medium text-foreground">
        {formatCountdown(timeLeft)}
      </span>
    </div>
  );
}
