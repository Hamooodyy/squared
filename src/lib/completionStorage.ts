interface CompletionData {
  completedAt: number;
  time: number;
}

interface TimerState {
  startedAt: number; // timestamp when timer started
  elapsedBeforePause: number; // accumulated time before any pause
}

const STORAGE_KEY_PREFIX = 'puzzleCompletion_';
const TIMER_STATE_PREFIX = 'puzzleTimerState_';

function getStorageKey(seed: number): string {
  return `${STORAGE_KEY_PREFIX}${seed}`;
}

function getTimerStateKey(seed: number): string {
  return `${TIMER_STATE_PREFIX}${seed}`;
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
    // Clear timer state since puzzle is complete
    clearTimerState(seed);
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

// Timer state persistence
export function saveTimerState(seed: number, elapsedSeconds: number): void {
  try {
    const state: TimerState = {
      startedAt: Date.now(),
      elapsedBeforePause: elapsedSeconds,
    };
    localStorage.setItem(getTimerStateKey(seed), JSON.stringify(state));
  } catch {
    console.warn('Could not save timer state to localStorage');
  }
}

export function getTimerState(seed: number): { elapsedSeconds: number; hasStarted: boolean } | null {
  try {
    const data = localStorage.getItem(getTimerStateKey(seed));
    if (!data) return null;
    const state: TimerState = JSON.parse(data);
    // Calculate total elapsed time: saved elapsed + time since last save
    const timeSinceLastSave = Math.floor((Date.now() - state.startedAt) / 1000);
    return {
      elapsedSeconds: state.elapsedBeforePause + timeSinceLastSave,
      hasStarted: true,
    };
  } catch {
    return null;
  }
}

export function clearTimerState(seed: number): void {
  try {
    localStorage.removeItem(getTimerStateKey(seed));
  } catch {
    console.warn('Could not clear timer state from localStorage');
  }
}
