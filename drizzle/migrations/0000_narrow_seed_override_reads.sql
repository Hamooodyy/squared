DROP POLICY IF EXISTS "Anyone can read seed overrides" ON public.puzzle_seed_overrides;

CREATE POLICY "Anyone can read current seed overrides"
ON public.puzzle_seed_overrides
FOR SELECT
TO anon, authenticated
USING (
  date_string IN (
    SELECT format(
      '%s-%s-%s',
      extract(year FROM d.day)::int,
      extract(month FROM d.day)::int - 1,
      extract(day FROM d.day)::int
    )
    FROM (
      SELECT (now() AT TIME ZONE 'utc')::date + o.n AS day
      FROM (VALUES (-1), (0), (1)) AS o(n)
    ) AS d
  )
);