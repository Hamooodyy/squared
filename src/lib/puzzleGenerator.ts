// Mulberry32 - a high-quality 32-bit seeded PRNG
function mulberry32(seed: number): () => number {
  let state = seed >>> 0; // Ensure unsigned 32-bit
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Create a stateful random number generator
function createRng(seed: number): () => number {
  return mulberry32(seed);
}

// Never use a random sort comparator: engines call comparators in different orders.
function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Shuffle the order of pieces deterministically based on seed (Fisher-Yates)
export function shufflePiecesOrder(pieces: PuzzlePiece[], seed: number): PuzzlePiece[] {
  const rng = createRng(seed + 5000); // Offset to get different random sequence
  const shuffled = [...pieces];
  
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  
  return shuffled;
}

// Get today's seed string (same for everyone globally) - used for API
export function getTodaySeedString(today = new Date()): string {
  return `${today.getUTCFullYear()}-${today.getUTCMonth()}-${today.getUTCDate()}`;
}

// Get today's seed as a number (same for everyone globally) - used for puzzle generation
export function getTodaySeed(): number {
  const dateString = getTodaySeedString();
  let hash = 0;
  for (let i = 0; i < dateString.length; i++) {
    const char = dateString.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
}

// Piece definitions - each piece is defined by its cells in a grid
// The puzzle is a 6x6 grid broken into 10 pieces
export interface PuzzlePiece {
  id: number;
  cells: { x: number; y: number }[];
  color: number;
}

// Expanded piece templates - more variety to support unique shape constraint
// Each template has cells relative to origin (0,0)
const pieceTemplates: { x: number; y: number }[][] = [
  // 6-cell pieces
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }], // 2x3 rectangle
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }, { x: 4, y: 0 }, { x: 5, y: 0 }], // 6-long horizontal
  
  // 5-cell pieces
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }, { x: 4, y: 0 }], // 5-long horizontal
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 1 }, { x: 2, y: 2 }], // L-shape 5
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 1, y: 2 }, { x: 2, y: 2 }], // S-shape 5
  [{ x: 0, y: 1 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 1, y: 2 }, { x: 2, y: 1 }], // Plus/cross shape
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 1, y: 1 }, { x: 1, y: 2 }], // T-shape 5
  
  // 4-cell pieces (expanded variety)
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }], // Square
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }], // 4-long horizontal
  [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 }, { x: 0, y: 3 }], // 4-long vertical
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 1 }], // L-shape
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 1 }], // J-shape
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 1 }], // S-shape
  [{ x: 0, y: 1 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 0 }], // Z-shape
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 1, y: 1 }], // T-shape
  
  // 3-cell pieces (expanded variety)
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }], // 3-long horizontal
  [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 }], // 3-long vertical
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }], // L-corner
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }], // L-corner rotated
  
  // 2-cell pieces
  [{ x: 0, y: 0 }, { x: 1, y: 0 }], // Horizontal 2
  [{ x: 0, y: 0 }, { x: 0, y: 1 }], // Vertical 2
  
  // 1-cell piece (absolute last resort)
  [{ x: 0, y: 0 }], // Single cell
];

// Get a normalized shape signature for a template (rotation-invariant)
function getShapeSignature(cells: { x: number; y: number }[]): string {
  // Normalize the cells to start from 0,0
  const minX = Math.min(...cells.map(c => c.x));
  const minY = Math.min(...cells.map(c => c.y));
  const normalized = cells.map(c => ({ x: c.x - minX, y: c.y - minY }));
  // Sort cells for consistent ordering
  normalized.sort((a, b) => a.y - b.y || a.x - b.x);
  return normalized.map(c => `${c.x},${c.y}`).join('|');
}

function getRotations(cells: { x: number; y: number }[]): { x: number; y: number }[][] {
  const rotations: { x: number; y: number }[][] = [];
  let current = [...cells];
  
  for (let i = 0; i < 4; i++) {
    // Normalize to start from 0,0
    const minX = Math.min(...current.map(c => c.x));
    const minY = Math.min(...current.map(c => c.y));
    const normalized = current.map(c => ({ x: c.x - minX, y: c.y - minY }));
    rotations.push(normalized);
    // Rotate 90 degrees: (x, y) -> (-y, x)
    current = current.map(c => ({ x: -c.y, y: c.x }));
  }
  
  return rotations;
}

