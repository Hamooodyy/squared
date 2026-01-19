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

// Build adjacency map to determine which pieces touch each other
function buildAdjacencyMap(pieces: PuzzlePiece[], gridSize: number): Map<number, Set<number>> {
  const grid: number[][] = Array(gridSize).fill(null).map(() => Array(gridSize).fill(-1));
  
  // Fill grid with piece IDs
  pieces.forEach(piece => {
    piece.cells.forEach(cell => {
      if (cell.x >= 0 && cell.x < gridSize && cell.y >= 0 && cell.y < gridSize) {
        grid[cell.y][cell.x] = piece.id;
      }
    });
  });
  
  const adjacency = new Map<number, Set<number>>();
  pieces.forEach(piece => adjacency.set(piece.id, new Set()));
  
  // Check each cell for neighbors
  const directions = [
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: 0, dy: -1 },
  ];
  
  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const pieceId = grid[y][x];
      if (pieceId === -1) continue;
      
      for (const { dx, dy } of directions) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && nx < gridSize && ny >= 0 && ny < gridSize) {
          const neighborId = grid[ny][nx];
          if (neighborId !== -1 && neighborId !== pieceId) {
            adjacency.get(pieceId)!.add(neighborId);
          }
        }
      }
    }
  }
  
  return adjacency;
}

// Assign colors using graph coloring to ensure adjacent pieces have different colors
function assignColors(pieces: PuzzlePiece[], adjacencyMap: Map<number, Set<number>>): void {
  const numColors = 10;
  
  // Sort pieces by number of neighbors (most constrained first)
  const sortedPieces = [...pieces].sort((a, b) => {
    const aNeighbors = adjacencyMap.get(a.id)?.size || 0;
    const bNeighbors = adjacencyMap.get(b.id)?.size || 0;
    return bNeighbors - aNeighbors;
  });
  
  const colorAssignment = new Map<number, number>();
  
  for (const piece of sortedPieces) {
    const neighbors = adjacencyMap.get(piece.id) || new Set();
    const usedColors = new Set<number>();
    
    // Find colors used by neighbors
    for (const neighborId of neighbors) {
      const neighborColor = colorAssignment.get(neighborId);
      if (neighborColor !== undefined) {
        usedColors.add(neighborColor);
      }
    }
    
    // Find the first available color
    let assignedColor = 1;
    for (let c = 1; c <= numColors; c++) {
      if (!usedColors.has(c)) {
        assignedColor = c;
        break;
      }
    }
    
    colorAssignment.set(piece.id, assignedColor);
    piece.color = assignedColor;
  }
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
  
  // Apply graph coloring to ensure adjacent pieces have different colors
  const adjacencyMap = buildAdjacencyMap(pieces, gridSize);
  assignColors(pieces, adjacencyMap);
  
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
