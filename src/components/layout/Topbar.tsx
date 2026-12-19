import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, Bell, Home, LogOut, Shield, Sparkles } from 'lucide-react';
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
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#A9C9DB]/15 bg-[#080F1C]/90 px-4 backdrop-blur-lg sm:px-6">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h1 className="truncate font-display text-lg font-semibold text-[#F3F5F7] sm:text-xl">
            {title}
          </h1>
          <span className="hidden rounded-full border border-[#A9C9DB]/20 bg-[#172638] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#A9C9DB] sm:inline-block">
            {isAdmin ? 'Organizer' : 'Participant'}
          </span>
        </div>
        {subtitle && <p className="hidden truncate text-xs text-[#AAB5C3] sm:block">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5">
        <Link
          to="/"
          title="Return to Landing Page"
          className="hidden h-9 items-center gap-1.5 rounded-xl border border-[#A9C9DB]/20 bg-[#101D30] px-3 text-xs font-medium text-[#AAB5C3] transition hover:border-[#A9C9DB]/40 hover:text-[#F3F5F7] sm:inline-flex"
        >
          <Home className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Home</span>
        </Link>

        <button
          type="button"
          onClick={handleToggleRole}
          title="Switch between Participant Portal and Admin Dashboard"
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
            isAdmin
              ? 'border-[#A9C9DB]/30 bg-[#172638] text-[#F4E9D7] hover:border-[#A9C9DB]/55'
              : 'border-[#BD454B]/40 bg-[#BD454B]/20 text-[#F4E9D7] hover:bg-[#BD454B]/30'
          }`}
        >
          {isAdmin ? <Sparkles className="h-3.5 w-3.5 text-[#A9C9DB]" /> : <Shield className="h-3.5 w-3.5 text-[#E58A8F]" />}
          <span className="hidden md:inline">
            {isAdmin ? 'Participant View' : 'Admin Dashboard'}
          </span>
          <span className="md:hidden">{isAdmin ? 'Player' : 'Admin'}</span>
          <ArrowLeftRight className="h-3 w-3 opacity-75" />
        </button>

        <button
          type="button"
          onClick={markNotificationsRead}
          aria-label="Notifications"
          className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#A9C9DB]/20 bg-[#101D30] text-[#AAB5C3] transition hover:border-[#A9C9DB]/45 hover:text-[#F3F5F7]"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#BD454B] text-[10px] font-bold text-[#F3F5F7]">
              {unreadCount}
            </span>
          )}
        </button>

        <div className="hidden items-center gap-2 rounded-xl border border-[#A9C9DB]/15 bg-[#101D30] px-2.5 py-1 sm:flex">
          <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[#F4E9D7]/25 bg-[#172638] text-xs font-semibold text-[#F4E9D7]">
            {user?.avatarInitials ?? 'SS'}
          </div>
          <div className="text-left leading-tight">
            <p className="text-xs font-medium text-[#F3F5F7]">{user?.name ?? 'Demo User'}</p>
            <p className="text-[10px] text-[#AAB5C3]">
              {isAdmin ? 'Organizer' : 'Participant'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          aria-label="Sign out"
          title="Sign out of demo session"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#A9C9DB]/20 bg-[#101D30] text-[#AAB5C3] transition hover:border-[#BD454B]/45 hover:text-[#E58A8F]"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
};
