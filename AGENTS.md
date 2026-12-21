# Project decisions

- Daily puzzle dates, labels, countdowns, and rollover use UTC so players worldwide share one daily seed.
- Puzzle generation uses seeded Fisher–Yates shuffling, never random sort comparators, so browser engines produce identical pieces and colors.
- Generation rules depend on the requested seed date rather than the viewing device date so historical solution previews remain reproducible.
- Completion submission and statistics use the active puzzle seed passed from the game, including administrator overrides, so results match the puzzle played.
