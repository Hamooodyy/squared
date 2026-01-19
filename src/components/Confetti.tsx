import { useEffect, useState } from 'react';

interface ConfettiPiece {
  id: number;
  x: number;
  color: string;
  delay: number;
  size: number;
}

const colors = [
  'hsl(350, 75%, 60%)',
  'hsl(25, 85%, 55%)',
  'hsl(45, 90%, 55%)',
  'hsl(145, 60%, 45%)',
  'hsl(190, 70%, 50%)',
  'hsl(220, 70%, 55%)',
  'hsl(270, 60%, 60%)',
  'hsl(320, 65%, 55%)',
];

export function Confetti({ trigger }: { trigger: boolean }) {
  const [pieces, setPieces] = useState<ConfettiPiece[]>([]);

  useEffect(() => {
    if (trigger) {
      const newPieces: ConfettiPiece[] = Array.from({ length: 50 }).map((_, i) => ({
        id: i,
        x: Math.random() * 100,
        color: colors[Math.floor(Math.random() * colors.length)],
        delay: Math.random() * 0.5,
        size: 8 + Math.random() * 8,
      }));
      setPieces(newPieces);

      // Clear after animation
      const timeout = setTimeout(() => setPieces([]), 3500);
      return () => clearTimeout(timeout);
    }
  }, [trigger]);

  if (pieces.length === 0) return null;

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-50">
      {pieces.map((piece) => (
        <div
          key={piece.id}
          className="absolute animate-confetti"
          style={{
            left: `${piece.x}%`,
            top: '-20px',
            width: piece.size,
            height: piece.size,
            backgroundColor: piece.color,
            borderRadius: Math.random() > 0.5 ? '50%' : '2px',
            animationDelay: `${piece.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
