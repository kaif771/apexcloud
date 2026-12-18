import React from 'react';
import { Snowflake } from 'lucide-react';

interface LoadingStateProps {
  label?: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  label = 'Preparing winter intelligence...',
}) => {
  return (
    <div className="glass-panel flex flex-col items-center justify-center gap-3 rounded-2xl px-6 py-12">
      <Snowflake className="h-7 w-7 animate-spin text-champagne-300" style={{ animationDuration: '4s' }} />
      <p className="text-sm font-medium text-frost-muted">{label}</p>
    </div>
  );
};
