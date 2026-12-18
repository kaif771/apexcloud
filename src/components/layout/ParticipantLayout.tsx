import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Gift,
  LayoutDashboard,
  MessageSquareLock,
  Sparkles,
  UserCircle,
  Wand2,
} from 'lucide-react';
import { SnowParticles } from '@/components/common/SnowParticles';
import { ResponsiveNavigation } from '@/components/layout/ResponsiveNavigation';
import { NavItem, Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { useExchangeState } from '@/hooks/useExchangeState';

const ROUTE_TITLES: Record<string, { title: string; subtitle: string }> = {
  '/app': {
    title: 'Winter Atelier Dashboard',
    subtitle: 'Your Secret Santa mission control & holiday exchange progress',
  },
  '/app/mystery': {
    title: 'Mystery Reveal & Missions',
    subtitle: 'Open your wax-sealed envelope and complete missions to decode your recipient',
  },
  '/app/wishlist': {
    title: 'Curated Wishlist',
    subtitle: 'Add, edit, and prioritize thoughtful gift ideas for your Secret Santa',
  },
  '/app/gift-genie': {
    title: 'Gift Genie',
    subtitle: 'Frontend AI prototype concierge tailored to budgets and recipient interests',
  },
  '/app/messages': {
    title: 'Anonymous Whisper Lounge',
    subtitle: 'Masked conversation between Mystery Santa and recipient',
  },
  '/app/profile': {
    title: 'Participant Profile',
    subtitle: 'Customize your winter personality, favorite colors, and gifting quiz',
  },
};

export const ParticipantLayout: React.FC = () => {
  const { pathname } = useLocation();
  const { missions, adminSettings } = useExchangeState();
  const completedMissions = missions.filter(
    (m) => m.status === 'completed' || m.status === 'skipped',
  ).length;

  const navItems: NavItem[] = [
    { label: 'Dashboard', to: '/app', icon: LayoutDashboard },
    {
      label: 'Mystery',
      to: '/app/mystery',
      icon: Sparkles,
      badge: `${completedMissions}/${missions.length}`,
    },
    { label: 'Wishlist', to: '/app/wishlist', icon: Gift },
    { label: 'Gift Genie', to: '/app/gift-genie', icon: Wand2 },
    { label: 'Messages', to: '/app/messages', icon: MessageSquareLock },
    { label: 'Profile', to: '/app/profile', icon: UserCircle },
  ];

  const meta = ROUTE_TITLES[pathname] ?? {
    title: 'Participant Portal',
    subtitle: 'Secret Santa, Sorted — A Christmas Mystery Powered by AI',
  };

  return (
    <div className="relative flex min-h-screen bg-[#071426] bg-winter-radial text-frost-white">
      <SnowParticles density={adminSettings.snowDensity} />
      <Sidebar
        variant="participant"
        items={navItems}
        footerNote="A Christmas Mystery Powered by AI · Frontend prototype with local persistence."
      />
      <div className="relative z-10 flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        <Topbar portal="participant" title={meta.title} subtitle={meta.subtitle} />
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
      <ResponsiveNavigation variant="participant" items={navItems} />
    </div>
  );
};
