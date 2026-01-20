import { useEffect, useState, useRef } from 'react';
import { formatTime } from '@/lib/puzzleGenerator';
import { Clock } from 'lucide-react';

interface TimerProps {
  isRunning: boolean;
  onTimeUpdate: (time: number) => void;
  finalTime?: number;
  savedTime?: number | null;
  initialTime?: number;
  onPersist?: (time: number) => void;
}

export function Timer({ isRunning, onTimeUpdate, finalTime, savedTime, initialTime = 0, onPersist }: TimerProps) {
  const [time, setTime] = useState(initialTime);
  const lastPersistedRef = useRef(initialTime);

  // Update time when initialTime changes (e.g., restored from storage)
  useEffect(() => {
    if (initialTime > 0 && time === 0) {
      setTime(initialTime);
      onTimeUpdate(initialTime);
    }
  }, [initialTime, time, onTimeUpdate]);

  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      setTime(prev => {
        const newTime = prev + 1;
        onTimeUpdate(newTime);
        
        // Persist every 5 seconds to avoid excessive writes
        if (onPersist && newTime - lastPersistedRef.current >= 5) {
          onPersist(newTime);
          lastPersistedRef.current = newTime;
        }
        
        return newTime;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, onTimeUpdate, onPersist]);

  // Persist on unmount or when timer stops
  useEffect(() => {
    return () => {
      if (onPersist && time > lastPersistedRef.current) {
        onPersist(time);
      }
    };
  }, [time, onPersist]);

  // Priority: savedTime (already completed) > finalTime (just completed) > time (in progress)
  const displayTime = savedTime ?? finalTime ?? time;

  return (
    <div className="flex items-center gap-2 text-lg font-semibold text-foreground">
      <Clock className="w-5 h-5 text-muted-foreground" />
      <span className="font-mono tabular-nums">{formatTime(displayTime)}</span>
    </div>
  );
}
