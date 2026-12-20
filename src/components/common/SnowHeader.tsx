import React from 'react';
import { LucideIcon } from 'lucide-react';

export type SnowDecoration = 'snowflake' | 'tree' | 'gift' | 'ornament' | 'candy';

interface SnowHeaderProps {
  title: string;
  subtitle?: string;
  badge?: string;
  icon?: LucideIcon;
  decoration?: SnowDecoration;
  size?: 'compact' | 'default' | 'hero';
  action?: React.ReactNode;
  className?: string;
}

const CornerDecoration: React.FC<{ type: SnowDecoration }> = ({ type }) => {
  if (type === 'tree') {
    return (
      <svg viewBox="0 0 64 48" className="h-10 w-14 shrink-0" aria-hidden="true">
        <rect x="24" y="40" width="4" height="5" fill="#7A5230" />
        <path d="M14 41 L26 20 L38 41 Z" fill="#2E7261" stroke="#18384A" strokeWidth="1.5" />
        <path d="M18 30 L26 14 L34 30 Z" fill="#3B8F79" stroke="#18384A" strokeWidth="1.5" />
        <path d="M22 20 Q26 10 30 20 Q26 18 22 20 Z" fill="#FFFDF2" />
        <circle cx="26" cy="11" r="2.2" fill="#D9B66E" stroke="#7A5710" strokeWidth="1" />
      </svg>
    );
  }
  if (type === 'gift') {
    return (
      <svg viewBox="0 0 64 48" className="h-10 w-14 shrink-0" aria-hidden="true">
        <rect x="18" y="22" width="24" height="20" rx="2" fill="#D94B4B" stroke="#7E3033" strokeWidth="1.5" />
        <rect x="28" y="22" width="4" height="20" fill="#FFFDF2" />
        <rect x="16" y="17" width="28" height="6" rx="2" fill="#B83A45" stroke="#7E3033" strokeWidth="1.5" />
        <circle cx="27" cy="15" r="2.6" fill="#D9B66E" />
        <circle cx="33" cy="15" r="2.6" fill="#D9B66E" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 48" className="h-10 w-14 shrink-0" aria-hidden="true">
      <g stroke="#355F63" strokeWidth="1.8" strokeLinecap="round">
        <line x1="36" y1="13" x2="36" y2="35" />
        <line x1="25" y1="24" x2="47" y2="24" />
        <line x1="28" y1="16" x2="44" y2="32" />
        <line x1="44" y1="16" x2="28" y2="32" />
      </g>
      <circle cx="36" cy="24" r="3" fill="#FFFDF2" stroke="#355F63" strokeWidth="1.5" />
    </svg>
  );
};

/**
 * Signature Pixel-Festive Winter Wonderland section header with organic cream snow cap
 * and soft frosted ice banner.
 */
export const SnowHeader: React.FC<SnowHeaderProps> = ({
  title,
  subtitle,
  badge,
  icon: Icon,
  decoration = 'snowflake',
  size = 'default',
  action,
  className = '',
}) => {
  const paddingClass =
    size === 'compact'
      ? 'px-4 pb-3.5 pt-5 sm:px-5'
      : size === 'hero'
        ? 'px-5 pb-5 pt-7 sm:px-7 sm:pb-6 sm:pt-8'
        : 'px-5 pb-4 pt-6 sm:px-6';

  return (
    <div
      className={`relative overflow-hidden border-b-2 border-[#355F63] bg-[#E6F6F6] ${className}`}
    >
      {/* Organic wavy cream snow cap overhanging the top edge */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 28"
        preserveAspectRatio="none"
        className="pointer-events-none absolute left-0 right-0 top-0 h-[13px] w-full sm:h-[15px]"
      >
        <path
          d="M0,0 L1200,0 L1200,11 C1140,21 1080,6 1010,14 C940,22 870,8 790,15 C710,22 650,7 575,14 C500,21 430,9 355,16 C280,23 205,7 130,14 C75,19 30,9 0,13 Z"
          fill="#FFFDF2"
        />
      </svg>

      <div className={`relative z-10 flex items-center justify-between gap-3 ${paddingClass}`}>
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {Icon && (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border-2 border-[#355F63] bg-[#FFFDF2] text-[#355F63] shadow-[2px_2px_0_#8BC5CA]">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            {badge && (
              <span className="mb-1 inline-flex items-center gap-1 rounded-full border-2 border-[#355F63] bg-[#FFFDF2] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#355F63]">
                {badge}
              </span>
            )}
            <h3
              className={`truncate font-display font-black tracking-tight text-[#18384A] ${
                size === 'hero'
                  ? 'text-xl sm:text-2xl lg:text-[1.7rem]'
                  : size === 'compact'
                    ? 'text-sm sm:text-base'
                    : 'text-base sm:text-lg'
              }`}
            >
              {title}
            </h3>
            {subtitle && (
              <p className="mt-0.5 line-clamp-2 text-xs font-medium leading-relaxed text-[#55717A]">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {!action && size === 'hero' && (
            <div className="hidden sm:block">
              <CornerDecoration type={decoration} />
            </div>
          )}
          {action}
        </div>
      </div>
    </div>
  );
};
