import React from 'react';
import { Snowflake } from 'lucide-react';

interface LoadingStateProps {
  label?: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  label = 'Preparing winter wonderland...',
}) => {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#A9C9DB]/20 bg-[#172638] px-6 py-12 shadow-winter">
      <Snowflake
        className="h-7 w-7 animate-spin text-[#A9C9DB]"
        style={{ animationDuration: '4.2s' }}
      />
      <p className="text-sm font-medium text-[#AAB5C3]">{label}</p>
    </div>
  );
};
