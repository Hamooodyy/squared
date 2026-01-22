import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { PuzzleBoard, PuzzleBoardRef } from './PuzzleBoard';
import { PieceTray, PieceTrayRef } from './PieceTray';
import { Timer } from './Timer';
import { Confetti } from './Confetti';
import { CompletionModal } from './CompletionModal';
import { ThemeToggle } from './ThemeToggle';
import { NextPuzzleCountdown } from './NextPuzzleCountdown';
import { TouchDragLayer } from './TouchDragLayer';
import { generatePuzzle, generatePuzzleFromSeedString, getTodaySeed, getTodaySeedString, getTodayDateString, PuzzlePiece } from '@/lib/puzzleGenerator';
import { hasCompletedPuzzle, markPuzzleCompleted, getCompletedTime, getTimerState, saveTimerState } from '@/lib/completionStorage';
import { getSeedOverride } from '@/lib/seedOverride';
import { RotateCcw, HelpCircle, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

const GRID_SIZE = 6;
const CELL_SIZE_MOBILE = 52;
const CELL_SIZE_DESKTOP = 48;

export function GeniusBox() {
  const [seed, setSeed] = useState(getTodaySeed);
  // The date-key for the currently active puzzle. IMPORTANT: we keep this stable so
  // the puzzle doesn't silently drift when the real-world date changes while the tab stays open.
  const [dateSeedString, setDateSeedString] = useState(getTodaySeedString);
  const [pieces, setPieces] = useState<PuzzlePiece[]>([]);
  const [seedLoaded, setSeedLoaded] = useState(false);
  const [placedPieces, setPlacedPieces] = useState<Map<number, { x: number; y: number }>>(new Map());
  const [draggingPiece, setDraggingPiece] = useState<PuzzlePiece | null>(null);
  const [draggingFromBoard, setDraggingFromBoard] = useState<{ pieceId: number; position: { x: number; y: number } } | null>(null);
  const [isComplete, setIsComplete] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);
  const [finalTime, setFinalTime] = useState<number | undefined>();
  const [currentTime, setCurrentTime] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);
  const [alreadyCompleted, setAlreadyCompleted] = useState(false);
  const [savedCompletionTime, setSavedCompletionTime] = useState<number | null>(null);
  const [returningToTrayIds, setReturningToTrayIds] = useState<Set<number>>(new Set());
  
  // Responsive cell size - larger on mobile for better touch targets
  const [isMobile, setIsMobile] = useState(false);
  
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  
  const cellSize = isMobile ? CELL_SIZE_MOBILE : CELL_SIZE_DESKTOP;
  
  // Touch drag state
  const [touchPosition, setTouchPosition] = useState<{ x: number; y: number } | null>(null);
  const touchPositionRef = useRef<{ x: number; y: number } | null>(null);
  
  // Keep ref in sync with state for closure access
  useEffect(() => {
    touchPositionRef.current = touchPosition;
  }, [touchPosition]);
  
  // Refs for hit detection
  const boardRef = useRef<PuzzleBoardRef>(null);
  const trayRef = useRef<PieceTrayRef>(null);

  const initializingRef = useRef(false);

  const hashSeedStringToNumber = useCallback((seedStr: string): number => {
    // Same hashing approach as src/lib/puzzleGenerator.ts
    let hash = 0;
    for (let i = 0; i < seedStr.length; i++) {
      const char = seedStr.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash);
  }, []);

  const puzzleDateLabel = useMemo(() => {
    const parts = dateSeedString.split('-');
    if (parts.length === 3) {
      const year = Number(parts[0]);
      const month = Number(parts[1]); // NOTE: our seed string uses 0-based months
      const day = Number(parts[2]);
      const date = new Date(year, month, day);
      if (!Number.isNaN(date.getTime())) {
        return date.toLocaleDateString('en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        });
      }
    }

    // Fallback (should be rare)
    return getTodayDateString();
  }, [dateSeedString]);

  const initializePuzzle = useCallback(async (forcedDateSeedString?: string) => {
    if (initializingRef.current) return;
    initializingRef.current = true;

    try {
      const nextDateSeedString = forcedDateSeedString ?? getTodaySeedString();

      // Reset UI/game state so we don't carry yesterday's progress into the new day.
      setSeedLoaded(false);
      setPieces([]);
      setPlacedPieces(new Map());
      setDraggingPiece(null);
      setDraggingFromBoard(null);
      setIsComplete(false);
      setShowCompletionModal(false);
      setTimerRunning(false);
      setFinalTime(undefined);
      setCurrentTime(0);
      setHasStarted(false);
      setAlreadyCompleted(false);
      setSavedCompletionTime(null);
      setReturningToTrayIds(new Set());
      setTouchPosition(null);

      setDateSeedString(nextDateSeedString);

      // Check for admin seed override for the date-key
      const override = await getSeedOverride(nextDateSeedString);
      const activePuzzleSeedString = override ?? nextDateSeedString;
      const effectiveSeed = hashSeedStringToNumber(activePuzzleSeedString);

      setSeed(effectiveSeed);

      const generatedPieces = override
        ? generatePuzzleFromSeedString(override)
        : generatePuzzle(effectiveSeed);
      setPieces(generatedPieces);

      // Check if user already completed today's puzzle (using effective seed)
      if (hasCompletedPuzzle(effectiveSeed)) {
        setAlreadyCompleted(true);
        setIsComplete(true);
        const savedTime = getCompletedTime(effectiveSeed);
        setSavedCompletionTime(savedTime);

        // Place all pieces in their correct positions
        const correctPlacements = new Map<number, { x: number; y: number }>();
        generatedPieces.forEach(piece => {
          const minX = Math.min(...piece.cells.map(c => c.x));
          const minY = Math.min(...piece.cells.map(c => c.y));
          correctPlacements.set(piece.id, { x: minX, y: minY });
        });
        setPlacedPieces(correctPlacements);
      } else {
        // Restore timer state if user was in the middle of a puzzle
        const timerState = getTimerState(effectiveSeed);
        if (timerState && timerState.hasStarted) {
          setHasStarted(true);
          setTimerRunning(true);
          setCurrentTime(timerState.elapsedSeconds);
        }
      }

      setSeedLoaded(true);
    } finally {
      initializingRef.current = false;
    }
  }, [hashSeedStringToNumber]);

  // Generate puzzle on mount
  useEffect(() => {
    initializePuzzle();
  }, [initializePuzzle]);

  // If the real-world date rolls over while the tab is open, refresh the puzzle.
  useEffect(() => {
    const interval = setInterval(() => {
      const currentDateSeedString = getTodaySeedString();
      if (currentDateSeedString !== dateSeedString) {
        initializePuzzle(currentDateSeedString);
      }
    }, 30_000);

    return () => clearInterval(interval);
  }, [dateSeedString, initializePuzzle]);

  // Check for completion
  useEffect(() => {
    // Skip if already marked as completed from localStorage
    if (alreadyCompleted) return;

    if (pieces.length > 0 && placedPieces.size === pieces.length) {
      // Verify all cells are correctly filled
      const grid: boolean[][] = Array(GRID_SIZE)
        .fill(null)
        .map(() => Array(GRID_SIZE).fill(false));

      placedPieces.forEach((position, pieceId) => {
        const piece = pieces.find(p => p.id === pieceId);
        if (piece) {
          const minX = Math.min(...piece.cells.map(c => c.x));
          const minY = Math.min(...piece.cells.map(c => c.y));
          piece.cells.forEach(cell => {
            const gridX = position.x + cell.x - minX;
            const gridY = position.y + cell.y - minY;
            if (gridX >= 0 && gridX < GRID_SIZE && gridY >= 0 && gridY < GRID_SIZE) {
              grid[gridY][gridX] = true;
            }
          });
        }
      });

      const allFilled = grid.every(row => row.every(cell => cell));
      if (allFilled) {
        setIsComplete(true);
        setTimerRunning(false);
        setFinalTime(currentTime);
        setShowCompletionModal(true);
        // Save completion to localStorage
        markPuzzleCompleted(seed, currentTime);
      }
    }
  }, [placedPieces, pieces, currentTime, alreadyCompleted, seed]);

  const handleDragStart = useCallback((e: React.DragEvent | React.TouchEvent, piece: PuzzlePiece) => {
    // Disable interactions if already completed
    if (alreadyCompleted) return;

    setDraggingPiece(piece);
    
    // Track if dragging from board (don't remove yet, just track)
    if (placedPieces.has(piece.id)) {
      const position = placedPieces.get(piece.id)!;
      setDraggingFromBoard({ pieceId: piece.id, position });
    } else {
      setDraggingFromBoard(null);
    }
    
    if (!hasStarted) {
      setHasStarted(true);
      setTimerRunning(true);
    }
    
    // Set initial touch position for touch events
    if ('touches' in e && e.touches.length > 0) {
      const touch = e.touches[0];
      setTouchPosition({ x: touch.clientX, y: touch.clientY });
    }
    
    if ('dataTransfer' in e) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', piece.id.toString());
    }
  }, [hasStarted, placedPieces, alreadyCompleted]);

  const handleTouchMove = useCallback((e: React.TouchEvent, _piece: PuzzlePiece) => {
    if (e.touches.length > 0) {
      const touch = e.touches[0];
      setTouchPosition({ x: touch.clientX, y: touch.clientY });
    }
  }, []);

  // Returns: 'success' | 'out-of-bounds' | 'overlap' | null
  const handleDropInternal = useCallback((dropX: number, dropY: number): 'success' | 'out-of-bounds' | 'overlap' | null => {
    if (!draggingPiece) return null;

    const piece = draggingPiece;
    const minX = Math.min(...piece.cells.map(c => c.x));
    const minY = Math.min(...piece.cells.map(c => c.y));

    // Check if ALL piece cells fit within bounds
    for (const cell of piece.cells) {
      const gridX = dropX + cell.x - minX;
      const gridY = dropY + cell.y - minY;
      if (gridX < 0 || gridX >= GRID_SIZE || gridY < 0 || gridY >= GRID_SIZE) {
        return 'out-of-bounds';
      }
    }

    // Check for overlaps with other placed pieces (excluding the piece being dragged)
    const newGrid: boolean[][] = Array(GRID_SIZE)
      .fill(null)
      .map(() => Array(GRID_SIZE).fill(false));

    placedPieces.forEach((position, pieceId) => {
      if (pieceId !== piece.id) {
        const otherPiece = pieces.find(p => p.id === pieceId);
        if (otherPiece) {
          const otherMinX = Math.min(...otherPiece.cells.map(c => c.x));
          const otherMinY = Math.min(...otherPiece.cells.map(c => c.y));
          otherPiece.cells.forEach(cell => {
            const gridX = position.x + cell.x - otherMinX;
            const gridY = position.y + cell.y - otherMinY;
            if (gridX >= 0 && gridX < GRID_SIZE && gridY >= 0 && gridY < GRID_SIZE) {
              newGrid[gridY][gridX] = true;
            }
          });
        }
      }
    });

    // Check if new piece overlaps
    for (const cell of piece.cells) {
      const gridX = dropX + cell.x - minX;
      const gridY = dropY + cell.y - minY;
      if (newGrid[gridY][gridX]) {
        return 'overlap';
      }
    }

    // Place the piece at new location
    setPlacedPieces(prev => {
      const newMap = new Map(prev);
      newMap.set(piece.id, { x: dropX, y: dropY });
      return newMap;
    });
    return 'success';
  }, [draggingPiece, pieces, placedPieces]);

  const handleDrop = useCallback((dropX: number, dropY: number) => {
    const result = handleDropInternal(dropX, dropY);
    // On desktop, out-of-bounds returns to tray; overlap also returns to tray
    if (result !== 'success' && draggingFromBoard) {
      handleDropToTrayInternal();
    }
    setDraggingPiece(null);
    setDraggingFromBoard(null);
  }, [handleDropInternal, draggingFromBoard]);

  const handleDropToTrayInternal = useCallback(() => {
    if (!draggingPiece) return;
    
    // Add to returning animation set
    setReturningToTrayIds(prev => new Set(prev).add(draggingPiece.id));
    
    // Remove the piece from placed pieces
    setPlacedPieces(prev => {
      const newMap = new Map(prev);
      newMap.delete(draggingPiece.id);
      return newMap;
    });
  }, [draggingPiece]);

  const handleReturnAnimationComplete = useCallback((pieceId: number) => {
    setReturningToTrayIds(prev => {
      const newSet = new Set(prev);
      newSet.delete(pieceId);
      return newSet;
    });
  }, []);

  const handleDropToTray = useCallback(() => {
    handleDropToTrayInternal();
    setDraggingPiece(null);
    setDraggingFromBoard(null);
  }, [handleDropToTrayInternal]);

  const handleDragEnd = useCallback(() => {
    // For touch events, check if we need to place or return to tray
    if (touchPosition && draggingPiece) {
      // Check if over board
      const gridPos = boardRef.current?.getGridPosition(touchPosition.x, touchPosition.y, draggingPiece);
      if (gridPos) {
        // Try to place on board
        handleDropInternal(gridPos.x, gridPos.y);
      } else {
        // Dropped outside board - return to tray
        handleDropToTrayInternal();
      }
    }
    
    setDraggingPiece(null);
    setDraggingFromBoard(null);
    setTouchPosition(null);
  }, [touchPosition, draggingPiece, handleDropInternal, handleDropToTrayInternal]);

  // Desktop drag end handler - called when dropped outside any valid target
  const handleBoardDragEnd = useCallback(() => {
    // If the drop wasn't handled (piece dropped outside board), return to tray
    if (draggingPiece && draggingFromBoard) {
      handleDropToTrayInternal();
    }
    setDraggingPiece(null);
    setDraggingFromBoard(null);
  }, [draggingPiece, draggingFromBoard, handleDropToTrayInternal]);

  // Document-level touch event listeners for mobile drag
  useEffect(() => {
    if (!draggingPiece) return;

    const handleDocumentTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      if (e.touches.length > 0) {
        const touch = e.touches[0];
        setTouchPosition({ x: touch.clientX, y: touch.clientY });
      }
    };

    const handleDocumentTouchEnd = (e: TouchEvent) => {
      e.preventDefault();
      // Use ref for latest touch position to avoid stale closure
      const currentTouchPos = touchPositionRef.current;
      const currentDraggingPiece = draggingPiece;
      const currentDraggingFromBoard = draggingFromBoard;
      
      if (currentTouchPos && currentDraggingPiece) {
        const gridPos = boardRef.current?.getGridPosition(currentTouchPos.x, currentTouchPos.y, currentDraggingPiece);
        if (gridPos) {
          const result = handleDropInternal(gridPos.x, gridPos.y);
          if (result !== 'success' && currentDraggingFromBoard) {
            if (result === 'overlap') {
              // Overlap - restore to original position on board
              setPlacedPieces(prev => {
                const newMap = new Map(prev);
                newMap.set(currentDraggingFromBoard.pieceId, currentDraggingFromBoard.position);
                return newMap;
              });
            } else {
              // Out-of-bounds - return piece to tray
              handleDropToTrayInternal();
            }
          }
        } else if (trayRef.current?.isPointInTray(currentTouchPos.x, currentTouchPos.y)) {
          handleDropToTrayInternal();
        } else if (currentDraggingFromBoard) {
          // Dropped outside valid area - return piece to tray
          handleDropToTrayInternal();
        }
      } else if (currentDraggingFromBoard) {
        // No touch position but we were dragging from board - restore
        setPlacedPieces(prev => {
          const newMap = new Map(prev);
          newMap.set(currentDraggingFromBoard.pieceId, currentDraggingFromBoard.position);
          return newMap;
        });
      }
      
      setDraggingPiece(null);
      setDraggingFromBoard(null);
      setTouchPosition(null);
    };

    const handleDocumentTouchCancel = (e: TouchEvent) => {
      e.preventDefault();
      const currentDraggingFromBoard = draggingFromBoard;
      
      // Restore piece to original position if dragging from board
      if (currentDraggingFromBoard) {
        setPlacedPieces(prev => {
          const newMap = new Map(prev);
          newMap.set(currentDraggingFromBoard.pieceId, currentDraggingFromBoard.position);
          return newMap;
        });
      }
      
      setDraggingPiece(null);
      setDraggingFromBoard(null);
      setTouchPosition(null);
    };

    document.addEventListener('touchmove', handleDocumentTouchMove, { passive: false });
    document.addEventListener('touchend', handleDocumentTouchEnd, { passive: false });
    document.addEventListener('touchcancel', handleDocumentTouchCancel, { passive: false });

    return () => {
      document.removeEventListener('touchmove', handleDocumentTouchMove);
      document.removeEventListener('touchend', handleDocumentTouchEnd);
      document.removeEventListener('touchcancel', handleDocumentTouchCancel);
    };
  }, [draggingPiece, draggingFromBoard, handleDropInternal, handleDropToTrayInternal]);

  const handleReset = () => {
    // Add all placed piece IDs to returning animation
    const placedIds = Array.from(placedPieces.keys());
    if (placedIds.length > 0) {
      setReturningToTrayIds(new Set(placedIds));
    }
    
    setPlacedPieces(new Map());
    setIsComplete(false);
    setShowCompletionModal(false);
    // Don't reset timer or hasStarted - timer keeps running until puzzle is solved
    setDraggingFromBoard(null);
    setTouchPosition(null);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-start md:justify-center pt-12 md:pt-8 px-3 pb-4 md:p-8">
      {/* Theme Toggle at Top Right */}
      <div className="fixed top-3 right-3 z-50">
        <ThemeToggle />
      </div>

      <Confetti trigger={isComplete} />

      {/* Touch Drag Layer */}
      <TouchDragLayer
        piece={draggingPiece}
        position={touchPosition}
        cellSize={cellSize * 0.75}
      />

      {/* Completion Modal */}
      <CompletionModal
        isOpen={showCompletionModal}
        onOpenChange={setShowCompletionModal}
        userTime={savedCompletionTime ?? finalTime ?? 0}
        puzzleSeed={seed}
        puzzleSeedString={dateSeedString}
        piecesCount={pieces.length}
        alreadyCompleted={alreadyCompleted}
      />

      {/* Header */}
      <header className="text-center mb-4 md:mb-6 animate-fade-in">
        <h1 className="text-4xl md:text-5xl font-serif font-bold text-foreground mb-1">
          s<sup>2</sup>
        </h1>
        <p className="text-muted-foreground text-xs md:text-base">
          {puzzleDateLabel}
        </p>
      </header>

      {/* Controls */}
      <div className="flex items-center gap-3 md:gap-4 mb-4 md:mb-6 animate-fade-in">
        <Timer 
          isRunning={timerRunning} 
          onTimeUpdate={setCurrentTime}
          finalTime={finalTime}
          savedTime={savedCompletionTime}
          initialTime={currentTime}
          onPersist={(time) => saveTimerState(seed, time)}
        />
        
        {isComplete ? (
          <Button
            variant="outline"
            onClick={() => setShowCompletionModal(true)}
            className="gap-2 h-10 md:h-9 px-3 md:px-4 text-sm"
            title="View results"
          >
            <Trophy className="w-4 h-4" />
            <span className="hidden sm:inline">View</span> Results
          </Button>
        ) : (
          <Button
            variant="outline"
            size="icon"
            onClick={handleReset}
            title="Reset puzzle"
            className="h-10 w-10 md:h-9 md:w-9"
          >
            <RotateCcw className="w-4 h-4" />
          </Button>
        )}

        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" size="icon" title="How to play" className="h-10 w-10 md:h-9 md:w-9">
              <HelpCircle className="w-4 h-4" />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-serif text-2xl">How to Play</DialogTitle>
              <DialogDescription className="space-y-3 pt-4 text-base">
                <p>
                  <strong>Goal:</strong> Reassemble the square by placing all pieces back on the board.
                </p>
                <p>
                  <strong>Drag & Drop:</strong> Drag pieces from the tray onto the board. They'll snap into place.
                </p>
                <p>
                  <strong>Timer:</strong> The clock starts when you pick up your first piece. Complete the puzzle as fast as possible!
                </p>
              </DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      </div>

      {/* Game Area */}
      <div className="flex flex-col items-center gap-4 md:gap-6 animate-scale-in">
        <PuzzleBoard
          ref={boardRef}
          gridSize={GRID_SIZE}
          cellSize={cellSize}
          placedPieces={placedPieces}
          pieces={pieces}
          draggingPiece={draggingPiece}
          draggingFromBoardId={draggingFromBoard?.pieceId ?? null}
          onDrop={handleDrop}
          onDragStart={handleDragStart}
          onDragEnd={handleBoardDragEnd}
          onTouchMove={handleTouchMove}
          isComplete={isComplete}
          touchPosition={touchPosition}
        />

        {isComplete ? (
          <NextPuzzleCountdown />
        ) : (
          <PieceTray
            ref={trayRef}
            pieces={pieces}
            placedPieceIds={new Set(placedPieces.keys())}
            cellSize={cellSize * 0.75}
            draggingPiece={draggingPiece}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDropToTray={handleDropToTray}
            onTouchMove={handleTouchMove}
            returningPieceIds={returningToTrayIds}
            onReturnAnimationComplete={handleReturnAnimationComplete}
          />
        )}
      </div>
    </div>
  );
}
