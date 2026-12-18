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
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-champagne-400/20 bg-midnight-950/75 px-3.5 py-2.5 text-xs text-champagne-200">
      <span className="flex items-center gap-2">
        <Info className="h-4 w-4 shrink-0 text-champagne-300" />
        <span>{message}</span>
      </span>
      <span className="rounded-full border border-champagne-400/30 bg-champagne-400/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-champagne-200">
        {badge}
      </span>
    </div>
  );
};
