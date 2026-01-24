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
      <DialogContent className="sm:max-w-md border-0 bg-gradient-to-b from-background to-muted/30 shadow-2xl">
        <DialogHeader className="space-y-4 pb-2">
          <div className="mx-auto w-16 h-16 rounded-full bg-success/15 flex items-center justify-center">
            <span className="text-3xl">🎉</span>
          </div>
          <DialogTitle className="font-serif text-3xl text-center tracking-tight">
            Puzzle Complete!
          </DialogTitle>
          <DialogDescription className="text-center text-base text-muted-foreground">
            Congratulations on completing today's Square!
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* User's Time - Hero Card */}
          <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-success/20 via-success/10 to-transparent p-5 border border-success/20">
            <div className="absolute top-0 right-0 w-32 h-32 bg-success/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
            <div className="relative flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-success/20 flex items-center justify-center">
                  <Clock className="w-6 h-6 text-success" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Your Time</p>
                  <p className="text-3xl font-bold text-success tracking-tight">{formatTime(userTime)}</p>
                </div>
              </div>
              {isBestTime && (
                <div className="flex items-center gap-1.5 text-sm font-semibold text-success bg-success/20 px-3 py-1.5 rounded-full">
                  <Trophy className="w-4 h-4" />
                  <span>NEW BEST!</span>
                </div>
              )}
            </div>
          </div>

          {/* Stats Grid */}
          {stats && (
            <div className="grid grid-cols-2 gap-3">
              <div className="group relative overflow-hidden rounded-xl bg-muted/40 p-4 transition-all hover:bg-muted/60">
                <div className="flex flex-col gap-2">
                  <div className="w-9 h-9 rounded-lg bg-background/80 flex items-center justify-center shadow-sm">
                    <Users className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Avg Time</p>
                    <p className="text-xl font-bold tracking-tight">
                      {stats.globalAverage !== null ? formatTime(stats.globalAverage) : '--'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="group relative overflow-hidden rounded-xl bg-muted/40 p-4 transition-all hover:bg-muted/60">
                <div className="flex flex-col gap-2">
                  <div className="w-9 h-9 rounded-lg bg-background/80 flex items-center justify-center shadow-sm">
                    <Trophy className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Fastest</p>
                    <p className="text-xl font-bold tracking-tight">
                      {stats.fastestTime !== null ? formatTime(stats.fastestTime) : '--'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tomorrow Reminder */}
          <div className="flex items-center gap-4 p-4 rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5 text-primary" />
            </div>
            <p className="text-sm font-medium text-muted-foreground">
              Come back tomorrow for a new challenge!
            </p>
          </div>

          {/* Share Button */}
          <div className="flex justify-center pt-1">
            <ShareButton time={userTime} />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
