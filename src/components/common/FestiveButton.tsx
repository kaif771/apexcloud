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
    'bg-[#FFFDF2] text-[#18384A] border-2 border-[#355F63] shadow-[4px_4px_0_#355F63] hover:bg-[#EFFFFF] hover:-translate-y-0.5',
  ice:
    'bg-[#111B2A] text-[#F3F5F7] border border-[#A9C9DB]/30 hover:border-[#A9C9DB]/60 hover:bg-[#172638]',
  gold:
    'bg-[#D9B66E] text-[#080F1C] border border-[#F4E9D7]/40 shadow-gold-sm hover:bg-[#E3C892]',
  ghost:
    'bg-transparent text-[#AAB5C3] border border-transparent hover:bg-white/5 hover:text-[#F3F5F7]',
};

const SIZE_STYLES = {
  sm: 'px-3.5 py-2 text-xs rounded-xl',
  md: 'px-4 py-2.5 text-xs sm:text-sm rounded-xl',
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
      className={`inline-flex items-center justify-center gap-2 font-semibold transition duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 ${SIZE_STYLES[size]} ${VARIANT_STYLES[variant]} ${className}`}
    >
      {children}
    </button>
  );
};