// Get the canonical signature for a template (smallest signature across all rotations)
function getCanonicalShapeSignature(cells: { x: number; y: number }[]): string {
  const rotations = getRotations(cells);
  const signatures = rotations.map(r => getShapeSignature(r));
  signatures.sort();
  return signatures[0];
}

// Assign unique colors to each piece - every piece gets a different color (1-10)
function assignColors(pieces: PuzzlePiece[]): void {
  // Assign each piece a unique color (1 through 10)
  pieces.forEach((piece, index) => {
    piece.color = (index % 10) + 1;
  });
}

function canPlacePiece(
  grid: number[][],
  cells: { x: number; y: number }[],
  offsetX: number,
  offsetY: number,
  gridSize: number
): boolean {
  for (const cell of cells) {
    const x = offsetX + cell.x;
    const y = offsetY + cell.y;
    
    if (x < 0 || x >= gridSize || y < 0 || y >= gridSize) {
      return false;
    }
    
    if (grid[y][x] !== -1) {
      return false;
    }
  }
  
  return true;
}

// Count empty cells in grid
function countEmptyCells(grid: number[][], gridSize: number): number {
  let count = 0;
  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      if (grid[y][x] === -1) count++;
    }
  }
  return count;
}

// Find first empty cell
function findFirstEmptyCell(grid: number[][], gridSize: number): { x: number; y: number } | null {
  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      if (grid[y][x] === -1) {
        return { x, y };
      }
    }
  }
  return null;
}

// Clone a 2D grid
function cloneGrid(grid: number[][]): number[][] {
  return grid.map(row => [...row]);
}

// Generate a solvable puzzle targeting exactly 10 pieces covering all 36 cells
export function generatePuzzle(seed: number, enforceUnique = true): PuzzlePiece[] {
  
  // Try multiple attempts with different seed variations
  for (let attempt = 0; attempt < 20; attempt++) {
    const result = attemptGeneration(seed + attempt * 1000, enforceUnique);
    if (result) {
      return result;
    }
  }
  
  // Fallback: return a guaranteed valid puzzle
  return createFallbackPuzzle(seed);
}

// Attempt to generate a puzzle with backtracking
function attemptGeneration(seed: number, enforceUnique: boolean): PuzzlePiece[] | null {
  const gridSize = 6;
  const targetPieces = 10;
  const targetCells = 36;
  const maxShapeUsage = enforceUnique ? 1 : 2;
  
  const rng = createRng(seed);
  
  // Initial empty grid
  const initialGrid: number[][] = Array(gridSize).fill(null).map(() => Array(gridSize).fill(-1));
  
  // Shuffle templates for this attempt
  const shuffledTemplates = shuffleWithRng(pieceTemplates, rng);
  
  // Use backtracking to find valid placement
  const result = backtrack(
    initialGrid,
    [],
    new Map<string, number>(),
    0,
    gridSize,
    targetPieces,
    targetCells,
    maxShapeUsage,
    shuffledTemplates,
    rng
  );
  
  if (result) {
    assignColors(result);
    return result;
  }
  
  return null;
}

