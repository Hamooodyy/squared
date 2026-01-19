import { useEffect, useState } from 'react';
import { formatTime } from '@/lib/puzzleGenerator';
import { Clock } from 'lucide-react';

interface TimerProps {
  isRunning: boolean;
  onTimeUpdate: (time: number) => void;
  finalTime?: number;
  savedTime?: number | null;
}

export function Timer({ isRunning, onTimeUpdate, finalTime, savedTime }: TimerProps) {
  const [time, setTime] = useState(0);

  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      setTime(prev => {
        const newTime = prev + 1;
        onTimeUpdate(newTime);
        return newTime;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, onTimeUpdate]);

  // Priority: savedTime (already completed) > finalTime (just completed) > time (in progress)
  const displayTime = savedTime ?? finalTime ?? time;

  return (
    <div className="flex items-center gap-2 text-lg font-semibold text-foreground">
      <Clock className="w-5 h-5 text-muted-foreground" />
      <span className="font-mono tabular-nums">{formatTime(displayTime)}</span>
    </div>
  );
}
