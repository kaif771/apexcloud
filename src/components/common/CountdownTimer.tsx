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
    <div className="overflow-hidden rounded-xl border-2 border-[#1E4652] bg-white shadow-[4px_4px_0_#8ABEC2]">
      <div
        aria-hidden="true"
        className="h-[5px] w-full bg-gradient-to-r from-[#CBECE9] via-[#D9A73E]/60 to-[#CBECE9]"
      />
      <div className="p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1E4652]">
            <Clock className="h-4 w-4 text-[#C8353B]" />
            <span>{label}</span>
          </div>
          <span className="rounded-full border-2 border-[#C49027] bg-[#FFF4D4] px-2.5 py-0.5 text-xs font-bold text-[#6B4700]">
            {isComplete ? 'Exchange Live' : 'Dec 24 · 20:00 UTC'}
          </span>
        </div>

        <div className={`grid grid-cols-4 ${compact ? 'gap-2' : 'gap-2.5'}`}>
          {units.map((unit) => (
            <div
              key={unit.key}
              className="flex flex-col items-center justify-center rounded-lg border-2 border-[#7FB7BC] bg-[#F2F8FA] py-3"
            >
              <span
                className={`font-mono font-extrabold tabular-nums text-[#0F2937] ${
                  compact ? 'text-xl' : 'text-2xl sm:text-3xl'
                }`}
              >
                {String(unit.value).padStart(2, '0')}
              </span>
              <span className="mt-0.5 text-xs font-bold uppercase tracking-wider text-[#36525E]">
                {unit.key}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
