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
  const count = density === 'off' ? 0 : density === 'subtle' ? 14 : 22;

  const flakes = useMemo<Flake[]>(() => {
    return Array.from({ length: count }, (_, idx) => {
      const seed = (idx * 37) % 100;
      return {
        id: idx,
        left: `${(idx * 6.8 + (seed % 7)) % 100}%`,
        size: 2 + (idx % 2),
        duration: 16 + (idx % 10),
        delay: -1 * (idx % 14),
        opacity: 0.12 + (idx % 3) * 0.06,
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
          className="snow-flake absolute top-0 rounded-full bg-[#F4E9D7]"
        />
      ))}
    </div>
  );
};