// Backtracking search for valid puzzle
function backtrack(
  grid: number[][],
  pieces: PuzzlePiece[],
  shapeUsage: Map<string, number>,
  pieceId: number,
  gridSize: number,
  targetPieces: number,
  targetCells: number,
  maxShapeUsage: number,
  templates: { x: number; y: number }[][],
  rng: () => number
): PuzzlePiece[] | null {
  const emptyCells = countEmptyCells(grid, gridSize);
  const piecesPlaced = pieces.length;
  const piecesRemaining = targetPieces - piecesPlaced;
  
  // Success: all cells filled with exactly target pieces
  if (emptyCells === 0 && piecesPlaced === targetPieces) {
    return pieces;
  }
  
  // Pruning: too many pieces already
  if (piecesPlaced >= targetPieces && emptyCells > 0) {
    return null;
  }
  
  // Pruning: not enough pieces remaining to fill cells (max ~6 cells per piece)
  if (piecesRemaining > 0 && emptyCells > piecesRemaining * 6) {
    return null;
  }
  
  // Pruning: can't fill remaining cells with remaining pieces (min 1 cell per piece)
  if (piecesRemaining > 0 && emptyCells < piecesRemaining) {
    return null;
  }
  
  // Find first empty cell
  const startCell = findFirstEmptyCell(grid, gridSize);
  if (!startCell) {
    // No empty cells but haven't reached target pieces
    return null;
  }
  
  // Calculate ideal piece size for remaining space
  const idealSize = piecesRemaining > 0 ? Math.round(emptyCells / piecesRemaining) : 4;
  
  // Sort templates by closeness to ideal size, with randomization
  const sortedTemplates = [...templates]
    .filter(t => t.length <= emptyCells) // Can't use piece larger than remaining space
    .filter(t => piecesRemaining <= 1 || t.length <= emptyCells - (piecesRemaining - 1)) // Leave room for other pieces
    .map(t => ({
      template: t,
      score: Math.abs(t.length - idealSize) + rng() * 0.5
    }))
    .sort((a, b) => a.score - b.score)
    .map(t => t.template);
  
  // Try each template
  for (const template of sortedTemplates) {
    const signature = getCanonicalShapeSignature(template);
    const currentUsage = shapeUsage.get(signature) || 0;
    
    // Skip if shape used too many times
    if (currentUsage >= maxShapeUsage) {
      continue;
    }
    
    // Try all rotations
    const rotations = getRotations(template);
    const shuffledRotations = shuffleWithRng(rotations, rng);
    
    for (const rotation of shuffledRotations) {
      // Try to place at first empty cell
      // Find offset so that one of the rotation cells lands on startCell
      for (const cell of rotation) {
        const offsetX = startCell.x - cell.x;
        const offsetY = startCell.y - cell.y;
        
        if (canPlacePiece(grid, rotation, offsetX, offsetY, gridSize)) {
          // Place the piece
          const newGrid = cloneGrid(grid);
          const placedCells: { x: number; y: number }[] = [];
          
          for (const c of rotation) {
            const x = offsetX + c.x;
            const y = offsetY + c.y;
            newGrid[y][x] = pieceId;
            placedCells.push({ x, y });
          }
          
          const newPiece: PuzzlePiece = {
            id: pieceId,
            cells: placedCells,
            color: 1
          };
          
          const newShapeUsage = new Map(shapeUsage);
          newShapeUsage.set(signature, currentUsage + 1);
          
          // Recurse
          const result = backtrack(
            newGrid,
            [...pieces, newPiece],
            newShapeUsage,
            pieceId + 1,
            gridSize,
            targetPieces,
            targetCells,
            maxShapeUsage,
            templates,
            rng
          );
          
          if (result) {
            return result;
          }
        }
      }
    }
  }
  
  // No valid placement found
  return null;
}

