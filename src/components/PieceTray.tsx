import { forwardRef, useRef, useImperativeHandle } from 'react';
import { PuzzlePiece } from '@/lib/puzzleGenerator';
import { PuzzlePieceComponent } from './PuzzlePiece';
import { cn } from '@/lib/utils';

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
    <div className="w-full max-w-[calc(100vw-24px)] md:max-w-none" ref={trayRef}>
      <div 
        className={cn(
          "flex items-center rounded-xl border border-border border-dashed transition-colors",
          // Mobile: horizontal scroll strip
          "flex-nowrap overflow-x-auto gap-4 px-4 py-3 min-h-[80px] scrollbar-hide",
          // Desktop: wrapped centered layout  
          "md:flex-wrap md:overflow-visible md:gap-4 md:justify-center md:min-h-[120px] md:p-4"
        )}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        {unplacedPieces.length === 0 ? (
          <p className="text-muted-foreground text-sm">All pieces placed!</p>
        ) : (
          unplacedPieces.map((piece) => (
            <div key={piece.id} className="flex-shrink-0">
              <PuzzlePieceComponent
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
            </div>
          ))
        )}
      </div>
    </div>
  );
});

PieceTray.displayName = 'PieceTray';
