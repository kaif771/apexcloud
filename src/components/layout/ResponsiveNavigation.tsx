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
      className="fixed bottom-0 left-0 right-0 z-40 border-t-2 border-[#355F63] bg-[#EFFBFC]/95 px-2 py-1.5 backdrop-blur-md lg:hidden"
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
                `flex min-w-[54px] flex-1 flex-col items-center gap-0.5 rounded-md border-2 px-1.5 py-1 text-[10px] font-bold transition ${
                  isActive
                    ? isAdmin
                      ? 'border-[#7E3033] bg-[#D94B4B] text-[#FFFDF2]'
                      : 'border-[#355F63] bg-[#C8EFED] text-[#18384A]'
                    : 'border-transparent text-[#55717A] hover:text-[#18384A]'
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
