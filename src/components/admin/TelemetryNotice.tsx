import React from 'react';
import { Info } from 'lucide-react';

interface TelemetryNoticeProps {
  badge?: string;
  message: string;
}

export const TelemetryNotice: React.FC<TelemetryNoticeProps> = ({
  badge = 'Mock Data',
  message,
}) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-[#C49027] bg-[#FFF4D4] px-4 py-3 text-sm font-medium text-[#5C3D00]">
      <span className="flex items-center gap-2">
        <Info className="h-4 w-4 shrink-0 text-[#7D5408]" />
        <span>{message}</span>
      </span>
      <span className="rounded-full border-2 border-[#C49027] bg-white px-2.5 py-0.5 font-mono text-xs font-bold uppercase tracking-wider text-[#6B4700]">
        {badge}
      </span>
    </div>
  );
};
