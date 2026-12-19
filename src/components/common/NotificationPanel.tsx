import React from 'react';
import { Bell, CheckCheck, Clock, Gift, ShieldAlert, Sparkles } from 'lucide-react';
import { WinterPanel } from '@/components/common/WinterPanel';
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
    <WinterPanel
      title="Recent Activity"
      icon={Bell}
      decoration="ornament"
      badge={unreadCount > 0 ? `${unreadCount} new` : undefined}
      headerAction={
        unreadCount > 0 ? (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1 rounded-lg border border-[#A9C9DB]/25 bg-[#111B2A] px-2.5 py-1 text-[11px] font-medium text-[#A9C9DB] transition hover:border-[#F4E9D7]/40 hover:text-[#F4E9D7]"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Mark read
          </button>
        ) : undefined
      }
      bodyClassName="space-y-2.5 p-4"
    >
      {notifications.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#A9C9DB]/20 bg-[#111B2A] p-4 text-center text-xs text-[#AAB5C3]">
          All quiet on this winter night. No new updates yet.
        </p>
      ) : (
        notifications.map((item) => {
          const Icon = CATEGORY_ICON[item.category];
          return (
            <div
              key={item.id}
              className={`flex items-start gap-3 rounded-xl border p-3 transition ${
                item.unread
                  ? 'border-[#A9C9DB]/30 bg-[#111B2A]'
                  : 'border-[#A9C9DB]/10 bg-[#111B2A]/65'
              }`}
            >
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#A9C9DB]/20 bg-[#172638] text-[#A9C9DB]">
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium text-[#F3F5F7]">{item.title}</p>
                  <span className="shrink-0 text-[11px] text-[#738294]">{item.timestamp}</span>
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-[#AAB5C3]">
                  {item.description}
                </p>
              </div>
            </div>
          );
        })
      )}
    </WinterPanel>
  );
};
