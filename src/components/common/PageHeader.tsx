import React from 'react';
import { LucideIcon } from 'lucide-react';
import { SnowDecoration, SnowHeader } from '@/components/common/SnowHeader';

interface PageHeaderProps {
  badge?: string;
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  decoration?: SnowDecoration;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  badge,
  title,
  subtitle,
  icon,
  decoration = 'tree',
  actions,
}) => {
  return (
    <div className="overflow-hidden rounded-lg border-2 border-[#355F63] bg-[#FFFDF2] shadow-[6px_6px_0_#8BC5CA]">
      <SnowHeader
        badge={badge}
        title={title}
        subtitle={subtitle}
        icon={icon}
        decoration={decoration}
        size="hero"
        className="border-b-0"
        action={actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : undefined}
      />
    </div>
  );
};
