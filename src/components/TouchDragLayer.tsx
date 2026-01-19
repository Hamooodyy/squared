import { useMemo } from 'react';
import { PuzzlePiece } from '@/lib/puzzleGenerator';

interface TouchDragLayerProps {
  piece: PuzzlePiece | null;
  position: { x: number; y: number } | null;
  cellSize: number;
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

export function TouchDragLayer({ piece, position, cellSize }: TouchDragLayerProps) {
  const bounds = useMemo(() => {
    if (!piece) return null;
    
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
  }, [piece, cellSize]);

  if (!piece || !position || !bounds) return null;

  const colorClass = pieceColors[piece.color] || 'bg-piece-1';

  return (
    <div
      className="fixed pointer-events-none z-[9999] animate-drag-glow"
      style={{
        left: position.x - bounds.width / 2,
        top: position.y - bounds.height / 2,
        width: bounds.width,
        height: bounds.height,
        transform: 'scale(1.1)',
        transition: 'transform 0.1s ease-out',
      }}
    >
      {piece.cells.map((cell, index) => (
        <div
          key={index}
          className={`absolute rounded-sm ${colorClass}`}
          style={{
            left: (cell.x - bounds.offsetX) * cellSize,
            top: (cell.y - bounds.offsetY) * cellSize,
            width: cellSize - 2,
            height: cellSize - 2,
            boxShadow: '0 8px 24px -4px rgba(0,0,0,0.3)',
          }}
        />
      ))}
    </div>
  );
}
