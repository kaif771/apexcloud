import React from 'react';

interface ChristmasCardProps {
  children: React.ReactNode;
  className?: string;
  frostCap?: boolean;
  interactive?: boolean;
  onClick?: () => void;
}

/**
 * Darker inner card (#111B2A) used inside WinterPanel containers or standalone winter grids.
 */
export const ChristmasCard: React.FC<ChristmasCardProps> = ({
  children,
  className = '',
  frostCap = false,
  interactive = false,
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      className={`relative overflow-hidden rounded-md border-2 border-[#355F63] bg-[#FFFDF2] text-[#18384A] shadow-[4px_4px_0_#B6DDE0] transition duration-200 ${
        interactive
          ? 'cursor-pointer hover:-translate-y-0.5 hover:border-[#A9C9DB]/35 hover:shadow-ice'
          : ''
      } ${className}`}
    >
      {frostCap && (
        <div
          aria-hidden="true"
          className="h-[4px] w-full bg-gradient-to-r from-[#F4E9D7]/70 via-[#A9C9DB]/45 to-[#F4E9D7]/70"
        />
      )}
      {children}
    </div>
  );
};
