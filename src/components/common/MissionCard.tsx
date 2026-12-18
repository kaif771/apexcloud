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
      className={`rounded-2xl border p-5 transition ${
        !isLocked && onSelect ? 'cursor-pointer' : ''
      } ${
        isActive
          ? 'border-champagne-400/60 bg-champagne-400/10 shadow-gold'
          : isCompleted
            ? 'border-emerald-400/30 bg-emerald-950/20'
            : isSkipped
              ? 'border-slate-400/20 bg-midnight-900/50 opacity-85'
              : isUnlocked
                ? 'border-champagne-400/35 bg-champagne-400/5 hover:border-champagne-400/55'
                : 'border-white/10 bg-midnight-900/45 opacity-70'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-champagne-300">
            {mission.subtitle}
          </p>
          <h3 className="mt-1 font-display text-lg font-semibold text-frost-white">
            {mission.title}
          </h3>
        </div>

        <div className="flex items-center gap-1.5">
          {isCompleted && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-400/15 px-2.5 py-0.5 text-xs font-medium text-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Completed
            </span>
          )}
          {isSkipped && (
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-400/30 bg-white/5 px-2.5 py-0.5 text-xs font-medium text-frost-muted">
              <FastForward className="h-3.5 w-3.5" />
              Skipped
            </span>
          )}
          {isUnlocked && (
            <span className="inline-flex items-center gap-1 rounded-full border border-champagne-400/40 bg-champagne-400/15 px-2.5 py-0.5 text-xs font-medium text-champagne-200">
              <Sparkles className="h-3.5 w-3.5" />
              Available
            </span>
          )}
          {isLocked && (
            <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-xs font-medium text-frost-muted">
              <Lock className="h-3.5 w-3.5" />
              Locked
            </span>
          )}
        </div>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-frost-muted">{mission.description}</p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11px]">
        <span className="text-frost-muted">
          Badge: <strong className="text-champagne-200">{mission.rewardBadge}</strong>
          {mission.optional ? ' · Optional' : ''}
        </span>

        {isUnlocked && mission.optional && onSkip && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSkip(mission.id);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-frost-muted transition hover:text-frost-white"
          >
            <FastForward className="h-3 w-3" />
            Skip Optional
          </button>
        )}
      </div>
    </div>
  );
};
