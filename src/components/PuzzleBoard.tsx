import { useState, useCallback, forwardRef, useImperativeHandle, useRef } from 'react';
import { PuzzlePiece } from '@/lib/puzzleGenerator';

interface PuzzleBoardProps {
  gridSize: number;
  cellSize: number;
  placedPieces: Map<number, { x: number; y: number }>;
  pieces: PuzzlePiece[];
  draggingPiece: PuzzlePiece | null;
  draggingFromBoardId: number | null;
  onDrop: (x: number, y: number) => void;
  onDragStart: (e: React.DragEvent | React.TouchEvent, piece: PuzzlePiece) => void;
  onDragEnd: () => void;
  onTouchMove?: (e: React.TouchEvent, piece: PuzzlePiece) => void;
  isComplete: boolean;
  touchPosition?: { x: number; y: number } | null;
}

export interface PuzzleBoardRef {
  getBoardRect: () => DOMRect | null;
  getGridPosition: (clientX: number, clientY: number, piece?: PuzzlePiece | null) => { x: number; y: number } | null;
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
  11: 'bg-piece-11',
  12: 'bg-piece-12',
  13: 'bg-piece-13',
  14: 'bg-piece-14',
  15: 'bg-piece-15',
};

export const PuzzleBoard = forwardRef<PuzzleBoardRef, PuzzleBoardProps>(({
  gridSize,
  cellSize,
  placedPieces,
  pieces,
  draggingPiece,
  draggingFromBoardId,
  onDrop,
  onDragStart,
  onDragEnd,
  onTouchMove,
  isComplete,
  touchPosition,
}, ref) => {
  const boardRef = useRef<HTMLDivElement>(null);
  const [hoverPosition, setHoverPosition] = useState<{ x: number; y: number } | null>(null);
  const [hoveredPieceId, setHoveredPieceId] = useState<number | null>(null);

  const gap = 2;
  const innerCellSize = cellSize - gap;
  const borderPx = 4;
  const contentSize = gridSize * cellSize;
  const outerSize = contentSize + borderPx * 2;

  const getGridXYFromClient = useCallback((clientX: number, clientY: number, piece?: PuzzlePiece | null) => {
    if (!boardRef.current) return null;
    const rect = boardRef.current.getBoundingClientRect();
    
    // Calculate piece dimensions for center offset
    let offsetX = 0;
    let offsetY = 0;
    if (piece) {
      const minX = Math.min(...piece.cells.map(c => c.x));
      const maxX = Math.max(...piece.cells.map(c => c.x));
      const minY = Math.min(...piece.cells.map(c => c.y));
      const maxY = Math.max(...piece.cells.map(c => c.y));
      const pieceWidth = (maxX - minX + 1) * cellSize;
      const pieceHeight = (maxY - minY + 1) * cellSize;
      // Offset to place piece so cursor is at center
      offsetX = pieceWidth / 2;
      offsetY = pieceHeight / 2;
    }
    
    const localX = clientX - rect.left - borderPx - offsetX + cellSize / 2;
    const localY = clientY - rect.top - borderPx - offsetY + cellSize / 2;

    const x = Math.floor(localX / cellSize);
    const y = Math.floor(localY / cellSize);

    if (x < 0 || x >= gridSize || y < 0 || y >= gridSize) return null;
    return { x, y };
  }, [borderPx, cellSize, gridSize]);

  const getGridXY = useCallback((e: React.DragEvent) => {
    return getGridXYFromClient(e.clientX, e.clientY, draggingPiece);
  }, [getGridXYFromClient, draggingPiece]);

  useImperativeHandle(ref, () => ({
    getBoardRect: () => boardRef.current?.getBoundingClientRect() ?? null,
    getGridPosition: getGridXYFromClient,
  }));

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setHoverPosition(getGridXY(e));
  }, [getGridXY]);

  const handleDragLeave = useCallback(() => {
    setHoverPosition(null);
  }, []);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const pos = getGridXY(e);
    setHoverPosition(null);
    if (!pos) return;
    onDrop(pos.x, pos.y);
  };

  // Build a grid showing placed pieces with piece reference
  const grid: ({ color: number; pieceId: number } | null)[][] = Array(gridSize)
    .fill(null)
    .map(() => Array(gridSize).fill(null));

  placedPieces.forEach((position, pieceId) => {
    const piece = pieces.find(p => p.id === pieceId);
    if (piece) {
      const minX = Math.min(...piece.cells.map(c => c.x));
      const minY = Math.min(...piece.cells.map(c => c.y));
      piece.cells.forEach(cell => {
        const gridX = position.x + cell.x - minX;
        const gridY = position.y + cell.y - minY;
        if (gridX >= 0 && gridX < gridSize && gridY >= 0 && gridY < gridSize) {
          grid[gridY][gridX] = { color: piece.color, pieceId: piece.id };
        }
      });
    }
  });

  // Calculate touch hover position
  const touchHoverPosition = touchPosition && boardRef.current && draggingPiece
    ? getGridXYFromClient(touchPosition.x, touchPosition.y, draggingPiece)
    : null;

  // Use touch position for hover if available, otherwise use mouse hover
  const effectiveHoverPosition = touchHoverPosition ?? hoverPosition;

  // Calculate hover preview cells
  const getHoverCells = (): { x: number; y: number; valid: boolean }[] => {
    if (!effectiveHoverPosition || !draggingPiece) return [];
    
    const piece = draggingPiece;
    const minX = Math.min(...piece.cells.map(c => c.x));
    const minY = Math.min(...piece.cells.map(c => c.y));
    
    // Build occupied grid (excluding the dragging piece)
    const occupiedGrid: boolean[][] = Array(gridSize)
      .fill(null)
      .map(() => Array(gridSize).fill(false));
    
    placedPieces.forEach((position, pieceId) => {
      if (pieceId !== piece.id) {
        const otherPiece = pieces.find(p => p.id === pieceId);
        if (otherPiece) {
          const otherMinX = Math.min(...otherPiece.cells.map(c => c.x));
          const otherMinY = Math.min(...otherPiece.cells.map(c => c.y));
          otherPiece.cells.forEach(cell => {
            const gx = position.x + cell.x - otherMinX;
            const gy = position.y + cell.y - otherMinY;
            if (gx >= 0 && gx < gridSize && gy >= 0 && gy < gridSize) {
              occupiedGrid[gy][gx] = true;
            }
          });
        }
      }
    });
    
    return piece.cells.map(cell => {
      const gridX = effectiveHoverPosition.x + cell.x - minX;
      const gridY = effectiveHoverPosition.y + cell.y - minY;
      const inBounds = gridX >= 0 && gridX < gridSize && gridY >= 0 && gridY < gridSize;
      const overlapping = inBounds && occupiedGrid[gridY]?.[gridX];
      return { x: gridX, y: gridY, valid: inBounds && !overlapping };
    });
  };

  const hoverCells = getHoverCells();
  const allValid = hoverCells.length > 0 && hoverCells.every(c => c.valid);

  const handlePieceDragStart = (e: React.DragEvent, piece: PuzzlePiece) => {
    // Create a custom drag image
    const cells = piece.cells;
    const minX = Math.min(...cells.map(c => c.x));
    const minY = Math.min(...cells.map(c => c.y));
    const maxX = Math.max(...cells.map(c => c.x));
    const maxY = Math.max(...cells.map(c => c.y));
    const width = (maxX - minX + 1) * cellSize;
    const height = (maxY - minY + 1) * cellSize;
    
    const dragImage = document.createElement('div');
    dragImage.style.position = 'absolute';
    dragImage.style.top = '-9999px';
    dragImage.style.left = '-9999px';
    dragImage.style.width = `${width}px`;
    dragImage.style.height = `${height}px`;
    
    cells.forEach(cell => {
      const cellDiv = document.createElement('div');
      cellDiv.style.position = 'absolute';
      cellDiv.style.left = `${(cell.x - minX) * cellSize + gap / 2}px`;
      cellDiv.style.top = `${(cell.y - minY) * cellSize + gap / 2}px`;
      cellDiv.style.width = `${innerCellSize}px`;
      cellDiv.style.height = `${innerCellSize}px`;
      cellDiv.style.borderRadius = '4px';
      // Get computed color from CSS variable
      const colorMap: Record<number, string> = {
        1: 'hsl(0, 80%, 60%)',
        2: 'hsl(30, 90%, 55%)',
        3: 'hsl(50, 95%, 50%)',
        4: 'hsl(80, 65%, 45%)',
        5: 'hsl(140, 60%, 42%)',
        6: 'hsl(175, 70%, 45%)',
        7: 'hsl(195, 85%, 50%)',
        8: 'hsl(220, 75%, 55%)',
        9: 'hsl(255, 65%, 60%)',
        10: 'hsl(280, 60%, 58%)',
        11: 'hsl(310, 65%, 55%)',
        12: 'hsl(340, 75%, 58%)',
        13: 'hsl(15, 85%, 52%)',
        14: 'hsl(95, 55%, 48%)',
        15: 'hsl(205, 70%, 48%)',
      };
      cellDiv.style.backgroundColor = colorMap[piece.color] || 'hsl(0, 80%, 60%)';
      dragImage.appendChild(cellDiv);
    });
    
    document.body.appendChild(dragImage);
    e.dataTransfer.setDragImage(dragImage, width / 2, height / 2);
    
    setTimeout(() => {
      document.body.removeChild(dragImage);
    }, 0);
    
    onDragStart(e, piece);
  };

  const handlePieceTouchStart = (e: React.TouchEvent, piece: PuzzlePiece) => {
    e.preventDefault();
    onDragStart(e, piece);
  };

  const handlePieceTouchMove = (e: React.TouchEvent, piece: PuzzlePiece) => {
    e.preventDefault();
    onTouchMove?.(e, piece);
  };

  const handlePieceTouchEnd = (e: React.TouchEvent) => {
    e.preventDefault();
    onDragEnd();
  };

  return (
    <div
      ref={boardRef}
      className={`
        relative rounded-xl overflow-hidden
        bg-board border-4 border-border
        transition-all duration-500
        ${isComplete ? 'animate-celebrate animate-pulse-success' : ''}
      `}
      style={{ width: outerSize, height: outerSize }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* CSS Grid for uniform cells */}
      <div 
        className="absolute inset-0 grid pointer-events-none border border-board-grid box-border"
        style={{
          gridTemplateColumns: `repeat(${gridSize}, ${cellSize}px)`,
          gridTemplateRows: `repeat(${gridSize}, ${cellSize}px)`,
        }}
      >
        {/* Empty grid cells with borders */}
        {Array.from({ length: gridSize * gridSize }).map((_, index) => {
          const x = index % gridSize;
          const y = Math.floor(index / gridSize);
          const isRightEdge = x === gridSize - 1;
          const isBottomEdge = y === gridSize - 1;
          
          return (
            <div
              key={`cell-${x}-${y}`}
              className={`
                ${!isRightEdge ? 'border-r' : ''} 
                ${!isBottomEdge ? 'border-b' : ''} 
                border-board-grid
              `}
            />
          );
        })}
      </div>

      {/* Hover preview */}
      {hoverCells.map((cell, index) => {
        if (cell.x < 0 || cell.x >= gridSize || cell.y < 0 || cell.y >= gridSize) return null;
        return (
          <div
            key={`hover-${index}`}
            className={`absolute rounded-sm pointer-events-none transition-all duration-100 ${
              allValid 
                ? 'bg-success/30 border-2 border-success/50' 
                : 'bg-destructive/30 border-2 border-destructive/50'
            }`}
            style={{
              left: cell.x * cellSize + gap / 2,
              top: cell.y * cellSize + gap / 2,
              width: innerCellSize,
              height: innerCellSize,
            }}
          />
        );
      })}

      {/* Placed pieces */}
      {grid.map((row, y) =>
        row.map((cell, x) => {
          if (cell === null) return null;
          const colorClass = pieceColors[cell.color] || 'bg-piece-1';
          const piece = pieces.find(p => p.id === cell.pieceId);
          const isDraggingThis = draggingFromBoardId === cell.pieceId;
          const isHovered = hoveredPieceId === cell.pieceId;
          
          return (
            <div
              key={`${x}-${y}`}
              className={`
                absolute ${colorClass} rounded-sm transition-all duration-150 cursor-grab active:cursor-grabbing
                ${isDraggingThis ? 'opacity-30' : 'hover:brightness-110'}
                ${isHovered && !isDraggingThis ? 'ring-2 ring-white ring-offset-1 ring-offset-transparent brightness-110' : ''}
              `}
              style={{
                left: x * cellSize + gap / 2,
                top: y * cellSize + gap / 2,
                width: innerCellSize,
                height: innerCellSize,
                touchAction: 'none',
              }}
              draggable={!isDraggingThis}
              onDragStart={(e) => {
                if (piece && !isDraggingThis) {
                  handlePieceDragStart(e, piece);
                }
              }}
              onDragEnd={onDragEnd}
              onTouchStart={(e) => {
                if (piece) {
                  handlePieceTouchStart(e, piece);
                }
              }}
              onTouchEnd={handlePieceTouchEnd}
              onMouseEnter={() => setHoveredPieceId(cell.pieceId)}
              onMouseLeave={() => setHoveredPieceId(null)}
            />
          );
        })
      )}
    </div>
  );
});

PuzzleBoard.displayName = 'PuzzleBoard';
