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
  label = 'Christmas Countdown',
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
    <div className="overflow-hidden rounded-2xl border border-[#A9C9DB]/20 bg-[#111B2A]">
      <div
        aria-hidden="true"
        className="h-[4px] w-full bg-gradient-to-r from-[#F4E9D7]/75 via-[#A9C9DB]/50 to-[#F4E9D7]/75"
      />
      <div className="p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A9C9DB]">
            <Clock className="h-3.5 w-3.5" />
            <span>{label}</span>
          </div>
          <span className="rounded-full border border-[#F4E9D7]/20 bg-[#172638] px-2.5 py-0.5 text-[10px] font-medium text-[#F4E9D7]">
            {isComplete ? 'Exchange Live' : 'Dec 24 · 20:00 UTC'}
          </span>
        </div>

        <div className={`grid grid-cols-4 ${compact ? 'gap-2' : 'gap-2.5'}`}>
          {units.map((unit) => (
            <div
              key={unit.key}
              className="flex flex-col items-center justify-center rounded-xl border border-[#A9C9DB]/10 bg-[#172638] py-2.5"
            >
              <span
                className={`font-mono font-semibold tabular-nums text-[#F4E9D7] ${
                  compact ? 'text-lg' : 'text-xl sm:text-2xl'
                }`}
              >
                {String(unit.value).padStart(2, '0')}
              </span>
              <span className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-[#AAB5C3]">
                {unit.key}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
