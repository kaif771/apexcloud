import React from 'react';
import { NavLink } from 'react-router-dom';
import { LucideIcon, Snowflake, Sparkles } from 'lucide-react';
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
}

export const Sidebar: React.FC<SidebarProps> = ({ variant, items, footerNote }) => {
  const isAdmin = variant === 'admin';

  return (
    <aside
      className={`hidden w-64 shrink-0 flex-col border-r lg:flex ${
        isAdmin
          ? 'border-slate-400/15 bg-[#050914]/95'
          : 'border-champagne-400/15 bg-[#081024]/90'
      } backdrop-blur-xl`}
    >
      <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
            isAdmin
              ? 'border-rose-400/35 bg-festive-red/20 text-rose-200'
              : 'border-champagne-400/35 bg-champagne-400/15 text-champagne-200'
          }`}
        >
          {isAdmin ? <Snowflake className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
        </div>
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-semibold text-frost-white">
            Secret Santa, Sorted
          </p>
          <p
            className={`truncate text-[11px] font-medium uppercase tracking-wider ${
              isAdmin ? 'text-rose-300' : 'text-champagne-300'
            }`}
          >
            {isAdmin ? 'North Pole Command' : 'Participant Portal'}
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Sidebar navigation">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/app' || item.to === '/admin'}
              className={({ isActive }) =>
                `group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? isAdmin
                      ? 'border border-rose-400/30 bg-festive-red/15 text-frost-white shadow-crimson'
                      : 'border border-champagne-400/30 bg-champagne-400/15 text-champagne-100 shadow-gold-sm'
                    : 'border border-transparent text-frost-muted hover:bg-white/5 hover:text-frost-white'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.badge && (
                <span className="rounded-full bg-champagne-400/20 px-2 py-0.5 font-mono text-[10px] text-champagne-200">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {footerNote && (
        <div className="m-3 rounded-xl border border-white/10 bg-midnight-900/60 p-3.5 text-xs text-frost-muted">
          {footerNote}
        </div>
      )}
    </aside>
  );
};
