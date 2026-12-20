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
    <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-[#8BC5CA] bg-[#EFFBFC] px-6 py-11 text-center">
      <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#355F63] bg-[#FFFDF2] text-[#355F63] shadow-[2px_2px_0_#8BC5CA]">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="font-display text-lg font-black text-[#18384A]">{title}</h3>
      <p className="mt-1.5 max-w-md text-xs font-medium leading-relaxed text-[#55717A] sm:text-sm">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
};
