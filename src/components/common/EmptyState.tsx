import React from 'react';
import { LucideIcon, Sparkles } from 'lucide-react';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon = Sparkles,
  title,
  description,
  action,
}) => {
  return (
    <div className="glass-panel flex flex-col items-center justify-center rounded-2xl px-6 py-12 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-champagne-400/25 bg-champagne-400/10 text-champagne-300">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="font-display text-lg font-medium text-frost-white">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-frost-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
};
