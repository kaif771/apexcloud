import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { ChevronLeft, ChevronRight, LucideIcon, Snowflake, Sparkles } from 'lucide-react';
import { UserRole } from '@/types';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  badge?: string;
}

interface SidebarProps {
  variant: UserRole;
  items: NavItem[];
  footerNote?: string;
  collapsible?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  variant,
  items,
  footerNote,
  collapsible = false,
}) => {
  const isAdmin = variant === 'admin';
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={`hidden shrink-0 flex-col border-r-2 border-[#355F63] bg-[#EFFBFC] transition-all duration-200 lg:flex ${
        collapsed ? 'w-20' : 'w-[272px]'
      }`}
    >
      {/* Frosted snow-cap header band */}
      <div className="relative flex h-16 items-center justify-between gap-2 overflow-hidden border-b-2 border-[#355F63] bg-[#E6F6F6] px-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 right-0 top-0 h-[5px] bg-[#FFFDF2]"
        />
        <div className="flex min-w-0 items-center gap-3 pt-1">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md border-2 ${
              isAdmin
                ? 'border-[#7E3033] bg-[#D94B4B] text-[#FFFDF2] shadow-[2px_2px_0_#355F63]'
                : 'border-[#355F63] bg-[#C8EFED] text-[#18384A] shadow-[2px_2px_0_#355F63]'
            }`}
          >
            {isAdmin ? <Snowflake className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="whitespace-nowrap font-display text-[13px] font-extrabold text-[#0F2937]">
                Secret Santa, Sorted
              </p>
              <p
                className={`truncate text-[10px] font-bold uppercase tracking-[0.14em] ${
                  isAdmin ? 'text-[#B83A45]' : 'text-[#2E7261]'
                }`}
              >
                {isAdmin ? 'Organizer Hub' : 'Participant Portal'}
              </p>
            </div>
          )}
        </div>

        {collapsible && (
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border-2 border-[#355F63] bg-[#FFFDF2] text-[#355F63] shadow-[2px_2px_0_#8BC5CA] transition hover:bg-[#C8EFED] hover:text-[#18384A]"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1.5 px-3 py-5" aria-label="Sidebar navigation">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/app' || item.to === '/admin'}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                `group flex items-center ${
                  collapsed ? 'justify-center px-2' : 'justify-between px-3.5'
                } rounded-md border-2 py-2.5 text-sm font-bold transition ${
                  isActive
                    ? isAdmin
                      ? 'border-[#7E3033] bg-[#D94B4B] text-[#FFFDF2] shadow-[3px_3px_0_#355F63]'
                      : 'border-[#355F63] bg-[#C8EFED] text-[#18384A] shadow-[3px_3px_0_#355F63]'
                    : 'border-transparent text-[#55717A] hover:border-[#9FD1CE] hover:bg-[#FFFDF2] hover:text-[#18384A]'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </span>
              {!collapsed && item.badge && (
                <span className="rounded-full border border-[#355F63] bg-[#FFFDF2] px-2 py-0.5 font-mono text-[10px] font-bold text-[#18384A]">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {!collapsed && footerNote && (
        <div className="m-3 rounded-lg border-2 border-[#9FD1CE] bg-[#FFFDF2] p-3.5 text-xs font-medium leading-relaxed text-[#55717A] shadow-[3px_3px_0_#B6DDE0]">
          {footerNote}
        </div>
      )}
    </aside>
  );
};
