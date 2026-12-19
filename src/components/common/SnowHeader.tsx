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
      <svg viewBox="0 0 64 48" className="h-9 w-12 shrink-0 opacity-75" aria-hidden="true">
        <path d="M16 44 L26 24 L36 44 Z" fill="#21453B" />
        <path d="M19 32 L26 16 L33 32 Z" fill="#2C5E50" />
        <path d="M22 21 Q26 11 30 21 Q26 19 22 21 Z" fill="#F4E9D7" />
        <circle cx="26" cy="14" r="1.8" fill="#D9B66E" />
      </svg>
    );
  }
  if (type === 'gift') {
    return (
      <svg viewBox="0 0 64 48" className="h-9 w-12 shrink-0 opacity-75" aria-hidden="true">
        <rect x="18" y="22" width="22" height="20" rx="3" fill="#BD454B" />
        <rect x="27" y="22" width="4" height="20" fill="#F4E9D7" />
        <rect x="16" y="18" width="26" height="6" rx="2" fill="#9E3439" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 48" className="h-9 w-12 shrink-0 opacity-70" aria-hidden="true">
      <g stroke="#A9C9DB" strokeWidth="1.5" strokeLinecap="round">
        <line x1="36" y1="14" x2="36" y2="34" />
        <line x1="26" y1="24" x2="46" y2="24" />
        <line x1="29" y1="17" x2="43" y2="31" />
        <line x1="43" y1="17" x2="29" y2="31" />
      </g>
      <circle cx="36" cy="24" r="2.5" fill="#F4E9D7" />
    </svg>
  );
};

/**
 * Signature Winter Wonderland section header with an organic wavy cream-white snow cap
 * and dark blue illustrated banner surface.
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
      className={`relative overflow-hidden border-b border-[#A9C9DB]/15 bg-[#101D30] ${className}`}
    >
      {/* Organic wavy cream-white snow cap overhanging the top edge */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 28"
        preserveAspectRatio="none"
        className="pointer-events-none absolute left-0 right-0 top-0 h-[13px] w-full sm:h-[15px]"
      >
        <path
          d="M0,0 L1200,0 L1200,11 C1140,21 1080,6 1010,14 C940,22 870,8 790,15 C710,22 650,7 575,14 C500,21 430,9 355,16 C280,23 205,7 130,14 C75,19 30,9 0,13 Z"
          fill="#F4E9D7"
        />
      </svg>

      <div className={`relative z-10 flex flex-wrap items-center justify-between gap-3 ${paddingClass}`}>
        <div className="flex min-w-0 items-center gap-3">
          {Icon && (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#A9C9DB]/20 bg-[#111B2A] text-[#A9C9DB]">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            {badge && (
              <span className="mb-1 inline-flex items-center gap-1 rounded-full border border-[#F4E9D7]/20 bg-[#080F1C]/65 px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#F4E9D7]">
                {badge}
              </span>
            )}
            <h3
              className={`truncate font-display font-semibold tracking-tight text-[#F3F5F7] ${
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
              <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[#AAB5C3]">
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
