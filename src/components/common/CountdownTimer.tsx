import React from 'react';
import { Clock } from 'lucide-react';
import { useCountdown } from '@/hooks/useCountdown';

interface CountdownTimerProps {
  targetIso: string;
  label?: string;
  compact?: boolean;
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  targetIso,
  label = 'Grand Exchange Countdown',
  compact = false,
}) => {
  const { days, hours, minutes, seconds, isComplete } = useCountdown(targetIso);

  const units = [
    { key: 'Days', value: days },
    { key: 'Hrs', value: hours },
    { key: 'Min', value: minutes },
    { key: 'Sec', value: seconds },
  ];

  return (
    <div className="glass-panel-elevated rounded-2xl p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-champagne-300">
          <Clock className="h-3.5 w-3.5" />
          <span>{label}</span>
        </div>
        <span className="rounded-full border border-champagne-400/25 bg-champagne-400/10 px-2.5 py-0.5 text-[11px] font-medium text-champagne-200">
          {isComplete ? 'Reveal Live' : 'Dec 24 · 20:00 UTC'}
        </span>
      </div>

      <div className={`grid grid-cols-4 ${compact ? 'gap-2' : 'gap-2.5 sm:gap-3'}`}>
        {units.map((unit) => (
          <div
            key={unit.key}
            className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-midnight-900/75 py-2.5"
          >
            <span
              className={`font-mono font-semibold tabular-nums text-frost-white ${
                compact ? 'text-lg' : 'text-xl sm:text-2xl'
              }`}
            >
              {String(unit.value).padStart(2, '0')}
            </span>
            <span className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-frost-muted">
              {unit.key}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
