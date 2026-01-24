import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Rate limiting: store IP -> puzzle_seed -> timestamp
const rateLimitMap = new Map<string, Map<string, number>>()

// Clean old entries every hour
const RATE_LIMIT_WINDOW_MS = 24 * 60 * 60 * 1000 // 24 hours

function getClientIP(req: Request): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 
         req.headers.get('x-real-ip') || 
         'unknown'
}

function isRateLimited(ip: string, puzzleSeed: string): boolean {
  const now = Date.now()
  
  // Clean old entries
  for (const [storedIp, puzzleMap] of rateLimitMap.entries()) {
    for (const [seed, timestamp] of puzzleMap.entries()) {
      if (now - timestamp > RATE_LIMIT_WINDOW_MS) {
        puzzleMap.delete(seed)
      }
    }
    if (puzzleMap.size === 0) {
      rateLimitMap.delete(storedIp)
    }
  }
  
  const ipMap = rateLimitMap.get(ip)
  if (!ipMap) return false
  
  const lastSubmission = ipMap.get(puzzleSeed)
  if (!lastSubmission) return false
  
  return now - lastSubmission < RATE_LIMIT_WINDOW_MS
}

function recordSubmission(ip: string, puzzleSeed: string): void {
  if (!rateLimitMap.has(ip)) {
    rateLimitMap.set(ip, new Map())
  }
  rateLimitMap.get(ip)!.set(puzzleSeed, Date.now())
}

// Validation constants
const MIN_COMPLETION_TIME_MS = 5000      // 5 seconds minimum
const MAX_COMPLETION_TIME_MS = 3600000   // 1 hour maximum

// Validate puzzle seed format (YYYY-M-D or numeric override)
function isValidSeedFormat(seed: string): boolean {
  // Accept date format like "2026-0-23" or numeric seeds from admin overrides
  const datePattern = /^\d{4}-\d{1,2}-\d{1,2}$/
  const numericPattern = /^\d+$/
  return datePattern.test(seed) || numericPattern.test(seed)
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ error: 'Method not allowed' }),
        { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { puzzle_seed, completion_time } = await req.json()

    // Validate required fields
    if (!puzzle_seed || typeof completion_time !== 'number') {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: puzzle_seed and completion_time' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Validate puzzle_seed format (accept any valid seed, don't enforce server date)
    if (!isValidSeedFormat(puzzle_seed)) {
      console.log(`Invalid puzzle seed format: ${puzzle_seed}`)
      return new Response(
        JSON.stringify({ error: 'Invalid puzzle seed format' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Validate completion time is reasonable
    if (completion_time < MIN_COMPLETION_TIME_MS) {
      console.log(`Completion time too fast: ${completion_time}ms`)
      return new Response(
        JSON.stringify({ error: 'Completion time too fast to be valid' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (completion_time > MAX_COMPLETION_TIME_MS) {
      console.log(`Completion time too slow: ${completion_time}ms`)
      return new Response(
        JSON.stringify({ error: 'Completion time exceeds maximum allowed' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Check rate limiting
    const clientIP = getClientIP(req)
    if (isRateLimited(clientIP, puzzle_seed)) {
      console.log(`Rate limited: IP ${clientIP} for puzzle ${puzzle_seed}`)
      return new Response(
        JSON.stringify({ error: 'You have already submitted a completion for this puzzle' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Create Supabase client with service role for insert
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Insert the completion
    const { error } = await supabase
      .from('puzzle_completions')
      .insert({
        puzzle_seed: puzzle_seed,
        completion_time: completion_time,
      })

    if (error) {
      console.error('Database insert error:', error)
      return new Response(
        JSON.stringify({ error: 'Failed to save completion' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Record successful submission for rate limiting
    recordSubmission(clientIP, puzzle_seed)

    console.log(`Completion recorded: IP ${clientIP}, puzzle ${puzzle_seed}, time ${completion_time}ms`)

    return new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Edge function error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
