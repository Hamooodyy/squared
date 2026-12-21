export interface CompletionRow {
  puzzle_seed: string;
  completion_time: number;
  created_at?: string | null;
}

export interface SeedOverrideRow {
  custom_seed: string;
  date_string: string;
}

export interface DailyStats {
  puzzle_seed: string;
  date: string;
  sortTimestamp: number;
  completions: number;
  avg_time: number;
  fastest_time: number;
}

export function parseSeedDate(seed: string): Date | null {
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(seed.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;

  const date = new Date(year, month, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

// Override seeds look like "override-<creation time in ms>-<random>". Only the
// current day's override row is readable, so older ones get their date from
// the seed itself.
export function parseOverrideSeedDate(seed: string): Date | null {
  const match = /^override-(\d{12,14})-/.exec(seed.trim());
  if (!match) return null;

  const created = new Date(Number(match[1]));
  if (Number.isNaN(created.getTime())) return null;

  return new Date(
    created.getUTCFullYear(),
    created.getUTCMonth(),
    created.getUTCDate(),
  );
}

function formatDisplayDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function buildDailyStats(
  rows: CompletionRow[],
  overrides: SeedOverrideRow[] = [],
): DailyStats[] {
  const overrideDateMap = new Map<string, string>();
  for (const override of overrides) {
    overrideDateMap.set(override.custom_seed, override.date_string);
  }

  const grouped = new Map<
    string,
    { times: number[]; count: number; latestCreatedAt: number }
  >();

  for (const row of rows) {
    const existing = grouped.get(row.puzzle_seed);
    const createdAtMs = row.created_at ? Date.parse(row.created_at) : NaN;
    const validCreatedAt = Number.isFinite(createdAtMs) ? createdAtMs : 0;

    if (existing) {
      existing.times.push(row.completion_time);
      existing.count += 1;
      if (validCreatedAt > existing.latestCreatedAt) {
        existing.latestCreatedAt = validCreatedAt;
      }
    } else {
      grouped.set(row.puzzle_seed, {
        times: [row.completion_time],
        count: 1,
        latestCreatedAt: validCreatedAt,
      });
    }
  }

  return Array.from(grouped.entries())
    .map(([seed, stats]) => {
      const overrideDateString = overrideDateMap.get(seed);
      const parsedDate =
        parseSeedDate(seed) ??
        (overrideDateString ? parseSeedDate(overrideDateString) : null) ??
        parseOverrideSeedDate(seed);

      const dateStr = parsedDate ? formatDisplayDate(parsedDate) : seed;
      const sortTimestamp = parsedDate
        ? parsedDate.getTime()
        : stats.latestCreatedAt;

      return {
        puzzle_seed: seed,
        date: dateStr,
        sortTimestamp,
        completions: stats.count,
        avg_time: stats.times.reduce((a, b) => a + b, 0) / stats.times.length,
        fastest_time: Math.min(...stats.times),
      };
    })
    .sort((a, b) => {
      if (b.sortTimestamp !== a.sortTimestamp) {
        return b.sortTimestamp - a.sortTimestamp;
      }
      return b.puzzle_seed.localeCompare(a.puzzle_seed);
    });
}