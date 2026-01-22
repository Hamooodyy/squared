import { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { ShareButton } from './ShareButton';
import { Clock, Trophy, Users, Calendar } from 'lucide-react';
import { getPuzzleStats, submitCompletion, PuzzleStats } from '@/lib/puzzleApi';

interface CompletionModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  userTime: number;
  puzzleSeed: number;
  // The date-key for the currently active daily puzzle (e.g. "2026-0-22").
  // Must be provided by the game container so it stays consistent across midnight.
  puzzleSeedString: string;
  piecesCount: number;
  alreadyCompleted: boolean;
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

export function CompletionModal({
  isOpen,
  onOpenChange,
  userTime,
  puzzleSeed,
  puzzleSeedString,
  piecesCount,
  alreadyCompleted,
}: CompletionModalProps) {
  const [stats, setStats] = useState<PuzzleStats | null>(null);
  const [hasSubmitted, setHasSubmitted] = useState(false);

  // If the active puzzle changes (day rollover / refresh), reset modal state.
  useEffect(() => {
    setStats(null);
    setHasSubmitted(false);
  }, [puzzleSeedString]);

  useEffect(() => {
    if (isOpen) {
      // Only submit if this is a fresh completion (not returning to view results)
      if (!hasSubmitted && !alreadyCompleted) {
        submitCompletion(puzzleSeedString, userTime * 1000).then((success) => {
          if (success) {
            setHasSubmitted(true);
          }
        });
      }
      // Always fetch fresh stats when modal opens
      getPuzzleStats(puzzleSeedString).then(setStats);
    }
  }, [isOpen, hasSubmitted, alreadyCompleted, puzzleSeedString, userTime]);

  const isBestTime = stats?.fastestTime !== null && userTime <= stats?.fastestTime;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif text-3xl text-center">
            🎉 Puzzle Complete!
          </DialogTitle>
          <DialogDescription className="text-center text-base pt-2">
            Congratulations, you completed today's Square!
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* User's Time */}
          <div className="flex items-center gap-3 p-4 rounded-lg bg-success/10 border border-success/20">
            <Clock className="w-6 h-6 text-success" />
            <div>
              <p className="text-sm text-muted-foreground">Your Time</p>
              <p className="text-2xl font-bold text-success">{formatTime(userTime)}</p>
            </div>
            {isBestTime && (
              <span className="ml-auto text-xs font-semibold text-success bg-success/20 px-2 py-1 rounded">
                🏆 NEW BEST!
              </span>
            )}
          </div>

          {/* Stats Grid */}
          {stats && (
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                <Users className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Global Average</p>
                  <p className="text-lg font-semibold">
                    {stats.globalAverage !== null ? formatTime(stats.globalAverage) : '--'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                <Trophy className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Fastest Time</p>
                  <p className="text-lg font-semibold">
                    {stats.fastestTime !== null ? formatTime(stats.fastestTime) : '--'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Tomorrow Reminder */}
          <div className="flex items-center gap-3 p-4 rounded-lg border border-border bg-card">
            <Calendar className="w-6 h-6 text-primary" />
            <p className="font-medium">Come back tomorrow for a new challenge!</p>
          </div>

          {/* Share Button */}
          <div className="flex justify-center pt-2">
            <ShareButton time={userTime} />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