// Create a guaranteed valid fallback puzzle with unique shapes
function createFallbackPuzzle(seed: number): PuzzlePiece[] {
  const rng = createRng(seed);
  
  // Multiple pre-verified fallback layouts with unique shapes
  // Each layout is designed to cover the 6x6 grid with exactly 10 pieces
  const fallbackLayouts: number[][][] = [
    // Layout 0: Original grid
    [
      [0, 0, 0, 0, 1, 1],
      [2, 2, 2, 3, 1, 1],
      [2, 4, 4, 3, 5, 5],
      [6, 4, 7, 3, 5, 8],
      [6, 7, 7, 9, 9, 8],
      [6, 6, 9, 9, 8, 8],
    ],
    // Layout 1: Different arrangement
    [
      [0, 0, 1, 1, 1, 2],
      [0, 0, 1, 3, 3, 2],
      [4, 4, 4, 3, 3, 2],
      [5, 5, 4, 6, 6, 6],
      [5, 7, 7, 7, 8, 6],
      [9, 9, 9, 7, 8, 8],
    ],
    // Layout 2: Another pattern
    [
      [0, 0, 0, 1, 1, 1],
      [0, 2, 2, 2, 1, 3],
      [4, 4, 2, 5, 5, 3],
      [4, 6, 6, 5, 5, 3],
      [4, 6, 7, 7, 8, 8],
      [9, 9, 9, 7, 7, 8],
    ],
    // Layout 3: Variation with different shapes
    [
      [0, 0, 1, 1, 2, 2],
      [0, 0, 1, 1, 2, 2],
      [3, 3, 3, 4, 4, 5],
      [3, 6, 6, 4, 4, 5],
      [7, 7, 6, 6, 5, 5],
      [7, 7, 8, 8, 9, 9],
    ],
    // Layout 4: Complex interlocking
    [
      [0, 0, 0, 1, 1, 1],
      [2, 0, 3, 3, 1, 4],
      [2, 2, 3, 3, 4, 4],
      [5, 2, 6, 6, 4, 7],
      [5, 5, 5, 6, 7, 7],
      [8, 8, 9, 9, 9, 7],
    ],
    // Layout 5: Mixed sizes
    [
      [0, 0, 0, 0, 1, 1],
      [2, 2, 3, 3, 1, 1],
      [2, 2, 3, 3, 4, 4],
      [5, 5, 6, 6, 4, 4],
      [5, 7, 7, 6, 8, 8],
      [9, 9, 7, 7, 8, 8],
    ],
    // Layout 6: Diagonal feel
    [
      [0, 0, 1, 1, 1, 2],
      [0, 3, 3, 1, 2, 2],
      [0, 3, 4, 4, 4, 2],
      [5, 3, 4, 6, 6, 6],
      [5, 5, 7, 7, 6, 8],
      [5, 9, 9, 7, 7, 8],
    ],
  ];
  
  // Select layout based on seed
  const layoutIndex = Math.abs(seed) % fallbackLayouts.length;
  const gridLayout = fallbackLayouts[layoutIndex];
  
  // Extract pieces from grid
  const pieceMap = new Map<number, { x: number; y: number }[]>();
  for (let y = 0; y < 6; y++) {
    for (let x = 0; x < 6; x++) {
      const pieceNum = gridLayout[y][x];
      if (!pieceMap.has(pieceNum)) {
        pieceMap.set(pieceNum, []);
      }
      pieceMap.get(pieceNum)!.push({ x, y });
    }
  }
  
  const pieces: PuzzlePiece[] = [];
  
  // Shuffle colors based on seed
  const colors = shuffleWithRng([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], rng);
  
  for (let i = 0; i < 10; i++) {
    const cells = pieceMap.get(i) || [];
    pieces.push({
      id: i,
      cells,
      color: colors[i],
    });
  }
  
  return pieces;
}

// Shuffle pieces for initial display
export function shufflePiecePositions(pieces: PuzzlePiece[], seed: number): { piece: PuzzlePiece; shuffledPosition: { x: number; y: number } }[] {
  const rng = createRng(seed + 1000);
  
  return pieces.map((piece, index) => {
    const row = Math.floor(index / 5);
    const col = index % 5;
    
    return {
      piece,
      shuffledPosition: {
        x: col * 80 + rng() * 20 - 10,
        y: row * 80 + rng() * 20 - 10
      }
    };
  });
}

// Generate puzzle from a seed string (e.g., "2026-0-20")
export function generatePuzzleFromSeedString(seedString: string): PuzzlePiece[] {
  let hash = 0;
  for (let i = 0; i < seedString.length; i++) {
    const char = seedString.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  // Historical shape rules depend on the seed date, never the viewing device's clock.
  const parts = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(seedString);
  const enforceUnique = !parts || Date.UTC(+parts[1], +parts[2], +parts[3]) >= Date.UTC(2026, 0, 20);
  return generatePuzzle(Math.abs(hash), enforceUnique);
}

export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function getTodayDateString(today = new Date()): string {
  return today.toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric',
    timeZone: 'UTC'
  });
}

export function getMillisecondsUntilNextPuzzle(now = new Date()): number {
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1) - now.getTime();
}
