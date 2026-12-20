import React from 'react';

export type FestiveButtonVariant = 'crimson' | 'snow' | 'ice' | 'gold' | 'ghost';

interface FestiveButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: FestiveButtonVariant;
  size?: 'sm' | 'md' | 'lg';
}

const VARIANT_STYLES: Record<FestiveButtonVariant, string> = {
  crimson:
    'bg-[#D94B4B] text-[#FFFDF2] border-2 border-[#7E3033] shadow-[4px_4px_0_#7E3033] hover:bg-[#B83A45] hover:-translate-y-0.5',
  snow:
    'bg-[#FFFDF2] text-[#18384A] border-2 border-[#355F63] shadow-[4px_4px_0_#355F63] hover:bg-[#EFFBFC] hover:-translate-y-0.5',
  ice:
    'bg-[#C8EFED] text-[#18384A] border-2 border-[#355F63] shadow-[3px_3px_0_#355F63] hover:bg-[#B2E8E5] hover:-translate-y-0.5',
  gold:
    'bg-[#D9B66E] text-[#18384A] border-2 border-[#7A5710] shadow-[3px_3px_0_#7A5710] hover:bg-[#E3C892] hover:-translate-y-0.5',
  ghost:
    'bg-transparent text-[#55717A] border-2 border-transparent hover:border-[#9FD1CE] hover:bg-[#EFFBFC] hover:text-[#18384A]',
};

const SIZE_STYLES = {
  sm: 'px-3.5 py-2 text-xs rounded-md',
  md: 'px-4 py-2.5 text-xs sm:text-sm rounded-md',
  lg: 'px-6 py-3.5 text-sm rounded-md',
};

export const FestiveButton: React.FC<FestiveButtonProps> = ({
  variant = 'crimson',
  size = 'md',
  className = '',
  children,
  ...props
}) => {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 font-bold transition duration-150 active:translate-y-0 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-65 disabled:hover:translate-y-0 ${SIZE_STYLES[size]} ${VARIANT_STYLES[variant]} ${className}`}
    >
      {children}
    </button>
  );
};
