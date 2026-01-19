import { PuzzlePiece } from '@/lib/puzzleGenerator';

interface PuzzleBoardProps {
  gridSize: number;
  cellSize: number;
  placedPieces: Map<number, { x: number; y: number }>;
  pieces: PuzzlePiece[];
  onDrop: (x: number, y: number) => void;
  onPiecePickup: (piece: PuzzlePiece) => void;
  isComplete: boolean;
}

const pieceColors: Record<number, string> = {
  1: 'bg-piece-1',
  2: 'bg-piece-2',
  3: 'bg-piece-3',
  4: 'bg-piece-4',
  5: 'bg-piece-5',
  6: 'bg-piece-6',
  7: 'bg-piece-7',
  8: 'bg-piece-8',
  9: 'bg-piece-9',
  10: 'bg-piece-10',
};

export function PuzzleBoard({
  gridSize,
  cellSize,
  placedPieces,
  pieces,
  onDrop,
  onPiecePickup,
  isComplete,
}: PuzzleBoardProps) {
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) / cellSize);
    const y = Math.floor((e.clientY - rect.top) / cellSize);
    onDrop(x, y);
  };

  const boardSize = gridSize * cellSize;

  // Build a grid showing placed pieces with piece reference
  const grid: ({ color: number; pieceId: number } | null)[][] = Array(gridSize)
    .fill(null)
    .map(() => Array(gridSize).fill(null));

  placedPieces.forEach((position, pieceId) => {
    const piece = pieces.find(p => p.id === pieceId);
    if (piece) {
      piece.cells.forEach(cell => {
        const gridX = position.x + cell.x - Math.min(...piece.cells.map(c => c.x));
        const gridY = position.y + cell.y - Math.min(...piece.cells.map(c => c.y));
        if (gridX >= 0 && gridX < gridSize && gridY >= 0 && gridY < gridSize) {
          grid[gridY][gridX] = { color: piece.color, pieceId: piece.id };
        }
      });
    }
  });

  const handleCellClick = (x: number, y: number) => {
    const cell = grid[y]?.[x];
    if (cell) {
      const piece = pieces.find(p => p.id === cell.pieceId);
      if (piece) {
        onPiecePickup(piece);
      }
    }
  };

  return (
    <div
      className={`
        relative rounded-xl overflow-hidden
        bg-board border-4 border-border
        transition-all duration-500
        ${isComplete ? 'animate-celebrate animate-pulse-success' : ''}
      `}
      style={{ width: boardSize, height: boardSize }}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {/* Grid lines */}
      <div className="absolute inset-0 pointer-events-none">
        {Array.from({ length: gridSize - 1 }).map((_, i) => (
          <div key={`v-${i}`}>
            <div
              className="absolute bg-board-grid"
              style={{
                left: (i + 1) * cellSize - 1,
                top: 0,
                width: 2,
                height: boardSize,
              }}
            />
            <div
              className="absolute bg-board-grid"
              style={{
                left: 0,
                top: (i + 1) * cellSize - 1,
                width: boardSize,
                height: 2,
              }}
            />
          </div>
        ))}
      </div>

      {/* Placed pieces */}
      {grid.map((row, y) =>
        row.map((cell, x) => {
          if (cell === null) return null;
          const colorClass = pieceColors[cell.color] || 'bg-piece-1';
          return (
            <div
              key={`${x}-${y}`}
              className={`absolute ${colorClass} rounded-sm transition-all duration-300 cursor-grab hover:brightness-110`}
              style={{
                left: x * cellSize + 2,
                top: y * cellSize + 2,
                width: cellSize - 4,
                height: cellSize - 4,
              }}
              onClick={() => handleCellClick(x, y)}
              draggable
              onDragStart={(e) => {
                e.preventDefault();
                handleCellClick(x, y);
              }}
            />
          );
        })
      )}

      {/* Drop zone overlay when empty */}
      {placedPieces.size === 0 && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <p className="text-muted-foreground text-sm font-medium opacity-50">
            Drop pieces here
          </p>
        </div>
      )}
    </div>
  );
}
