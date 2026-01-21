-- Create table to store puzzle seed overrides
CREATE TABLE public.puzzle_seed_overrides (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  date_string TEXT NOT NULL UNIQUE,
  custom_seed TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.puzzle_seed_overrides ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read the overrides (needed for puzzle generation)
CREATE POLICY "Anyone can read seed overrides" 
ON public.puzzle_seed_overrides 
FOR SELECT 
USING (true);

-- Only allow inserts/updates via edge function (service role)
-- No direct user access for modifications