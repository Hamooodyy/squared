import { useEffect, useState, useMemo, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Trophy, Clock, Target, TrendingUp, Lock, RefreshCw } from 'lucide-react';
import { generatePuzzleFromSeedString, getTodaySeedString, type PuzzlePiece } from '@/lib/puzzleGenerator';
import { Calendar } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { clearSeedOverrideCache } from '@/lib/seedOverride';
// Admin password - change this to your desired password
const ADMIN_PASSWORD = 'squared2026';

interface DailyStats {
  puzzle_seed: string;
  date: string;
  completions: number;
  avg_time: number;
  fastest_time: number;
}

interface OverallStats {
  totalCompletions: number;
  avgCompletionTime: number;
  fastestEver: number;
  uniquePuzzles: number;
}

// Mini puzzle solution display component
const pieceColors = [
  'bg-red-500', 'bg-blue-500', 'bg-green-500', 'bg-yellow-500', 
  'bg-purple-500', 'bg-pink-500', 'bg-orange-500', 'bg-teal-500',
  'bg-indigo-500', 'bg-cyan-500'
];

function PuzzleSolution({ seed, size = 'small' }: { seed: string; size?: 'small' | 'large' }) {
  const pieces = useMemo(() => generatePuzzleFromSeedString(seed), [seed]);
  
  // Create 6x6 grid with piece colors
  const grid: number[][] = Array(6).fill(null).map(() => Array(6).fill(-1));
  pieces.forEach((piece, index) => {
    piece.cells.forEach(cell => {
      if (cell.x >= 0 && cell.x < 6 && cell.y >= 0 && cell.y < 6) {
        grid[cell.y][cell.x] = index;
      }
    });
  });

  const cellSize = size === 'large' ? 'w-6 h-6' : 'w-[7px] h-[7px]';
  const containerSize = size === 'large' ? 'w-[156px] h-[156px]' : 'w-[48px] h-[48px]';
  
  return (
    <div className={`grid grid-cols-6 gap-px bg-border ${containerSize}`}>
      {grid.flat().map((pieceIndex, i) => (
        <div
          key={i}
          className={`${cellSize} ${pieceIndex >= 0 ? pieceColors[pieceIndex % 10] : 'bg-muted'}`}
        />
      ))}
    </div>
  );
}

