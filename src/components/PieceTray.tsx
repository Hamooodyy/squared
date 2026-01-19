import { PuzzlePiece } from '@/lib/puzzleGenerator';
import { PuzzlePieceComponent } from './PuzzlePiece';

interface PieceTrayProps {
  pieces: PuzzlePiece[];
  placedPieceIds: Set<number>;
  cellSize: number;
  draggingPiece: PuzzlePiece | null;
  onDragStart: (e: React.DragEvent | React.TouchEvent, piece: PuzzlePiece) => void;
  onDragEnd: () => void;
}

export function PieceTray({
  pieces,
  placedPieceIds,
  cellSize,
  draggingPiece,
  onDragStart,
  onDragEnd,
}: PieceTrayProps) {
  const unplacedPieces = pieces.filter(p => !placedPieceIds.has(p.id));

  return (
    <div className="w-full">
      <div className="flex flex-wrap gap-4 justify-center items-center p-4 min-h-[120px] bg-secondary/50 rounded-xl border border-border">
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
