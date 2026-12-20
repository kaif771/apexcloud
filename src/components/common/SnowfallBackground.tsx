import React, { useMemo } from 'react';

interface SnowfallBackgroundProps {
  density?: 'subtle' | 'normal' | 'off';
  showDecorations?: boolean;
}

interface Flake {
  id: number;
  left: string;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
}

export const SnowfallBackground: React.FC<SnowfallBackgroundProps> = ({
  density = 'subtle',
}) => {
  const count = density === 'off' ? 0 : density === 'subtle' ? 16 : 26;

  const flakes = useMemo<Flake[]>(() => {
    return Array.from({ length: count }, (_, idx) => {
      const seed = (idx * 37) % 100;
      return {
        id: idx,
        left: `${(idx * 6.8 + (seed % 7)) % 100}%`,
        size: 3 + (idx % 4),
        duration: 14 + (idx % 10),
        delay: -1 * (idx % 14),
        opacity: 0.45 + (idx % 3) * 0.18,
      };
    });
  }, [count]);

  if (count === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {flakes.map((flake) => (
        <span
          key={flake.id}
          style={{
            left: flake.left,
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            opacity: flake.opacity,
            animationDuration: `${flake.duration}s`,
            animationDelay: `${flake.delay}s`,
          }}
          className="snow-flake absolute top-0 rounded-full bg-white shadow-[0_0_4px_rgba(255,255,255,0.9)]"
        />
      ))}
    </div>
  );
};
