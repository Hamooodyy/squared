import { act, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useDailyPuzzleDate } from '@/hooks/useDailyPuzzleDate';

afterEach(() => vi.useRealTimers());

it('refreshes an open game at midnight UTC and on returning to a suspended tab', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-21T23:59:59Z'));
  const { result, unmount } = renderHook(useDailyPuzzleDate);
  expect(result.current).toBe('2026-11-21');
  act(() => vi.advanceTimersByTime(1000));
  expect(result.current).toBe('2026-11-22');
  vi.setSystemTime(new Date('2026-12-23T10:00:00Z'));
  act(() => window.dispatchEvent(new Event('focus')));
  expect(result.current).toBe('2026-11-23');
  unmount();
});