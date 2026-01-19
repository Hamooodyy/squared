import { supabase } from '@/integrations/supabase/client';

export interface PuzzleStats {
  globalAverage: number | null;
  fastestTime: number | null;
  totalCompletions: number;
}

export async function submitCompletion(puzzleSeed: string, completionTime: number): Promise<boolean> {
  try {
    const { data, error } = await supabase.functions.invoke('submit-completion', {
      body: {
        puzzle_seed: puzzleSeed,
        completion_time: completionTime,
      },
    });

    if (error) {
      console.error('Failed to submit completion:', error);
      return false;
    }

    // Check for application-level errors in the response
    if (data?.error) {
      console.error('Submission rejected:', data.error);
      return false;
    }

    return true;
  } catch (err) {
    console.error('Failed to submit completion:', err);
    return false;
  }
}

export async function getPuzzleStats(puzzleSeed: string): Promise<PuzzleStats> {
  const { data, error } = await supabase
    .from('puzzle_completions')
    .select('completion_time')
    .eq('puzzle_seed', puzzleSeed);

  if (error || !data || data.length === 0) {
    return {
      globalAverage: null,
      fastestTime: null,
      totalCompletions: 0,
    };
  }

  // Times are stored in milliseconds, convert to seconds for display
  const times = data.map(d => Math.round(d.completion_time / 1000));
  const sum = times.reduce((a, b) => a + b, 0);
  const average = Math.round(sum / times.length);
  const fastest = Math.min(...times);

  return {
    globalAverage: average,
    fastestTime: fastest,
    totalCompletions: times.length,
  };
}
