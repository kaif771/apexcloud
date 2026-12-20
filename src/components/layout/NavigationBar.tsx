import React, { useState } from 'react';
import { Cloud, Gift, Menu, Snowflake, X } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { IS_LIVE_AWS } from '@/services/exchangeClient';

const NAV_LINKS = [
  { label: 'Participant', to: '/app' },
  { label: 'Admin', to: '/admin' },
  { label: 'Reveal', to: '/reveal' },
  { label: 'AWS Stack', to: '/aws' },
];

export const NavigationBar: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-3.5 py-2 text-xs font-black transition sm:text-sm ${
      isActive
        ? 'border-2 border-[#355F63] bg-[#C8EFED] text-[#18384A] shadow-[3px_3px_0_#355F63]'
        : 'border-2 border-transparent text-[#55717A] hover:border-[#9FD1CE] hover:bg-white/70 hover:text-[#18384A]'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b-2 border-[#355F63] bg-[#EFFBFC]/95 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A9C9DB]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-md border-2 border-[#7E3033] bg-[#D94B4B] text-[#FFFDF2] shadow-[3px_3px_0_#355F63]">
            <Gift className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-display text-base font-black tracking-tight text-[#18384A] sm:text-lg">
            Secret Santa, Sorted
          </span>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((item) => (
            <NavLink key={item.to} to={item.to} className={navClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {IS_LIVE_AWS ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2E7261]/55 bg-[#21453B]/55 px-3 py-1 text-xs font-semibold text-[#9DE0CC]">
              <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
              Live AWS
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A9C9DB]/25 bg-[#172638] px-3 py-1 text-xs font-semibold text-[#F4E9D7]">
              <Snowflake className="h-3 w-3 text-[#A9C9DB]" aria-hidden="true" />
              Demo
            </span>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#A9C9DB]/20 bg-[#101D30] text-[#F3F5F7] md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[#A9C9DB]/15 bg-[#101D30]/95 px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1.5">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={navClass}
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
};
