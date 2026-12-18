import React from 'react';
import { MapPin, Sparkles } from 'lucide-react';
import { Participant } from '@/types';
import { getInitials } from '@/utils/formatters';

interface ParticipantCardProps {
  participant: Participant;
  onSelect?: (participant: Participant) => void;
}

const REG_BADGE: Record<Participant['registrationStatus'], { label: string; style: string }> = {
  verified: {
    label: 'Verified',
    style: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
  },
  wishlist_pending: {
    label: 'Wishlist Pending',
    style: 'border-champagne-400/30 bg-champagne-400/10 text-champagne-200',
  },
  invited: {
    label: 'Invited',
    style: 'border-rose-400/30 bg-rose-400/10 text-rose-200',
  },
};

export const ParticipantCard: React.FC<ParticipantCardProps> = ({ participant, onSelect }) => {
  const badge = REG_BADGE[participant.registrationStatus];

  return (
    <div
      onClick={onSelect ? () => onSelect(participant) : undefined}
      className={`glass-panel rounded-2xl p-4 transition ${
        onSelect ? 'cursor-pointer hover:border-champagne-400/35' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-champagne-400/35 bg-midnight-700 font-semibold text-champagne-200">
            {getInitials(participant.name)}
          </div>
          <div>
            <h4 className="text-sm font-semibold text-frost-white">{participant.name}</h4>
            <p className="flex items-center gap-1 text-xs text-frost-muted">
              <Sparkles className="h-3 w-3 text-champagne-300" />
              <span>{participant.codename}</span>
            </p>
          </div>
        </div>
        <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${badge.style}`}>
          {badge.label}
        </span>
      </div>

      <div className="mt-3 flex items-center gap-1.5 text-xs text-frost-muted">
        <MapPin className="h-3.5 w-3.5 text-champagne-300" />
        <span>
          {participant.city}, {participant.country}
        </span>
        <span className="ml-auto rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-frost-slate">
          Mock Hub
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {participant.interests.slice(0, 3).map((interest) => (
          <span
            key={interest}
            className="rounded-md border border-white/10 bg-midnight-900/60 px-2 py-0.5 text-[11px] text-frost-muted"
          >
            {interest}
          </span>
        ))}
      </div>

      <div className="mt-3.5 border-t border-white/10 pt-2.5">
        <div className="mb-1 flex items-center justify-between text-[11px]">
          <span className="text-frost-muted">Wishlist ({participant.wishlistCount} items)</span>
          <span className="font-mono text-champagne-200">{participant.wishlistCompletion}%</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-midnight-900">
          <div
            className="h-full rounded-full bg-gradient-to-r from-champagne-500 to-champagne-200"
            style={{ width: `${participant.wishlistCompletion}%` }}
          />
        </div>
      </div>
    </div>
  );
};
