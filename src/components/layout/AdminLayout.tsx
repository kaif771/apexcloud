import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Bot,
  CalendarDays,
  Command,
  Globe2,
  Settings,
  Shuffle,
  Users,
} from 'lucide-react';
import { SnowParticles } from '@/components/common/SnowParticles';
import { ResponsiveNavigation } from '@/components/layout/ResponsiveNavigation';
import { NavItem, Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { useExchangeState } from '@/hooks/useExchangeState';

const ADMIN_NAV: NavItem[] = [
  { label: 'Command Center', to: '/admin', icon: Command },
  { label: 'World Map', to: '/admin/map', icon: Globe2 },
  { label: 'Events', to: '/admin/events', icon: CalendarDays },
  { label: 'Participants', to: '/admin/participants', icon: Users },
  { label: 'Matching', to: '/admin/matching', icon: Shuffle },
  { label: 'AI Copilot', to: '/admin/ai-copilot', icon: Bot },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
];

const ADMIN_TITLES: Record<string, { title: string; subtitle: string }> = {
  '/admin': {
    title: 'North Pole Command Center',
    subtitle: 'Operational overview across all winter exchanges, health metrics & deadlines',
  },
  '/admin/map': {
    title: 'Interactive World Map',
    subtitle: 'City-clustered mock participant observatory & readiness inspector',
  },
  '/admin/events': {
    title: 'Events Management',
    subtitle: 'Create, edit, and share invite links for Christmas gift exchanges',
  },
  '/admin/participants': {
    title: 'Participant Roster',
    subtitle: 'Search, filter, inspect details, and manage exchange participants',
  },
  '/admin/matching': {
    title: 'Matching Control',
    subtitle: 'Configure rules, restricted pairs, and run mock pre-draw validation',
  },
  '/admin/ai-copilot': {
    title: 'North Pole AI Copilot',
    subtitle: 'Prototype organizer assistant for event insights and readiness checks',
  },
  '/admin/settings': {
    title: 'Command Center Settings',
    subtitle: 'Organizer profile, defaults, notifications, theme & account settings',
  },
};

export const AdminLayout: React.FC = () => {
  const { pathname } = useLocation();
  const { adminSettings } = useExchangeState();
  const meta = ADMIN_TITLES[pathname] ?? {
    title: 'North Pole Command Center',
    subtitle: 'Organizer Operations Suite',
  };

  return (
    <div
      className="relative flex min-h-screen bg-[#071426] bg-command-grid text-frost-white"
      style={{ backgroundSize: '36px 36px' }}
    >
      <SnowParticles density={adminSettings.snowDensity === 'normal' ? 'subtle' : 'off'} />
      <Sidebar
        variant="admin"
        items={ADMIN_NAV}
        footerNote="NORTH POLE OPS · Prototype UI with mock telemetry & zero secret leaks."
      />
      <div className="relative z-10 flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        <Topbar portal="admin" title={meta.title} subtitle={meta.subtitle} />
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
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
      <ResponsiveNavigation variant="admin" items={ADMIN_NAV} />
    </div>
  );
};