// Today's puzzle preview component with regenerate button
function TodaysPuzzle({ onRegenerate }: { onRegenerate: () => void }) {
  const [todaySeed, setTodaySeed] = useState(getTodaySeedString());
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [currentSeed, setCurrentSeed] = useState<string | null>(null);
  
  const today = new Date();
  const dateStr = today.toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  // Fetch current seed override
  useEffect(() => {
    async function fetchOverride() {
      const { data } = await supabase
        .from('puzzle_seed_overrides')
        .select('custom_seed')
        .eq('date_string', getTodaySeedString())
        .maybeSingle();
      
      if (data) {
        setCurrentSeed(data.custom_seed);
        setTodaySeed(data.custom_seed);
      }
    }
    fetchOverride();
  }, []);

  const handleRegenerate = async () => {
    setIsRegenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('regenerate-puzzle', {
        body: {
          password: ADMIN_PASSWORD,
          date_string: getTodaySeedString(),
        },
      });

      if (error) {
        toast.error('Failed to regenerate puzzle');
        console.error(error);
        return;
      }

      if (data?.error) {
        toast.error(data.error);
        return;
      }

      toast.success('Puzzle regenerated! Users will see the new puzzle on refresh.');
      setTodaySeed(data.new_seed);
      setCurrentSeed(data.new_seed);
      clearSeedOverrideCache();
      onRegenerate();
    } catch (err) {
      toast.error('Failed to regenerate puzzle');
      console.error(err);
    } finally {
      setIsRegenerating(false);
    }
  };

  return (
    <Card className="border-primary/50 bg-primary/5">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <Calendar className="h-5 w-5 text-primary" />
          Today's Puzzle
        </CardTitle>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">{dateStr}</span>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleRegenerate}
            disabled={isRegenerating}
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${isRegenerating ? 'animate-spin' : ''}`} />
            {isRegenerating ? 'Regenerating...' : 'Regenerate Puzzle'}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex items-center gap-6">
        <PuzzleSolution seed={todaySeed} size="large" />
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            <span className="font-medium">Date Seed:</span>{' '}
            <code className="bg-muted px-1.5 py-0.5 rounded text-xs">{getTodaySeedString()}</code>
          </p>
          {currentSeed && (
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-orange-600">Override:</span>{' '}
              <code className="bg-orange-100 dark:bg-orange-900/30 px-1.5 py-0.5 rounded text-xs">{currentSeed}</code>
            </p>
          )}
          <p className="text-sm text-muted-foreground">
            <span className="font-medium">Pieces:</span> 10
          </p>
          <p className="text-sm text-muted-foreground">
            <span className="font-medium">Grid:</span> 6×6 (36 cells)
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function formatTime(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  if (minutes > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  }
  return `${seconds}s`;
}

export default function AdminStats() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return sessionStorage.getItem('adminAuth') === 'true';
  });
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [dailyStats, setDailyStats] = useState<DailyStats[]>([]);
  const [overallStats, setOverallStats] = useState<OverallStats | null>(null);
  const [loading, setLoading] = useState(true);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      setIsAuthenticated(true);
      sessionStorage.setItem('adminAuth', 'true');
      setAuthError('');
    } else {
      setAuthError('Incorrect password');
    }
  };

  useEffect(() => {
    async function fetchStats() {
      try {
        // Fetch all completions
        const { data, error } = await supabase
          .from('puzzle_completions')
          .select('puzzle_seed, completion_time');

        if (error) throw error;

        if (!data || data.length === 0) {
          setLoading(false);
          return;
        }

        // Group by puzzle_seed and calculate stats
        const grouped = data.reduce((acc, row) => {
          const seed = row.puzzle_seed;
          if (!acc[seed]) {
            acc[seed] = { times: [], count: 0 };
          }
          acc[seed].times.push(row.completion_time);
          acc[seed].count++;
          return acc;
        }, {} as Record<string, { times: number[]; count: number }>);

        const daily: DailyStats[] = Object.entries(grouped)
          .map(([seed, stats]) => {
            // Parse seed format "YYYY-M-D" to readable date
            const parts = seed.split('-');
            let dateStr = seed;
            if (parts.length === 3) {
              const year = parseInt(parts[0]);
              const month = parseInt(parts[1]);
              const day = parseInt(parts[2]);
              const date = new Date(year, month, day);
              dateStr = date.toLocaleDateString('en-US', { 
                weekday: 'short', 
                year: 'numeric', 
                month: 'short', 
                day: 'numeric' 
              });
            }
            return {
              puzzle_seed: seed,
              date: dateStr,
              completions: stats.count,
              avg_time: stats.times.reduce((a, b) => a + b, 0) / stats.times.length,
              fastest_time: Math.min(...stats.times),
            };
          })
          .sort((a, b) => b.puzzle_seed.localeCompare(a.puzzle_seed));

        setDailyStats(daily);

        // Calculate overall stats
        const allTimes = data.map(d => d.completion_time);
        setOverallStats({
          totalCompletions: data.length,
          avgCompletionTime: allTimes.reduce((a, b) => a + b, 0) / allTimes.length,
          fastestEver: Math.min(...allTimes),
          uniquePuzzles: Object.keys(grouped).length,
        });
      } catch (err) {
        console.error('Failed to fetch stats:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, []);

  // Password gate - show login form if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5" />
              Admin Access
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <Input
                type="password"
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
              />
              {authError && (
                <p className="text-sm text-destructive">{authError}</p>
              )}
              <Button type="submit" className="w-full">
                Access Dashboard
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading stats...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold text-foreground">Puzzle Stats Dashboard</h1>

        {/* Today's Puzzle Solution */}
        <TodaysPuzzle onRegenerate={() => {
          // Force a re-render by triggering stats refresh
          setLoading(true);
          setTimeout(() => setLoading(false), 100);
        }} />

        {/* Overall Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Completions</CardTitle>
              <Target className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{overallStats?.totalCompletions ?? 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg Completion Time</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {overallStats ? formatTime(overallStats.avgCompletionTime) : '-'}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Fastest Ever</CardTitle>
              <Trophy className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {overallStats ? formatTime(overallStats.fastestEver) : '-'}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Unique Puzzles</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{overallStats?.uniquePuzzles ?? 0}</div>
            </CardContent>
          </Card>
        </div>

        {/* Daily Stats Table */}
        <Card>
          <CardHeader>
            <CardTitle>Stats by Puzzle</CardTitle>
          </CardHeader>
          <CardContent>
            {dailyStats.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No completions yet</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead className="font-mono text-xs">Seed</TableHead>
                    <TableHead>Solution</TableHead>
                    <TableHead className="text-right">Completions</TableHead>
                    <TableHead className="text-right">Avg Time</TableHead>
                    <TableHead className="text-right">Fastest Time</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dailyStats.map((stat) => (
                    <TableRow key={stat.puzzle_seed}>
                      <TableCell>{stat.date}</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">{stat.puzzle_seed}</TableCell>
                      <TableCell>
                        <PuzzleSolution seed={stat.puzzle_seed} />
                      </TableCell>
                      <TableCell className="text-right">{stat.completions}</TableCell>
                      <TableCell className="text-right">{formatTime(stat.avg_time)}</TableCell>
                      <TableCell className="text-right">{formatTime(stat.fastest_time)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
