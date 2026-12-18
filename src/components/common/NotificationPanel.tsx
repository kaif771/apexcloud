import React from 'react';
import { Bell, CheckCheck, Clock, Gift, ShieldAlert, Sparkles } from 'lucide-react';
import { AppNotification } from '@/types';

interface NotificationPanelProps {
  notifications: AppNotification[];
  onMarkAllRead: () => void;
}

const CATEGORY_ICON = {
  mystery: Sparkles,
  wishlist: Gift,
  deadline: Clock,
  system: ShieldAlert,
};

export const NotificationPanel: React.FC<NotificationPanelProps> = ({
  notifications,
  onMarkAllRead,
}) => {
  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <div className="glass-panel rounded-2xl p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-champagne-300" />
          <h3 className="font-display text-base font-semibold text-frost-white">
            Recent Notifications
          </h3>
          {unreadCount > 0 && (
            <span className="rounded-full bg-festive-red/85 px-2 py-0.5 text-[11px] font-semibold text-white">
              {unreadCount} new
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-frost-muted transition hover:border-champagne-400/30 hover:text-champagne-200"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Mark read
          </button>
        )}
      </div>

      <div className="space-y-3">
        {notifications.map((item) => {
          const Icon = CATEGORY_ICON[item.category];
          return (
            <div
              key={item.id}
              className={`flex items-start gap-3 rounded-xl border p-3 transition ${
                item.unread
                  ? 'border-champagne-400/25 bg-champagne-400/5'
                  : 'border-white/5 bg-midnight-900/40'
              }`}
            >
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-midnight-800 text-champagne-300">
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium text-frost-white">{item.title}</p>
                  <span className="shrink-0 text-[11px] text-frost-slate">{item.timestamp}</span>
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-frost-muted">
                  {item.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
