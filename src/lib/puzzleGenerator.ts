// Seeded random number generator
function seededRandom(seed: number) {
  const x = Math.sin(seed++) * 10000;
  return x - Math.floor(x);
}

// Get today's seed (same for everyone globally)
export function getTodaySeed(): number {
  const today = new Date();
  const dateString = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`;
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

// Predefined piece templates that tessellate to form a 6x6 square
const pieceTemplates: { x: number; y: number }[][] = [
  // L-shape
  [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 }, { x: 1, y: 2 }],
  // Square
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }],
  // Line
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }],
  // T-shape
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 1, y: 1 }],
  // Z-shape
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 1 }],
  // Small L
  [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }],
  // Straight 4
  [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 }, { x: 0, y: 3 }],
  // Corner
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }],
  // Single + 2
  [{ x: 0, y: 0 }, { x: 1, y: 0 }],
  // Single
  [{ x: 0, y: 0 }],
];

// Assign unique colors to each piece - every piece gets a different color
function assignColors(pieces: PuzzlePiece[]): void {
  // Assign each piece a unique color (1 through n)
  pieces.forEach((piece, index) => {
    piece.color = (index % 15) + 1;
  });
}

// Generate a solvable puzzle by placing pieces on a grid
export function generatePuzzle(seed: number): PuzzlePiece[] {
  const gridSize = 6;
  const grid: number[][] = Array(gridSize).fill(null).map(() => Array(gridSize).fill(-1));
  const pieces: PuzzlePiece[] = [];
  
  let pieceId = 0;
  let rng = seed;
  
  // Fill the grid with pieces
  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      if (grid[y][x] === -1) {
        // Find a piece that fits
        const shuffledTemplates = [...pieceTemplates].sort(() => seededRandom(rng++) - 0.5);
        
        for (const template of shuffledTemplates) {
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
              
              pieces.push({
                id: pieceId,
                cells: placedCells,
                color: 1 // Temporary, will be assigned by graph coloring
              });
              
              pieceId++;
              break;
            }
          }
          
          if (grid[y][x] !== -1) break;
        }
        
        // If still empty, place a single cell
        if (grid[y][x] === -1) {
          grid[y][x] = pieceId;
          pieces.push({
            id: pieceId,
            cells: [{ x, y }],
            color: 1 // Temporary
          });
          pieceId++;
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
