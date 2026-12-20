import React from 'react';
import { Snowflake } from 'lucide-react';

interface LoadingStateProps {
  label?: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  label = 'Preparing winter wonderland...',
}) => {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-[#355F63] bg-[#FFFDF2] px-6 py-12 shadow-[5px_5px_0_#8BC5CA]">
      <Snowflake
        className="h-7 w-7 animate-spin text-[#355F63]"
        style={{ animationDuration: '4.2s' }}
      />
      <p className="text-sm font-bold text-[#55717A]">{label}</p>
    </div>
  );
};
