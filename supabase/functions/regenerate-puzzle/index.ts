import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Admin password - must match the one in AdminStats.tsx
const ADMIN_PASSWORD = 'squared2026';

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { password, date_string } = await req.json();

    // Validate admin password
    if (password !== ADMIN_PASSWORD) {
      console.log('Invalid admin password attempt');
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generate a new random seed
    const newSeed = `override-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    
    console.log(`Regenerating puzzle for ${date_string} with new seed: ${newSeed}`);

    // Create Supabase client with service role
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Upsert the seed override
    const { error } = await supabase
      .from('puzzle_seed_overrides')
      .upsert(
        { date_string, custom_seed: newSeed },
        { onConflict: 'date_string' }
      );

    if (error) {
      console.error('Failed to save seed override:', error);
      return new Response(
        JSON.stringify({ error: 'Failed to save seed override' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Successfully saved seed override for ${date_string}`);

    return new Response(
      JSON.stringify({ success: true, new_seed: newSeed }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('Error in regenerate-puzzle:', err);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});