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
}

export function PieceTray({
  pieces,
  placedPieceIds,
  cellSize,
  draggingPiece,
  onDragStart,
  onDragEnd,
  onDropToTray,
}: PieceTrayProps) {
  const unplacedPieces = pieces.filter(p => !placedPieceIds.has(p.id));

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
    <div className="w-full">
      <div 
        className="flex flex-wrap gap-4 justify-center items-center p-4 min-h-[120px] rounded-xl border border-border border-dashed transition-colors"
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
              onDragStart={onDragStart}
              onDragEnd={onDragEnd}
            />
          ))
        )}
      </div>
    </div>
  );
}
