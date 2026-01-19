-- Remove the permissive INSERT policy that allows direct client inserts
DROP POLICY IF EXISTS "Anyone can submit puzzle completions" ON public.puzzle_completions;

-- The edge function uses SUPABASE_SERVICE_ROLE_KEY which bypasses RLS,
-- so no new INSERT policy is needed. This ensures ALL inserts must go 
-- through the edge function which validates:
-- - Completion time is between 5 seconds and 1 hour
-- - Puzzle seed matches today's date
-- - IP-based rate limiting (1 submission per puzzle per day)