import { describe, it, expect } from 'vitest';
import { buildDailyStats } from '@/lib/adminStats';

describe('buildDailyStats descending date sorting', () => {
  it('sorts single-digit and double-digit days and months chronologically descending', () => {
    const stats = buildDailyStats([
      { puzzle_seed: '2026-0-9', completion_time: 10000 },
      { puzzle_seed: '2026-0-23', completion_time: 12000 },
      { puzzle_seed: '2026-9-1', completion_time: 15000 },
      { puzzle_seed: '2026-10-1', completion_time: 11000 },
      { puzzle_seed: '2025-11-31', completion_time: 14000 },
    ]);

    expect(stats.map((s) => s.puzzle_seed)).toEqual([
      '2026-10-1',
      '2026-9-1',
      '2026-0-23',
      '2026-0-9',
      '2025-11-31',
    ]);
  });

  it('sorts custom override seeds by their override date or latest completion timestamp', () => {
    const stats = buildDailyStats(
      [
        { puzzle_seed: '2026-0-20', completion_time: 10000 },
        { puzzle_seed: '591658704', completion_time: 9000, created_at: '2026-01-21T12:00:00Z' },
        { puzzle_seed: '2026-0-25', completion_time: 11000 },
        { puzzle_seed: '999999999', completion_time: 8000, created_at: '2026-01-22T15:00:00Z' },
      ],
      [{ custom_seed: '591658704', date_string: '2026-0-21' }],
    );

    expect(stats.map((s) => s.puzzle_seed)).toEqual([
      '2026-0-25',
      '999999999',
      '591658704',
      '2026-0-20',
    ]);
  });

  it('dates an override puzzle from its seed when its override record is not readable', () => {
    const stats = buildDailyStats(
      [
        { puzzle_seed: '2026-0-22', completion_time: 10000 },
        // Created 2026-01-21T12:31:17Z
        { puzzle_seed: 'override-1768998677482-0noeq6', completion_time: 9000, created_at: '2026-01-25T09:00:00Z' },
        { puzzle_seed: '2026-0-20', completion_time: 11000 },
      ],
      [],
    );

    expect(stats.map((s) => s.puzzle_seed)).toEqual([
      '2026-0-22',
      'override-1768998677482-0noeq6',
      '2026-0-20',
    ]);
    expect(stats[1].date).toBe('Wed, Jan 21, 2026');
  });
});
