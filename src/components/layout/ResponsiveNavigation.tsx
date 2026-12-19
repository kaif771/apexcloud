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
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#A9C9DB]/20 bg-[#101D30]/95 px-2 py-1.5 backdrop-blur-lg lg:hidden"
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
                      ? 'bg-[#BD454B]/20 text-[#F4E9D7]'
                      : 'bg-[#172638] text-[#A9C9DB]'
                    : 'text-[#AAB5C3] hover:text-[#F3F5F7]'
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
