import { supabase } from '@/integrations/supabase/client';

let cachedOverride: { dateString: string; customSeed: string } | null = null;
let cacheTimestamp = 0;
const CACHE_DURATION = 30000; // 30 seconds

export async function getSeedOverride(dateString: string): Promise<string | null> {
  const now = Date.now();
  
  // Return cached value if still valid and for the same date
  if (cachedOverride && cachedOverride.dateString === dateString && now - cacheTimestamp < CACHE_DURATION) {
    return cachedOverride.customSeed;
  }

  try {
    const { data, error } = await supabase
      .from('puzzle_seed_overrides')
      .select('custom_seed')
      .eq('date_string', dateString)
      .maybeSingle();

    if (error) {
      console.error('Failed to fetch seed override:', error);
      return null;
    }

    if (data) {
      cachedOverride = { dateString, customSeed: data.custom_seed };
      cacheTimestamp = now;
      return data.custom_seed;
    }

    return null;
  } catch (err) {
    console.error('Error fetching seed override:', err);
    return null;
  }
}

export function clearSeedOverrideCache() {
  cachedOverride = null;
  cacheTimestamp = 0;
}