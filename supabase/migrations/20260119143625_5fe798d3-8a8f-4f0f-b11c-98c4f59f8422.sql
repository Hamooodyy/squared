-- Create puzzle_completions table to store completion times
CREATE TABLE public.puzzle_completions (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    puzzle_seed TEXT NOT NULL,
    completion_time INTEGER NOT NULL, -- Time in seconds
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.puzzle_completions ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read completions (for global stats)
CREATE POLICY "Anyone can view puzzle completions" 
ON public.puzzle_completions 
FOR SELECT 
USING (true);

-- Allow anyone to insert completions (anonymous submissions)
CREATE POLICY "Anyone can submit puzzle completions" 
ON public.puzzle_completions 
FOR INSERT 
WITH CHECK (true);

-- Create index on puzzle_seed for faster queries
CREATE INDEX idx_puzzle_completions_seed ON public.puzzle_completions(puzzle_seed);

-- Create index on completion_time for faster sorting
CREATE INDEX idx_puzzle_completions_time ON public.puzzle_completions(puzzle_seed, completion_time);