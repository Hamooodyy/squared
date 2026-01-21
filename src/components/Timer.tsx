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
  // Store the start timestamp and base time in refs to avoid re-render dependencies
  const startTimestampRef = useRef<number | null>(null);
  const baseTimeRef = useRef(initialTime);
  const lastPersistedRef = useRef(initialTime);
  const [displaySeconds, setDisplaySeconds] = useState(initialTime);
  
  // Track if we've initialized from initialTime
  const initializedRef = useRef(false);

  // Initialize base time from initialTime prop (only once)
  useEffect(() => {
    if (initialTime > 0 && !initializedRef.current) {
      baseTimeRef.current = initialTime;
      setDisplaySeconds(initialTime);
      initializedRef.current = true;
    }
  }, [initialTime]);

  // Calculate current elapsed time based on timestamps
  const getCurrentTime = useCallback(() => {
    if (!startTimestampRef.current) return baseTimeRef.current;
    const elapsedMs = Date.now() - startTimestampRef.current;
    return baseTimeRef.current + Math.floor(elapsedMs / 1000);
  }, []);

  // Handle start/stop
  useEffect(() => {
    if (isRunning) {
      // Start the timer if not already started
      if (!startTimestampRef.current) {
        startTimestampRef.current = Date.now();
      }
    } else {
      // Stop the timer - save accumulated time
      if (startTimestampRef.current) {
        baseTimeRef.current = getCurrentTime();
        startTimestampRef.current = null;
      }
    }
  }, [isRunning, getCurrentTime]);

  // Use a Web Worker-style approach with setInterval that only reads timestamps
  // This interval just triggers re-renders, the actual time comes from Date.now()
  useEffect(() => {
    if (!isRunning) return;

    const updateDisplay = () => {
      const currentTime = getCurrentTime();
      setDisplaySeconds(currentTime);
      onTimeUpdate(currentTime);

      // Persist every 5 seconds
      if (onPersist && currentTime - lastPersistedRef.current >= 5) {
        onPersist(currentTime);
        lastPersistedRef.current = currentTime;
      }
    };

    // Initial update
    updateDisplay();

    // Use setInterval with a slightly shorter interval to catch up faster
    // The actual time displayed is always accurate because it's based on Date.now()
    const interval = setInterval(updateDisplay, 250);

    return () => clearInterval(interval);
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
