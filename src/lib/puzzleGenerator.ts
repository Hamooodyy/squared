// Seeded random number generator
function seededRandom(seed: number) {
  const x = Math.sin(seed++) * 10000;
  return x - Math.floor(x);
}

// Get today's seed string (same for everyone globally) - used for API
export function getTodaySeedString(): string {
  const today = new Date();
  return `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`;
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

// Predefined piece templates - prioritize larger pieces to get ~10 pieces total
// Templates are sorted by size (largest first) to minimize piece count
const pieceTemplates: { x: number; y: number }[][] = [
  // 4-cell pieces (prioritized)
  [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 }, { x: 1, y: 2 }], // L-shape
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }], // Square
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 1, y: 1 }], // T-shape
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 1 }], // Z-shape
  [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 }, { x: 0, y: 3 }], // Straight 4
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }], // Horizontal 4
  // 3-cell pieces
  [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }], // Small L
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }], // Corner
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }], // Line 3
  [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 }], // Vertical 3
  // 2-cell pieces (fallback)
  [{ x: 0, y: 0 }, { x: 1, y: 0 }], // Horizontal 2
  [{ x: 0, y: 0 }, { x: 0, y: 1 }], // Vertical 2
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

// Date when unique shape constraint was introduced (2026-01-20)
// Puzzles before this date use maxShapeUsage = 2, after use maxShapeUsage = 1
const UNIQUE_SHAPE_CONSTRAINT_DATE = new Date(2026, 0, 20); // January 20, 2026

function shouldEnforceUniqueShapes(): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today >= UNIQUE_SHAPE_CONSTRAINT_DATE;
}

