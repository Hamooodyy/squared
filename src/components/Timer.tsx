import { useEffect, useState, useRef, useCallback } from 'react';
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
  const [displaySeconds, setDisplaySeconds] = useState(initialTime);
  const startTimeRef = useRef<number | null>(null);
  const baseTimeRef = useRef(initialTime); // Time accumulated before current run
  const lastPersistedRef = useRef(initialTime);
  const animationFrameRef = useRef<number | null>(null);

  // Update base time when initialTime changes (e.g., restored from storage)
  useEffect(() => {
    if (initialTime > 0 && baseTimeRef.current === 0) {
      baseTimeRef.current = initialTime;
      setDisplaySeconds(initialTime);
      onTimeUpdate(initialTime);
    }
  }, [initialTime, onTimeUpdate]);

  // Calculate current elapsed time
  const getCurrentTime = useCallback(() => {
    if (!startTimeRef.current) return baseTimeRef.current;
    const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
    return baseTimeRef.current + elapsed;
  }, []);

  // Use requestAnimationFrame for smooth, accurate timing
  useEffect(() => {
    if (!isRunning) {
      // When stopping, save the accumulated time
      if (startTimeRef.current) {
        baseTimeRef.current = getCurrentTime();
        startTimeRef.current = null;
      }
      return;
    }

    // Start tracking
    if (!startTimeRef.current) {
      startTimeRef.current = Date.now();
    }

    let lastSecond = getCurrentTime();

    const tick = () => {
      const currentTime = getCurrentTime();
      
      // Only update state when the second changes
      if (currentTime !== lastSecond) {
        lastSecond = currentTime;
        setDisplaySeconds(currentTime);
        onTimeUpdate(currentTime);

        // Persist every 5 seconds
        if (onPersist && currentTime - lastPersistedRef.current >= 5) {
          onPersist(currentTime);
          lastPersistedRef.current = currentTime;
        }
      }

      animationFrameRef.current = requestAnimationFrame(tick);
    };

    animationFrameRef.current = requestAnimationFrame(tick);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isRunning, onTimeUpdate, onPersist, getCurrentTime]);

  // Persist on unmount
  useEffect(() => {
    return () => {
      const currentTime = getCurrentTime();
      if (onPersist && currentTime > lastPersistedRef.current) {
        onPersist(currentTime);
      }
    };
  }, [getCurrentTime, onPersist]);

  // Priority: savedTime (already completed) > finalTime (just completed) > displaySeconds (in progress)
  const displayTime = savedTime ?? finalTime ?? displaySeconds;

  return (
    <div className="flex items-center gap-2 text-lg font-semibold text-foreground">
      <Clock className="w-5 h-5 text-muted-foreground" />
      <span className="font-mono tabular-nums">{formatTime(displayTime)}</span>
    </div>
  );
}
