import React from 'react';
import { Calendar, Coins, Copy, MapPin, Pencil, Users } from 'lucide-react';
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
    classes: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
  },
  matching_open: {
    label: 'Matching Open',
    classes: 'border-champagne-400/35 bg-champagne-400/10 text-champagne-200',
  },
  upcoming: {
    label: 'Upcoming',
    classes: 'border-sky-400/30 bg-sky-400/10 text-sky-200',
  },
  completed: {
    label: 'Completed',
    classes: 'border-white/15 bg-white/5 text-frost-muted',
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
    <div className="glass-panel flex flex-col justify-between rounded-2xl p-5 transition hover:border-champagne-400/35">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs uppercase tracking-wider text-champagne-300">
            {event.code}
          </span>
          <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${status.classes}`}>
            {status.label}
          </span>
        </div>

        <h3 className="mt-2.5 font-display text-lg font-semibold text-frost-white">
          {event.name}
        </h3>
        <p className="mt-1 text-sm text-frost-muted">{event.tagline}</p>

        <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs text-frost-muted">
          <div className="flex items-center gap-2 rounded-lg border border-white/5 bg-midnight-900/50 px-3 py-2">
            <Users className="h-3.5 w-3.5 text-champagne-300" />
            <span>{event.participantCount} participants</span>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-white/5 bg-midnight-900/50 px-3 py-2">
            <Coins className="h-3.5 w-3.5 text-champagne-300" />
            <span>
              {formatCurrency(event.giftBudget.min, event.giftBudget.currency)}–
              {formatCurrency(event.giftBudget.max, event.giftBudget.currency)}
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-white/5 bg-midnight-900/50 px-3 py-2">
            <Calendar className="h-3.5 w-3.5 text-champagne-300" />
            <span>Exchange: {new Date(event.exchangeDeadline).toLocaleDateString()}</span>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-white/5 bg-midnight-900/50 px-3 py-2">
            <MapPin className="h-3.5 w-3.5 text-champagne-300" />
            <span className="truncate">{event.regionLabel}</span>
          </div>
        </div>
      </div>

      <div className="mt-4 border-t border-white/10 pt-3.5">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-frost-muted">Wishlist completion</span>
          <span className="font-mono font-medium text-champagne-200">
            {event.wishlistCompletionRate}%
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-midnight-900">
          <div
            className="h-full rounded-full bg-gradient-to-r from-champagne-500 to-champagne-200"
            style={{ width: `${event.wishlistCompletionRate}%` }}
          />
        </div>

        {(onCopyInvite || onEdit) && (
          <div className="mt-3.5 flex flex-wrap gap-2">
            {onCopyInvite && (
              <button
                type="button"
                onClick={() => onCopyInvite(event)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-champagne-400/30 bg-champagne-400/10 px-3 py-2 text-xs font-semibold text-champagne-200 transition hover:bg-champagne-400/20"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Invite Link
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(event)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-frost-white transition hover:border-champagne-400/35"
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
            className="mt-3.5 w-full rounded-xl border border-champagne-400/30 bg-champagne-400/10 py-2 text-xs font-semibold text-champagne-200 transition hover:bg-champagne-400/20"
          >
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
};
