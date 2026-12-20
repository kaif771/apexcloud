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
    style: 'border-[#5CA991] bg-[#E2F5EE] text-[#135341]',
  },
  wishlist_pending: {
    label: 'Wishlist Pending',
    style: 'border-[#C49027] bg-[#FFF4D4] text-[#6B4700]',
  },
  invited: {
    label: 'Invited',
    style: 'border-[#D6767C] bg-[#FDEBED] text-[#982228]',
  },
};

export const ParticipantCard: React.FC<ParticipantCardProps> = ({ participant, onSelect }) => {
  const badge = REG_BADGE[participant.registrationStatus];

  return (
    <div
      onClick={onSelect ? () => onSelect(participant) : undefined}
      className={`winter-card p-4 transition ${
        onSelect ? 'cursor-pointer hover:-translate-y-0.5 hover:border-[#1E4652]' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#1E4652] bg-[#CBECE9] font-bold text-[#0F2937]">
            {getInitials(participant.name)}
          </div>
          <div>
            <h4 className="text-sm font-bold text-[#0F2937]">{participant.name}</h4>
            <p className="flex items-center gap-1 text-xs font-medium text-[#36525E]">
              <Sparkles className="h-3.5 w-3.5 text-[#7D5408]" />
              <span>{participant.codename}</span>
            </p>
          </div>
        </div>
        <span className={`rounded-full border-2 px-2.5 py-0.5 text-xs font-bold ${badge.style}`}>
          {badge.label}
        </span>
      </div>

      <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-[#36525E]">
        <MapPin className="h-3.5 w-3.5 text-[#C8353B]" />
        <span>
          {participant.city}, {participant.country}
        </span>
        <span className="ml-auto rounded border border-[#8ABEC2] bg-[#F0F8FA] px-2 py-0.5 text-xs font-semibold text-[#1E4652]">
          Mock Hub
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {participant.interests.slice(0, 3).map((interest) => (
          <span
            key={interest}
            className="rounded-md border border-[#8ABEC2] bg-[#F2F8FA] px-2 py-0.5 text-xs font-medium text-[#1E4652]"
          >
            {interest}
          </span>
        ))}
      </div>

      <div className="mt-3.5 border-t border-[#CBECE9] pt-2.5">
        <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
          <span className="text-[#36525E]">Wishlist ({participant.wishlistCount} items)</span>
          <span className="font-mono text-[#0F2937]">{participant.wishlistCompletion}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full border border-[#7FB7BC] bg-[#F0F8FA]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#1F6A56] to-[#D9A73E]"
            style={{ width: `${participant.wishlistCompletion}%` }}
          />
        </div>
      </div>
    </div>
  );
};
