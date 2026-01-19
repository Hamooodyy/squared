interface CompletionData {
  completedAt: number;
  time: number;
}

const STORAGE_KEY_PREFIX = 'puzzleCompletion_';

function getStorageKey(seed: number): string {
  return `${STORAGE_KEY_PREFIX}${seed}`;
}

export function hasCompletedPuzzle(seed: number): boolean {
  try {
    const data = localStorage.getItem(getStorageKey(seed));
    return data !== null;
  } catch {
    return false;
  }
}

export function markPuzzleCompleted(seed: number, time: number): void {
  try {
    const data: CompletionData = {
      completedAt: Date.now(),
      time,
    };
    localStorage.setItem(getStorageKey(seed), JSON.stringify(data));
  } catch {
    // localStorage might be unavailable
    console.warn('Could not save completion to localStorage');
  }
}

export function getCompletedTime(seed: number): number | null {
  try {
    const data = localStorage.getItem(getStorageKey(seed));
    if (!data) return null;
    const parsed: CompletionData = JSON.parse(data);
    return parsed.time;
  } catch {
    return null;
  }
}
