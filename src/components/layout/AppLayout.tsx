import React from 'react';
import { Cloud, Gift } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { IS_LIVE_AWS } from '@/services/exchangeClient';

export const AppLayout: React.FC = () => {
  const navClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
      isActive
        ? 'bg-[#F1F5F9] text-[#0F172A]'
        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
    }`;

  return (
    <div className="min-h-screen bg-[#FFFDF9] text-[#0F172A] flex flex-col">
      <header className="sticky top-0 z-20 border-b border-[#E2E8F0] bg-[#FFFFFF]/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] focus-visible:ring-offset-2"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#DC2626] text-white shadow-sm">
              <Gift className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-base font-bold tracking-tight text-[#0F172A] sm:text-lg">
              Secret Santa, Sorted
            </span>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <nav aria-label="Main navigation" className="hidden items-center gap-1 sm:flex">
              <NavLink to="/admin" className={navClass}>
                Organizer
              </NavLink>
              <NavLink to="/reveal" className={navClass}>
                Reveal Match
              </NavLink>
              <NavLink to="/aws" className={navClass}>
                AWS Stack
              </NavLink>
            </nav>

            {IS_LIVE_AWS ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#059669]">
                <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                Live on AWS
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-[#D97706]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" aria-hidden="true" />
                Demo Mode
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 bg-gradient-to-b from-[#FFFDF9] to-[#F8FAFC]">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <Outlet />
        </div>
      </main>

      <footer className="border-t border-[#E2E8F0] bg-[#FFFFFF]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-[#64748B] sm:flex-row sm:px-6">
          <p>
            <span className="font-semibold text-[#0F172A]">Secret Santa, Sorted</span> · Built for{' '}
            <span className="font-medium text-[#475569]">Build for Winter, Run It on AWS</span>
          </p>
          <div className="flex items-center gap-4">
            <Link to="/admin" className="hover:text-[#0F172A]">
              Organizer
            </Link>
            <Link to="/reveal" className="hover:text-[#0F172A]">
              Reveal Match
            </Link>
            <Link to="/aws" className="hover:text-[#0F172A]">
              AWS Architecture
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
