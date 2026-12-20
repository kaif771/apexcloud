import React from 'react';
import { LucideIcon } from 'lucide-react';
import { SnowDecoration, SnowHeader } from '@/components/common/SnowHeader';

interface WinterPanelProps {
  title?: string;
  subtitle?: string;
  badge?: string;
  icon?: LucideIcon;
  decoration?: SnowDecoration;
  headerSize?: 'compact' | 'default' | 'hero';
  headerAction?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}

/**
 * Primary Winter Wonderland container panel with optional signature snow-cap header.
 */
export const WinterPanel: React.FC<WinterPanelProps> = ({
  title,
  subtitle,
  badge,
  icon,
  decoration = 'snowflake',
  headerSize = 'compact',
  headerAction,
  children,
  className = '',
  bodyClassName = 'p-5',
}) => {
  return (
    <section
      className={`overflow-hidden rounded-lg border-2 border-[#355F63] bg-[#FFFDF2] shadow-[5px_5px_0_#8BC5CA] ${className}`}
    >
      {title ? (
        <SnowHeader
          title={title}
          subtitle={subtitle}
          badge={badge}
          icon={icon}
          decoration={decoration}
          size={headerSize}
          action={headerAction}
        />
      ) : (
        <div
          aria-hidden="true"
          className="h-[7px] w-full bg-gradient-to-r from-[#F4E9D7]/90 via-[#E6EEF4]/85 to-[#F4E9D7]/90"
        />
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
};
