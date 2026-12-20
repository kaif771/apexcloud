import React from 'react';
import { motion } from 'framer-motion';
import { Gift } from 'lucide-react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { SnowfallBackground } from '@/components/common/SnowfallBackground';
import { NavigationBar } from '@/components/layout/NavigationBar';

export const AppLayout: React.FC = () => {
  const { pathname } = useLocation();

  return (
    <div className="relative flex min-h-screen flex-col bg-[#DFF7FF] text-[#18384A]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.35) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.35) 1px, transparent 1px)', backgroundSize: '32px 32px' }}>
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
          className="h-[4px] w-full bg-gradient-to-r from-[#101D30] via-[#F4E9D7]/60 to-[#101D30]"
        />
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-6 text-xs text-[#55717A] sm:flex-row sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#F4E9D7]/20 bg-[#BD454B] text-[#F4E9D7]">
              <Gift className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <p>
              <span className="font-semibold text-[#F3F5F7]">Secret Santa, Sorted</span> · Winter
              Wonderland Exchange ·{' '}
              <span className="text-[#A9C9DB]">Build for Winter, Run It on AWS</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link to="/app" className="transition hover:text-[#F4E9D7]">
              Participant Portal
            </Link>
            <Link to="/admin" className="transition hover:text-[#F4E9D7]">
              Admin Dashboard
            </Link>
            <Link to="/reveal" className="transition hover:text-[#F4E9D7]">
              Reveal Match
            </Link>
            <Link to="/aws" className="transition hover:text-[#F4E9D7]">
              AWS Architecture
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
