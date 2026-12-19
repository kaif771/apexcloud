import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CalendarDays,
  Command,
  Globe2,
  ServerCog,
  Settings,
  Users,
} from 'lucide-react';
import { SnowfallBackground } from '@/components/common/SnowfallBackground';
import { ResponsiveNavigation } from '@/components/layout/ResponsiveNavigation';
import { NavItem, Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { useExchangeState } from '@/hooks/useExchangeState';

const ADMIN_NAV: NavItem[] = [
  { label: 'Overview', to: '/admin', icon: Command },
  { label: 'India Network', to: '/admin/map', icon: Globe2 },
  { label: 'Events', to: '/admin/events', icon: CalendarDays },
  { label: 'Participants', to: '/admin/participants', icon: Users },
  { label: 'Draw & Rules', to: '/admin/live-draw', icon: ServerCog },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
];

const ADMIN_TITLES: Record<string, { title: string; subtitle: string }> = {
  '/admin': {
    title: 'Admin Dashboard',
    subtitle: 'Event overview, participant counts, wishlist progress & matching status',
  },
  '/admin/map': {
    title: '3D India Christmas Network',
    subtitle: 'Geographical India state map & aggregated exchange activity',
  },
  '/admin/events': {
    title: 'Events',
    subtitle: 'Create, edit, and share invite links for Christmas gift exchanges',
  },
  '/admin/participants': {
    title: 'Participants',
    subtitle: 'Search, filter, and inspect exchange participants',
  },
  '/admin/matching': {
    title: 'Matching Rules',
    subtitle: 'Configure exclusion safeguards and run pre-draw checks',
  },
  '/admin/live-draw': {
    title: 'Draw & Rules',
    subtitle: 'Manage budgets, off-limits pairs, valid draws & zero-spoil dropout repair',
  },
  '/admin/ai-copilot': {
    title: 'AI Copilot',
    subtitle: 'Prototype organizer assistant for event insights',
  },
  '/admin/settings': {
    title: 'Settings',
    subtitle: 'Organizer profile, defaults, notifications & preferences',
  },
};

export const AdminLayout: React.FC = () => {
  const { pathname } = useLocation();
  const { adminSettings } = useExchangeState();
  const meta = ADMIN_TITLES[pathname] ?? {
    title: 'Admin Dashboard',
    subtitle: 'Winter Exchange Operations',
  };

  return (
    <div className="relative flex min-h-screen bg-[#080F1C] text-[#F3F5F7]">
      <SnowfallBackground density={adminSettings.snowDensity === 'off' ? 'off' : 'subtle'} />
      <Sidebar
        variant="admin"
        items={ADMIN_NAV}
        collapsible
        footerNote="Winter Organizer Hub · Live AWS & Demo Draw at /admin/live-draw."
      />
      <div className="relative z-10 flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        <Topbar portal="admin" title={meta.title} subtitle={meta.subtitle} />
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
      <ResponsiveNavigation variant="admin" items={ADMIN_NAV} />
    </div>
  );
};
