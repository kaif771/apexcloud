import React from 'react';
import { CheckCircle2, FastForward, Lock, Sparkles } from 'lucide-react';
import { MissionStep } from '@/types';

interface MissionCardProps {
  mission: MissionStep;
  isActive?: boolean;
  onSelect?: () => void;
  onSkip?: (id: string) => void;
}

export const MissionCard: React.FC<MissionCardProps> = ({
  mission,
  isActive = false,
  onSelect,
  onSkip,
}) => {
  const isCompleted = mission.status === 'completed';
  const isSkipped = mission.status === 'skipped';
  const isUnlocked = mission.status === 'unlocked';
  const isLocked = mission.status === 'locked';

  return (
    <div
      onClick={!isLocked && onSelect ? onSelect : undefined}
      className={`rounded-xl border-2 p-5 transition ${
        !isLocked && onSelect ? 'cursor-pointer hover:-translate-y-0.5' : ''
      } ${
        isActive
          ? 'border-[#C49027] bg-[#FFF8E4] shadow-[4px_4px_0_#D9A73E]'
          : isCompleted
            ? 'border-[#5CA991] bg-[#EDF9F4] shadow-[3px_3px_0_#8DCBB7]'
            : isSkipped
              ? 'border-[#9CC3C7] bg-[#F4F9FA] opacity-90'
              : isUnlocked
                ? 'border-[#1E4652] bg-white shadow-[3px_3px_0_#8ABEC2]'
                : 'border-[#9CC3C7] bg-[#F2F7F9] opacity-80'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#6B4700]">
            {mission.subtitle}
          </p>
          <h3 className="mt-1 text-lg font-bold text-[#0F2937]">{mission.title}</h3>
        </div>

        <div className="flex items-center gap-1.5">
          {isCompleted && (
            <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#5CA991] bg-[#E2F5EE] px-2.5 py-0.5 text-xs font-bold text-[#135341]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Completed
            </span>
          )}
          {isSkipped && (
            <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#8ABEC2] bg-[#F0F8FA] px-2.5 py-0.5 text-xs font-bold text-[#36525E]">
              <FastForward className="h-3.5 w-3.5" />
              Skipped
            </span>
          )}
          {isUnlocked && (
            <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#C49027] bg-[#FFF4D4] px-2.5 py-0.5 text-xs font-bold text-[#6B4700]">
              <Sparkles className="h-3.5 w-3.5" />
              Available
            </span>
          )}
          {isLocked && (
            <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#9CC3C7] bg-white px-2.5 py-0.5 text-xs font-bold text-[#4D6B77]">
              <Lock className="h-3.5 w-3.5" />
              Locked
            </span>
          )}
        </div>
      </div>

      <p className="mt-2 text-sm leading-relaxed text-[#36525E]">{mission.description}</p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#CBECE9] pt-3 text-xs">
        <span className="font-medium text-[#36525E]">
          Badge: <strong className="text-[#6B4700]">{mission.rewardBadge}</strong>
          {mission.optional ? ' · Optional' : ''}
        </span>

        {isUnlocked && mission.optional && onSkip && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSkip(mission.id);
            }}
            className="inline-flex items-center gap-1 rounded-md border-2 border-[#7FB7BC] bg-white px-2.5 py-1 text-xs font-bold text-[#1E4652] transition hover:bg-[#E6F4F9]"
          >
            <FastForward className="h-3 w-3" />
            Skip Optional
          </button>
        )}
      </div>
    </div>
  );
};
