import React from 'react';
import { LucideIcon, Snowflake } from 'lucide-react';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon = Snowflake,
  title,
  description,
  action,
}) => {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#A9C9DB]/25 bg-[#111B2A] px-6 py-11 text-center">
      <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-full border border-[#A9C9DB]/30 bg-[#172638] text-[#A9C9DB]">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="font-display text-lg font-medium text-[#F3F5F7]">{title}</h3>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#AAB5C3] sm:text-sm">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
};
