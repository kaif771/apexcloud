import React from 'react';
import { motion } from 'framer-motion';
import { Gift } from 'lucide-react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { SnowfallBackground } from '@/components/common/SnowfallBackground';
import { NavigationBar } from '@/components/layout/NavigationBar';

export const AppLayout: React.FC = () => {
  const { pathname } = useLocation();

  return (
    <div className="sky-grid-bg relative flex min-h-screen flex-col text-[#18384A]">
      <SnowfallBackground density="subtle" showDecorations />
      <NavigationBar />

      <main className="relative z-10 flex-1">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
          >
            <Outlet />
          </motion.div>
        </div>
      </main>

      <footer className="relative z-10 border-t-2 border-[#355F63] bg-[#EFFBFC]">
        <div
          aria-hidden="true"
          className="h-[4px] w-full bg-gradient-to-r from-[#C8EFED] via-[#D94B4B]/40 to-[#C8EFED]"
        />
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-6 text-xs text-[#55717A] sm:flex-row sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md border-2 border-[#7E3033] bg-[#D94B4B] text-[#FFFDF2] shadow-[2px_2px_0_#355F63]">
              <Gift className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <p>
              <span className="font-bold text-[#18384A]">Secret Santa, Sorted</span> · Winter
              Wonderland Exchange ·{' '}
              <span className="font-semibold text-[#355F63]">Build for Winter, Run It on AWS</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 font-semibold">
            <Link to="/app" className="transition hover:text-[#D94B4B]">
              Participant Portal
            </Link>
            <Link to="/admin" className="transition hover:text-[#D94B4B]">
              Admin Dashboard
            </Link>
            <Link to="/reveal" className="transition hover:text-[#D94B4B]">
              Reveal Match
            </Link>
            <Link to="/aws" className="transition hover:text-[#D94B4B]">
              AWS Architecture
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
