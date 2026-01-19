import { useEffect, useState } from 'react';

interface ConfettiPiece {
  id: number;
  x: number;
  color: string;
  delay: number;
  size: number;
  rotation: number;
  shape: 'circle' | 'square' | 'triangle';
}

const colors = [
  'hsl(350, 75%, 60%)',
  'hsl(25, 85%, 55%)',
  'hsl(45, 90%, 65%)',
  'hsl(145, 60%, 50%)',
  'hsl(190, 70%, 55%)',
  'hsl(220, 70%, 60%)',
  'hsl(270, 60%, 65%)',
  'hsl(320, 65%, 60%)',
  'hsl(0, 80%, 65%)',
  'hsl(60, 85%, 55%)',
];

const shapes: ConfettiPiece['shape'][] = ['circle', 'square', 'triangle'];

export function Confetti({ trigger }: { trigger: boolean }) {
  const [pieces, setPieces] = useState<ConfettiPiece[]>([]);

  useEffect(() => {
    if (trigger) {
      const newPieces: ConfettiPiece[] = Array.from({ length: 100 }).map((_, i) => ({
        id: i,
        x: Math.random() * 100,
        color: colors[Math.floor(Math.random() * colors.length)],
        delay: Math.random() * 1.5,
        size: 6 + Math.random() * 12,
        rotation: Math.random() * 360,
        shape: shapes[Math.floor(Math.random() * shapes.length)],
      }));
      setPieces(newPieces);

      // Clear after animation
      const timeout = setTimeout(() => setPieces([]), 5000);
      return () => clearTimeout(timeout);
    }
  }, [trigger]);

  if (pieces.length === 0) return null;

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-50">
      {pieces.map((piece) => (
        <div
          key={piece.id}
          className="absolute"
          style={{
            left: `${piece.x}%`,
            top: '-20px',
            animationName: 'confetti-fall',
            animationDuration: `${2.5 + Math.random() * 2}s`,
            animationTimingFunction: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
            animationDelay: `${piece.delay}s`,
            animationFillMode: 'forwards',
          }}
        >
          <div
            style={{
              width: piece.size,
              height: piece.shape === 'triangle' ? 0 : piece.size,
              backgroundColor: piece.shape !== 'triangle' ? piece.color : 'transparent',
              borderRadius: piece.shape === 'circle' ? '50%' : '2px',
              borderLeft: piece.shape === 'triangle' ? `${piece.size / 2}px solid transparent` : undefined,
              borderRight: piece.shape === 'triangle' ? `${piece.size / 2}px solid transparent` : undefined,
              borderBottom: piece.shape === 'triangle' ? `${piece.size}px solid ${piece.color}` : undefined,
              transform: `rotate(${piece.rotation}deg)`,
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            }}
          />
        </div>
      ))}
    </div>
  );
}
