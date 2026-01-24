import { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog';
import { ShareButton } from './ShareButton';
import { getPuzzleStats, submitCompletion, PuzzleStats } from '@/lib/puzzleApi';
import { getTodaySeedString } from '@/lib/puzzleGenerator';

interface CompletionModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  userTime: number;
  puzzleSeed: number;
  piecesCount: number;
  alreadyCompleted: boolean;
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

function getPerformanceNote(userTime: number, stats: PuzzleStats | null): string | null {
  if (!stats) return null;
  
  const { globalAverage, fastestTime, totalCompletions } = stats;
  
  // New record
  if (fastestTime !== null && userTime <= fastestTime) {
    return "Fastest time recorded.";
  }
  
  // Compare to average
  if (globalAverage !== null) {
    const diff = userTime - globalAverage;
    const percentDiff = Math.abs(diff / globalAverage) * 100;
    
    if (diff < 0) {
      if (percentDiff > 30) return "Well ahead of the pack.";
      return "Faster than most.";
    } else if (diff > 0) {
      if (percentDiff > 50) return "A steady solve.";
      return "Right around average.";
    }
  }
  
  if (totalCompletions && totalCompletions < 5) {
    return "Early solver today.";
  }
  
  return null;
}

export function CompletionModal({
  isOpen,
  onOpenChange,
  userTime,
  puzzleSeed,
  piecesCount,
  alreadyCompleted,
}: CompletionModalProps) {
  const [stats, setStats] = useState<PuzzleStats | null>(null);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const puzzleSeedString = getTodaySeedString();

  useEffect(() => {
    if (isOpen) {
      if (!hasSubmitted && !alreadyCompleted) {
        submitCompletion(puzzleSeedString, userTime * 1000).then((success) => {
          if (success) {
            setHasSubmitted(true);
          }
        });
      }
      getPuzzleStats(puzzleSeedString).then(setStats);
    }
  }, [isOpen, hasSubmitted, alreadyCompleted, puzzleSeedString, userTime]);

  const performanceNote = getPerformanceNote(userTime, stats);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm border border-border/60 bg-background shadow-xl p-0 gap-0">
        <div className="p-6 pb-5">
          {/* Header - understated */}
          <p className="text-sm text-muted-foreground tracking-wide">
            You solved it.
          </p>
          
          {/* User's Time - Typography focused */}
          <div className="mt-4 mb-6">
            <p className="text-5xl font-serif font-medium tracking-tight text-foreground">
              {formatTime(userTime)}
            </p>
            {performanceNote && (
              <p className="mt-2 text-sm text-muted-foreground">
                {performanceNote}
              </p>
            )}
          </div>

          {/* Supporting Stats - subdued */}
          {stats && (stats.globalAverage !== null || stats.fastestTime !== null) && (
            <div className="flex gap-6 text-sm border-t border-border/40 pt-4">
              {stats.globalAverage !== null && (
                <div>
                  <p className="text-muted-foreground/70">avg</p>
                  <p className="font-medium text-muted-foreground">{formatTime(stats.globalAverage)}</p>
                </div>
              )}
              {stats.fastestTime !== null && (
                <div>
                  <p className="text-muted-foreground/70">fastest</p>
                  <p className="font-medium text-muted-foreground">{formatTime(stats.fastestTime)}</p>
                </div>
              )}
              {stats.totalCompletions !== null && stats.totalCompletions > 0 && (
                <div>
                  <p className="text-muted-foreground/70">solves</p>
                  <p className="font-medium text-muted-foreground">{stats.totalCompletions}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer - subtle actions */}
        <div className="px-6 py-4 border-t border-border/40 bg-muted/20">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground/60">
              New puzzle tomorrow
            </p>
            <ShareButton time={userTime} />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
