import React from 'react';
import { Calendar, Coins, Copy, MapPin, Pencil, Users } from 'lucide-react';
import { SnowHeader } from '@/components/common/SnowHeader';
import { ExchangeEvent } from '@/types';
import { formatCurrency } from '@/utils/formatters';

interface EventCardProps {
  event: ExchangeEvent;
  actionLabel?: string;
  onAction?: () => void;
  onEdit?: (event: ExchangeEvent) => void;
  onCopyInvite?: (event: ExchangeEvent) => void;
}

const STATUS_BADGE: Record<ExchangeEvent['status'], { label: string; classes: string }> = {
  active: {
    label: 'Active Exchange',
    classes: 'border-[#73B8A3] bg-[#E4F6F0] text-[#1E5C4B]',
  },
  matching_open: {
    label: 'Matching Open',
    classes: 'border-[#355F63] bg-[#C8EFED] text-[#18384A]',
  },
  upcoming: {
    label: 'Upcoming',
    classes: 'border-[#C49A45] bg-[#FFF6DC] text-[#7A5710]',
  },
  completed: {
    label: 'Completed',
    classes: 'border-[#9FD1CE] bg-[#EFFBFC] text-[#55717A]',
  },
};

export const EventCard: React.FC<EventCardProps> = ({
  event,
  actionLabel,
  onAction,
  onEdit,
  onCopyInvite,
}) => {
  const status = STATUS_BADGE[event.status];

  return (
    <div className="flex flex-col overflow-hidden rounded-lg border-2 border-[#355F63] bg-[#FFFDF2] shadow-[5px_5px_0_#8BC5CA] transition hover:-translate-y-0.5">
      <SnowHeader
        size="compact"
        badge={event.code}
        title={event.name}
        decoration="gift"
        action={
          <span
            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${status.classes}`}
          >
            {status.label}
          </span>
        }
      />

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <p className="text-sm text-[#AAB5C3]">{event.tagline}</p>

          <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs text-[#AAB5C3]">
            <div className="flex items-center gap-2 rounded-xl border border-[#A9C9DB]/10 bg-[#111B2A] px-3 py-2">
              <Users className="h-3.5 w-3.5 text-[#A9C9DB]" />
              <span>{event.participantCount} participants</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-[#A9C9DB]/10 bg-[#111B2A] px-3 py-2">
              <Coins className="h-3.5 w-3.5 text-[#D9B66E]" />
              <span>
                {formatCurrency(event.giftBudget.min, event.giftBudget.currency)}–
                {formatCurrency(event.giftBudget.max, event.giftBudget.currency)}
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-[#A9C9DB]/10 bg-[#111B2A] px-3 py-2">
              <Calendar className="h-3.5 w-3.5 text-[#BD454B]" />
              <span>{new Date(event.exchangeDeadline).toLocaleDateString()}</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-[#A9C9DB]/10 bg-[#111B2A] px-3 py-2">
              <MapPin className="h-3.5 w-3.5 text-[#A9C9DB]" />
              <span className="truncate">{event.regionLabel}</span>
            </div>
          </div>
        </div>

        <div className="mt-4 border-t border-[#A9C9DB]/10 pt-3.5">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-[#55717A]">Wishlist completion</span>
            <span className="font-mono font-bold text-[#18384A]">
              {event.wishlistCompletionRate}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full border border-[#355F63]/40 bg-[#EFFBFC]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#2E7261] to-[#8BC5CA]"
              style={{ width: `${event.wishlistCompletionRate}%` }}
            />
          </div>

          {(onCopyInvite || onEdit) && (
            <div className="mt-3.5 flex flex-wrap gap-2">
              {onCopyInvite && (
                <button
                  type="button"
                  onClick={() => onCopyInvite(event)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#A9C9DB]/25 bg-[#111B2A] px-3 py-2 text-xs font-semibold text-[#F3F5F7] transition hover:border-[#A9C9DB]/50"
                >
                  <Copy className="h-3.5 w-3.5 text-[#A9C9DB]" />
                  Copy Invite Link
                </button>
              )}
              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(event)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-[#101D30] px-3 py-2 text-xs font-semibold text-[#AAB5C3] transition hover:text-[#F3F5F7]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
              )}
            </div>
          )}

          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="mt-3.5 w-full rounded-md border-2 border-[#7E3033] bg-[#D94B4B] py-2 text-xs font-bold text-[#FFFDF2] shadow-[3px_3px_0_#7E3033] transition hover:-translate-y-0.5 hover:bg-[#B83A45]"
            >
              {actionLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
