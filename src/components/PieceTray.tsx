import { forwardRef, useRef, useImperativeHandle } from 'react';
import { PuzzlePiece } from '@/lib/puzzleGenerator';
import { PuzzlePieceComponent } from './PuzzlePiece';

interface PieceTrayProps {
  pieces: PuzzlePiece[];
  placedPieceIds: Set<number>;
  cellSize: number;
  draggingPiece: PuzzlePiece | null;
  onDragStart: (e: React.DragEvent | React.TouchEvent, piece: PuzzlePiece) => void;
  onDragEnd: () => void;
  onDropToTray?: () => void;
  onTouchMove?: (e: React.TouchEvent, piece: PuzzlePiece) => void;
  returningPieceIds?: Set<number>;
  onReturnAnimationComplete?: (pieceId: number) => void;
}

export interface PieceTrayRef {
  getTrayRect: () => DOMRect | null;
  isPointInTray: (clientX: number, clientY: number) => boolean;
}

export const PieceTray = forwardRef<PieceTrayRef, PieceTrayProps>(({
  pieces,
  placedPieceIds,
  cellSize,
  draggingPiece,
  onDragStart,
  onDragEnd,
  onDropToTray,
  onTouchMove,
  returningPieceIds,
  onReturnAnimationComplete,
}, ref) => {
  const trayRef = useRef<HTMLDivElement>(null);
  const unplacedPieces = pieces.filter(p => !placedPieceIds.has(p.id));

  useImperativeHandle(ref, () => ({
    getTrayRect: () => trayRef.current?.getBoundingClientRect() ?? null,
    isPointInTray: (clientX: number, clientY: number) => {
      if (!trayRef.current) return false;
      const rect = trayRef.current.getBoundingClientRect();
      return (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      );
    },
  }));

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (onDropToTray) {
      onDropToTray();
    }
  };

  return (
    <div className="w-full max-w-[340px] md:max-w-none" ref={trayRef}>
      <div 
        className="flex flex-wrap gap-3 md:gap-4 justify-center items-center p-3 md:p-4 min-h-[100px] md:min-h-[120px] rounded-xl border border-border border-dashed transition-colors"
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        {unplacedPieces.length === 0 ? (
          <p className="text-muted-foreground text-sm">All pieces placed!</p>
        ) : (
          unplacedPieces.map((piece) => (
            <PuzzlePieceComponent
              key={piece.id}
              piece={piece}
              cellSize={cellSize}
              isPlaced={false}
              isDragging={draggingPiece?.id === piece.id}
              isReturning={returningPieceIds?.has(piece.id) ?? false}
              onDragStart={onDragStart}
              onDragEnd={onDragEnd}
              onTouchMove={onTouchMove}
              onReturnAnimationComplete={onReturnAnimationComplete}
            />
          ))
        )}
      </div>
    </div>
  );
});

PieceTray.displayName = 'PieceTray';
