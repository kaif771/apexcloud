import React, { useMemo } from 'react';

interface SnowParticlesProps {
  density?: 'subtle' | 'normal' | 'off';
}

interface Flake {
  id: number;
  left: string;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
}

export const SnowParticles: React.FC<SnowParticlesProps> = ({ density = 'subtle' }) => {
  const count = density === 'off' ? 0 : density === 'subtle' ? 24 : 40;

  const flakes = useMemo<Flake[]>(() => {
    return Array.from({ length: count }, (_, idx) => {
      const seed = (idx * 37) % 100;
      return {
        id: idx,
        left: `${(idx * 4.1 + (seed % 7)) % 100}%`,
        size: 2 + (idx % 3),
        duration: 14 + (idx % 12),
        delay: -1 * (idx % 14),
        opacity: 0.14 + (idx % 4) * 0.08,
      };
    });
  }, [count]);

  if (count === 0) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <style>{`
        @keyframes sss-snowfall {
          0% {
            transform: translate3d(0, -8vh, 0);
          }
          50% {
            transform: translate3d(14px, 48vh, 0);
          }
          100% {
            transform: translate3d(-10px, 108vh, 0);
          }
        }
      `}</style>
      {flakes.map((flake) => (
        <span
          key={flake.id}
          style={{
            left: flake.left,
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            opacity: flake.opacity,
            animation: `sss-snowfall ${flake.duration}s linear ${flake.delay}s infinite`,
          }}
          className="absolute top-0 rounded-full bg-champagne-100 blur-[0.4px]"
        />
      ))}
    </div>
  );
};
