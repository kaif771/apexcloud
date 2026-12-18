import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftRight, Bell, LogOut, Shield, Sparkles } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useExchangeState } from '@/hooks/useExchangeState';
import { UserRole } from '@/types';

interface TopbarProps {
  portal: UserRole;
  title: string;
  subtitle?: string;
}

export const Topbar: React.FC<TopbarProps> = ({ portal, title, subtitle }) => {
  const { user, switchRole, logout } = useAuth();
  const { notifications, markNotificationsRead } = useExchangeState();
  const navigate = useNavigate();

  const unreadCount = notifications.filter((n) => n.unread).length;
  const isAdmin = portal === 'admin';

  const handleToggleRole = () => {
    const targetRole: UserRole = isAdmin ? 'participant' : 'admin';
    switchRole(targetRole);
    navigate(targetRole === 'admin' ? '/admin' : '/app');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header
      className={`sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b px-4 backdrop-blur-xl sm:px-6 ${
        isAdmin
          ? 'border-slate-400/15 bg-[#050914]/85'
          : 'border-champagne-400/15 bg-[#060B19]/85'
      }`}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h1 className="truncate font-display text-lg font-semibold text-frost-white sm:text-xl">
            {title}
          </h1>
          <span className="hidden rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-frost-muted sm:inline-block">
            Demo Mode
          </span>
        </div>
        {subtitle && <p className="hidden truncate text-xs text-frost-muted sm:block">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={handleToggleRole}
          title="Mock Role Switcher — switch between Participant Portal and North Pole Command Center"
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
            isAdmin
              ? 'border-champagne-400/35 bg-champagne-400/10 text-champagne-200 hover:bg-champagne-400/20'
              : 'border-rose-400/35 bg-festive-red/15 text-rose-200 hover:bg-festive-red/25'
          }`}
        >
          {isAdmin ? <Sparkles className="h-3.5 w-3.5" /> : <Shield className="h-3.5 w-3.5" />}
          <span className="hidden md:inline">
            Switch to {isAdmin ? 'Participant Portal' : 'Admin Command'}
          </span>
          <span className="md:hidden">{isAdmin ? 'Participant' : 'Admin'}</span>
          <ArrowLeftRight className="h-3 w-3 opacity-75" />
        </button>

        <button
          type="button"
          onClick={markNotificationsRead}
          aria-label="Notifications"
          className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-frost-muted transition hover:border-champagne-400/35 hover:text-frost-white"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-festive-red text-[10px] font-bold text-white">
              {unreadCount}
            </span>
          )}
        </button>

        <div className="hidden items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1 sm:flex">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-champagne-400/20 text-xs font-semibold text-champagne-200">
            {user?.avatarInitials ?? 'SS'}
          </div>
          <div className="text-left leading-tight">
            <p className="text-xs font-medium text-frost-white">{user?.name ?? 'Demo User'}</p>
            <p className="text-[10px] text-frost-muted">
              {isAdmin ? 'Organizer (Mock)' : 'Participant (Mock)'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          aria-label="Sign out"
          title="Sign out of demo session"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-frost-muted transition hover:border-rose-400/40 hover:text-rose-200"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
};
