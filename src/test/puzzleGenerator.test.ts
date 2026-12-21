import { describe, expect, it, vi, afterEach } from 'vitest';
import { generatePuzzleFromSeedString, getTodaySeedString, getTodayDateString, getMillisecondsUntilNextPuzzle, shufflePiecesOrder } from '@/lib/puzzleGenerator';

afterEach(() => vi.useRealTimers());

describe('shared daily puzzle', () => {
  it('uses the same UTC day on either side of the world', () => {
    expect(getTodaySeedString(new Date('2026-12-21T17:18:00-05:00'))).toBe('2026-11-21');
    expect(getTodaySeedString(new Date('2026-12-22T11:18:00+13:00'))).toBe('2026-11-21');
    expect(getTodayDateString(new Date('2026-12-22T11:18:00+13:00'))).toBe('Monday, December 21, 2026');
  });

  it('switches exactly at midnight UTC and counts down to that instant', () => {
    expect(getTodaySeedString(new Date('2026-12-21T23:59:59Z'))).toBe('2026-11-21');
    expect(getMillisecondsUntilNextPuzzle(new Date('2026-12-21T23:59:59Z'))).toBe(1000);
    expect(getTodaySeedString(new Date('2026-12-22T00:00:00Z'))).toBe('2026-11-22');
    expect(getMillisecondsUntilNextPuzzle(new Date('2026-12-22T00:00:00Z'))).toBe(86400000);
  });

  it('generates the same seed independent of viewing date and sort engine', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-19T12:00:00Z'));
    const expected = generatePuzzleFromSeedString('2026-11-21');
    vi.setSystemTime(new Date('2027-01-01T12:00:00Z'));
    const nativeSort = Array.prototype.sort;
    // An alternate valid sorting algorithm exposes non-transitive random comparators.
    const sort = vi.spyOn(Array.prototype, 'sort').mockImplementation(function (compare) {
      if (!compare) return nativeSort.call(this);
      for (let i = 1; i < this.length; i++) {
        const item = this[i];
        let j = i - 1;
        while (j >= 0 && compare(this[j], item) > 0) {
          this[j + 1] = this[j];
          j--;
        }
        this[j + 1] = item;
      }
      return this;
    });
    try {
      expect(generatePuzzleFromSeedString('2026-11-21')).toEqual(expected);
      expect(shufflePiecesOrder(expected, 123)).toEqual(shufflePiecesOrder(expected, 123));
    } finally { sort.mockRestore(); }
  });

  it.each(['2026-11-19', '2026-11-20', '2026-11-21', '2026-11-22', 'override-1787338904554-7eq0iq'])('covers the square exactly once with ten pieces for %s', seed => {
    const pieces = generatePuzzleFromSeedString(seed);
    expect(pieces).toHaveLength(10);
    const cells = pieces.flatMap(p => p.cells.map(c => `${c.x},${c.y}`));
    expect(cells).toHaveLength(36);
    expect(new Set(cells).size).toBe(36);
    expect(pieces.every(p => p.cells.every(c => c.x >= 0 && c.x < 6 && c.y >= 0 && c.y < 6))).toBe(true);
  });
});