import { useMemo } from 'react';
import { PuzzlePiece as PuzzlePieceType } from '@/lib/puzzleGenerator';

interface PuzzlePieceProps {
  piece: PuzzlePieceType;
  cellSize: number;
  isPlaced: boolean;
  isDragging: boolean;
  isReturning?: boolean;
  onDragStart: (e: React.DragEvent | React.TouchEvent, piece: PuzzlePieceType) => void;
  onDragEnd: () => void;
  onTouchMove?: (e: React.TouchEvent, piece: PuzzlePieceType) => void;
  onReturnAnimationComplete?: (pieceId: number) => void;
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

export function PuzzlePieceComponent({
  piece,
  cellSize,
  isPlaced,
  isDragging,
  isReturning = false,
  onDragStart,
  onDragEnd,
  onTouchMove,
  onReturnAnimationComplete,
}: PuzzlePieceProps) {
  // Calculate piece bounds
  const bounds = useMemo(() => {
    const minX = Math.min(...piece.cells.map(c => c.x));
    const maxX = Math.max(...piece.cells.map(c => c.x));
    const minY = Math.min(...piece.cells.map(c => c.y));
    const maxY = Math.max(...piece.cells.map(c => c.y));
    
    return {
      width: (maxX - minX + 1) * cellSize,
      height: (maxY - minY + 1) * cellSize,
      offsetX: minX,
      offsetY: minY,
    };
  }, [piece.cells, cellSize]);

  const colorClass = pieceColors[piece.color] || 'bg-piece-1';

  if (isPlaced) return null;

  const handleDragStart = (e: React.DragEvent) => {
    // Create a custom drag image from the piece element
    const elem = e.currentTarget as HTMLElement;
    const clone = elem.cloneNode(true) as HTMLElement;
    clone.style.position = 'absolute';
    clone.style.top = '-9999px';
    clone.style.left = '-9999px';
    document.body.appendChild(clone);
    
    e.dataTransfer.setDragImage(clone, bounds.width / 2, bounds.height / 2);
    
    // Clean up clone after drag starts
    setTimeout(() => {
      document.body.removeChild(clone);
    }, 0);
    
    onDragStart(e, piece);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    e.preventDefault();
    onDragStart(e, piece);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    e.preventDefault();
    onTouchMove?.(e, piece);
  };

  // Note: Touch end is handled by document-level listener in GeniusBox
  // to prevent race conditions and ensure consistent behavior

  const handleAnimationEnd = () => {
    if (isReturning && onReturnAnimationComplete) {
      onReturnAnimationComplete(piece.id);
    }
  };

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onDragEnd={onDragEnd}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onAnimationEnd={handleAnimationEnd}
      className={`
        relative cursor-grab active:cursor-grabbing
        transition-all duration-200 ease-out
        ${isDragging ? 'scale-110 z-50 opacity-30 animate-drag-glow' : 'hover:scale-105 active:scale-95 active:animate-touch-pulse'}
        ${isReturning ? 'animate-tray-return' : ''}
      `}
      style={{
        width: bounds.width,
        height: bounds.height,
        touchAction: 'none',
        // Add minimum touch target padding
        padding: 4,
        margin: -4,
      }}
    >
      {piece.cells.map((cell, index) => (
        <div
          key={index}
          className={`
            absolute rounded-sm ${colorClass}
            transition-colors duration-200
          `}
          style={{
            left: (cell.x - bounds.offsetX) * cellSize + 4,
            top: (cell.y - bounds.offsetY) * cellSize + 4,
            width: cellSize - 2,
            height: cellSize - 2,
          }}
        />
      ))}
    </div>
  );
}
