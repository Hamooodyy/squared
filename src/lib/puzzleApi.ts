import { supabase } from '@/integrations/supabase/client';

export interface PuzzleStats {
  globalAverage: number | null;
  fastestTime: number | null;
  totalCompletions: number;
}

export async function submitCompletion(puzzleSeed: number, completionTime: number): Promise<boolean> {
  const { error } = await supabase
    .from('puzzle_completions')
    .insert({
      puzzle_seed: String(puzzleSeed),
      completion_time: completionTime,
    });

  if (error) {
    console.error('Failed to submit completion:', error);
    return false;
  }
  return true;
}

export async function getPuzzleStats(puzzleSeed: number): Promise<PuzzleStats> {
  const { data, error } = await supabase
    .from('puzzle_completions')
    .select('completion_time')
    .eq('puzzle_seed', String(puzzleSeed));

  if (error || !data || data.length === 0) {
    return {
      globalAverage: null,
      fastestTime: null,
      totalCompletions: 0,
    };
  }

  const times = data.map(d => d.completion_time);
  const sum = times.reduce((a, b) => a + b, 0);
  const average = Math.round(sum / times.length);
  const fastest = Math.min(...times);

  return {
    globalAverage: average,
    fastestTime: fastest,
    totalCompletions: times.length,
  };
}
