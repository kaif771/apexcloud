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
      className={`hidden shrink-0 flex-col border-r border-[#A9C9DB]/15 bg-[#101D30] transition-all duration-200 lg:flex ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Frosted snow-cap header band */}
      <div className="relative flex h-16 items-center justify-between gap-2 overflow-hidden border-b border-[#A9C9DB]/15 bg-gradient-to-b from-[#172638] to-[#101D30] px-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 right-0 top-0 h-[5px] bg-gradient-to-r from-[#F4E9D7] via-[#E4ECF2] to-[#F4E9D7]"
        />
        <div className="flex min-w-0 items-center gap-3 pt-1">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
              isAdmin
                ? 'border-[#F4E9D7]/25 bg-[#BD454B] text-[#F4E9D7] shadow-crimson'
                : 'border-[#A9C9DB]/30 bg-[#111B2A] text-[#A9C9DB]'
            }`}
          >
            {isAdmin ? <Snowflake className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-semibold text-[#F3F5F7]">
                Secret Santa, Sorted
              </p>
              <p
                className={`truncate text-[10px] font-semibold uppercase tracking-[0.14em] ${
                  isAdmin ? 'text-[#E58A8F]' : 'text-[#A9C9DB]'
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
            className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#A9C9DB]/20 bg-[#111B2A] text-[#AAB5C3] transition hover:border-[#F4E9D7]/40 hover:text-[#F3F5F7]"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Sidebar navigation">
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
                } rounded-xl py-2.5 text-sm font-medium transition ${
                  isActive
                    ? isAdmin
                      ? 'border border-[#BD454B]/45 bg-[#BD454B]/20 text-[#F4E9D7]'
                      : 'border border-[#A9C9DB]/35 bg-[#172638] text-[#F4E9D7] shadow-ice'
                    : 'border border-transparent text-[#AAB5C3] hover:bg-[#172638]/65 hover:text-[#F3F5F7]'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </span>
              {!collapsed && item.badge && (
                <span className="rounded-full border border-[#A9C9DB]/25 bg-[#111B2A] px-2 py-0.5 font-mono text-[10px] text-[#A9C9DB]">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {!collapsed && footerNote && (
        <div className="m-3 rounded-xl border border-[#A9C9DB]/15 bg-[#111B2A] p-3.5 text-xs leading-relaxed text-[#AAB5C3]">
          {footerNote}
        </div>
      )}
    </aside>
  );
};
