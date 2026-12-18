import React from 'react';
import { NavLink } from 'react-router-dom';
import { NavItem } from '@/components/layout/Sidebar';
import { UserRole } from '@/types';

interface ResponsiveNavigationProps {
  variant: UserRole;
  items: NavItem[];
}

export const ResponsiveNavigation: React.FC<ResponsiveNavigationProps> = ({ variant, items }) => {
  const isAdmin = variant === 'admin';

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className={`fixed bottom-0 left-0 right-0 z-40 border-t px-2 py-1.5 backdrop-blur-xl lg:hidden ${
        isAdmin
          ? 'border-slate-400/20 bg-[#050914]/95'
          : 'border-champagne-400/20 bg-[#081024]/95'
      }`}
    >
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-1 overflow-x-auto">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/app' || item.to === '/admin'}
              className={({ isActive }) =>
                `flex min-w-[54px] flex-1 flex-col items-center gap-0.5 rounded-lg px-1.5 py-1 text-[10px] font-medium transition ${
                  isActive
                    ? isAdmin
                      ? 'bg-festive-red/15 text-rose-200'
                      : 'bg-champagne-400/15 text-champagne-200'
                    : 'text-frost-muted hover:text-frost-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="max-w-[60px] truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};