// Generate a solvable puzzle targeting ~10 pieces
export function generatePuzzle(seed: number): PuzzlePiece[] {
  const gridSize = 6;
  const totalCells = gridSize * gridSize; // 36 cells
  const targetPieces = 10;
  // Before constraint date: allow 2 of same shape; after: each shape must be unique
  const maxShapeUsage = shouldEnforceUniqueShapes() ? 1 : 2;
  
  const grid: number[][] = Array(gridSize).fill(null).map(() => Array(gridSize).fill(-1));
  const pieces: PuzzlePiece[] = [];
  const shapeUsageCount = new Map<string, number>(); // Track shape usage
  
  let pieceId = 0;
  let rng = seed;
  
  // Sort templates by size (largest first), with some randomization within size groups
  const getTemplatesBySize = () => {
    const sized = pieceTemplates.map(t => ({ template: t, size: t.length }));
    // Group by size and shuffle within groups
    const groups = new Map<number, typeof sized>();
    sized.forEach(item => {
      const group = groups.get(item.size) || [];
      group.push(item);
      groups.set(item.size, group);
    });
    
    // Sort groups by size descending, shuffle within each group
    const result: { x: number; y: number }[][] = [];
    [4, 3, 2].forEach(size => {
      const group = groups.get(size) || [];
      const shuffled = group.sort(() => seededRandom(rng++) - 0.5);
      shuffled.forEach(item => result.push(item.template));
    });
    
    return result;
  };
  
  // Check if a shape can still be used (hasn't exceeded max usage)
  const canUseShape = (template: { x: number; y: number }[]): boolean => {
    const signature = getCanonicalShapeSignature(template);
    const currentUsage = shapeUsageCount.get(signature) || 0;
    return currentUsage < maxShapeUsage;
  };
  
  // Record usage of a shape
  const recordShapeUsage = (template: { x: number; y: number }[]): void => {
    const signature = getCanonicalShapeSignature(template);
    const currentUsage = shapeUsageCount.get(signature) || 0;
    shapeUsageCount.set(signature, currentUsage + 1);
  };
  
  // Fill the grid with pieces
  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      if (grid[y][x] === -1) {
        // Calculate remaining cells and pieces needed
        let remainingCells = 0;
        for (let gy = 0; gy < gridSize; gy++) {
          for (let gx = 0; gx < gridSize; gx++) {
            if (grid[gy][gx] === -1) remainingCells++;
          }
        }
        const piecesNeeded = targetPieces - pieces.length;
        const idealSize = piecesNeeded > 0 ? Math.ceil(remainingCells / piecesNeeded) : 4;
        
        // Get templates sorted by size preference
        const sortedTemplates = getTemplatesBySize();
        
        // Try to find a piece that fits, preferring sizes close to ideal
        let placed = false;
        
        for (const template of sortedTemplates) {
          if (placed) break;
          
          // Skip templates too large or too small given remaining space
          if (template.length > remainingCells) continue;
          
          // Skip shapes that have already been used max times
          if (!canUseShape(template)) continue;
          
          const rotations = getRotations(template);
          const shuffledRotations = rotations.sort(() => seededRandom(rng++) - 0.5);
          
          for (const rotatedCells of shuffledRotations) {
            if (canPlacePiece(grid, rotatedCells, x, y, gridSize)) {
              const placedCells = rotatedCells.map(cell => ({
                x: x + cell.x,
                y: y + cell.y
              }));
              
              // Mark grid
              placedCells.forEach(cell => {
                grid[cell.y][cell.x] = pieceId;
              });
              
              // Record shape usage
              recordShapeUsage(template);
              
              pieces.push({
                id: pieceId,
                cells: placedCells,
                color: 1
              });
              
              pieceId++;
              placed = true;
              break;
            }
          }
        }
        
        // If still empty, place remaining cells as 2-cell pieces if possible
        // (Fallback pieces bypass shape limits since they're needed to fill the grid)
        if (!placed && grid[y][x] === -1) {
          const horizontal2Template = [{ x: 0, y: 0 }, { x: 1, y: 0 }];
          const vertical2Template = [{ x: 0, y: 0 }, { x: 0, y: 1 }];
          
          // Try horizontal 2
          if (x + 1 < gridSize && grid[y][x + 1] === -1 && canUseShape(horizontal2Template)) {
            grid[y][x] = pieceId;
            grid[y][x + 1] = pieceId;
            recordShapeUsage(horizontal2Template);
            pieces.push({
              id: pieceId,
              cells: [{ x, y }, { x: x + 1, y }],
              color: 1
            });
            pieceId++;
          } else if (y + 1 < gridSize && grid[y + 1][x] === -1 && canUseShape(vertical2Template)) {
            // Try vertical 2
            grid[y][x] = pieceId;
            grid[y + 1][x] = pieceId;
            recordShapeUsage(vertical2Template);
            pieces.push({
              id: pieceId,
              cells: [{ x, y }, { x, y: y + 1 }],
              color: 1
            });
            pieceId++;
          } else if (x + 1 < gridSize && grid[y][x + 1] === -1) {
            // Fallback: use horizontal 2 even if at limit
            grid[y][x] = pieceId;
            grid[y][x + 1] = pieceId;
            pieces.push({
              id: pieceId,
              cells: [{ x, y }, { x: x + 1, y }],
              color: 1
            });
            pieceId++;
          } else if (y + 1 < gridSize && grid[y + 1][x] === -1) {
            // Fallback: use vertical 2 even if at limit
            grid[y][x] = pieceId;
            grid[y + 1][x] = pieceId;
            pieces.push({
              id: pieceId,
              cells: [{ x, y }, { x, y: y + 1 }],
              color: 1
            });
            pieceId++;
          } else {
            // Single cell as last resort
            grid[y][x] = pieceId;
            pieces.push({
              id: pieceId,
              cells: [{ x, y }],
              color: 1
            });
            pieceId++;
          }
        }
      }
    }
  }
  
  // Assign unique colors to each piece
  assignColors(pieces);
  
  return pieces;
}

function getRotations(cells: { x: number; y: number }[]): { x: number; y: number }[][] {
  const rotations: { x: number; y: number }[][] = [cells];
  
  let current = cells;
  for (let i = 0; i < 3; i++) {
    current = current.map(cell => ({ x: -cell.y, y: cell.x }));
    // Normalize to start from 0,0
    const minX = Math.min(...current.map(c => c.x));
    const minY = Math.min(...current.map(c => c.y));
    const normalized = current.map(c => ({ x: c.x - minX, y: c.y - minY }));
    rotations.push(normalized);
  }
  
  return rotations;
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

// Shuffle pieces for initial display
export function shufflePiecePositions(pieces: PuzzlePiece[], seed: number): { piece: PuzzlePiece; shuffledPosition: { x: number; y: number } }[] {
  let rng = seed + 1000; // Different seed for shuffling
  
  return pieces.map((piece, index) => {
    // Create random offsets for display in the tray
    const row = Math.floor(index / 5);
    const col = index % 5;
    
    return {
      piece,
      shuffledPosition: {
        x: col * 80 + seededRandom(rng++) * 20 - 10,
        y: row * 80 + seededRandom(rng++) * 20 - 10
      }
    };
  });
}

export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function getTodayDateString(): string {
  const today = new Date();
  return today.toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });
}
