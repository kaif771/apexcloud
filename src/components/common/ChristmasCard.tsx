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
      className={`relative overflow-hidden rounded-lg border-2 border-[#355F63] bg-white text-[#0F2937] shadow-[4px_4px_0_#B6DDE0] transition duration-200 ${
        frostCap ? 'pt-[5px]' : ''
      } ${
        interactive
          ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-[5px_5px_0_#8BC5CA]'
          : ''
      } ${className}`}
    >
      {frostCap && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 right-0 top-0 h-[5px] bg-gradient-to-r from-[#CBECE9] via-[#EFFBFC] to-[#CBECE9]"
        />
      )}
      {children}
    </div>
  );
};
