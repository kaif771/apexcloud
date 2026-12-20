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
    <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-3 border-b-2 border-[#355F63] bg-[#EFFBFC]/95 px-4 py-2 backdrop-blur-md sm:px-6">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h1 className="truncate font-display text-lg font-extrabold text-[#0F2937] sm:text-xl">
            {title}
          </h1>
          <span
            className={`hidden shrink-0 whitespace-nowrap rounded-full border-2 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider xl:inline-block ${
              isAdmin
                ? 'border-[#D98287] bg-[#FDECEE] text-[#9E2D33]'
                : 'border-[#73B8A3] bg-[#E4F6F0] text-[#1E5C4B]'
            }`}
          >
            {isAdmin ? 'Organizer' : 'Participant'}
          </span>
        </div>
        {subtitle && (
          <p className="hidden truncate text-xs font-medium text-[#36525E] sm:block">{subtitle}</p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Link
          to="/"
          title="Return to Landing Page"
          className="hidden h-9 shrink-0 whitespace-nowrap items-center gap-1.5 rounded-md border-2 border-[#355F63] bg-white px-3 text-xs font-bold text-[#0F2937] shadow-[2px_2px_0_#8BC5CA] transition hover:-translate-y-0.5 hover:bg-[#CBECE9] sm:inline-flex"
        >
          <Home className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Home</span>
        </Link>

        <button
          type="button"
          onClick={handleToggleRole}
          title="Switch between Participant Portal and Admin Dashboard"
          className={`inline-flex h-9 shrink-0 whitespace-nowrap items-center gap-1.5 rounded-md border-2 px-3 text-xs font-bold shadow-[2px_2px_0_#1E4652] transition hover:-translate-y-0.5 ${
            isAdmin
              ? 'border-[#1E4652] bg-[#CBECE9] text-[#0F2937] hover:bg-[#B2E8E5]'
              : 'border-[#7E1D21] bg-[#C8353B] text-white hover:bg-[#9E2429]'
          }`}
        >
          {isAdmin ? (
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#1E4652]" />
          ) : (
            <Shield className="h-3.5 w-3.5 shrink-0" />
          )}
          <span className="hidden md:inline">
            {isAdmin ? 'Participant View' : 'Admin Dashboard'}
          </span>
          <span className="md:hidden">{isAdmin ? 'Player' : 'Admin'}</span>
          <ArrowLeftRight className="h-3 w-3 shrink-0 opacity-80" />
        </button>

        <button
          type="button"
          onClick={markNotificationsRead}
          aria-label="Notifications"
          className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-md border-2 border-[#355F63] bg-white text-[#1E4652] shadow-[2px_2px_0_#8BC5CA] transition hover:-translate-y-0.5 hover:bg-[#CBECE9]"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full border border-[#7E1D21] bg-[#C8353B] text-[10px] font-bold text-white">
              {unreadCount}
            </span>
          )}
        </button>

        <div className="hidden shrink-0 items-center gap-2 rounded-md border-2 border-[#7FB7BC] bg-white px-2.5 py-1 shadow-[2px_2px_0_#B6DDE0] md:flex">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-[#1E4652] bg-[#CBECE9] text-xs font-extrabold text-[#0F2937]">
            {user?.avatarInitials ?? 'SS'}
          </div>
          <div className="whitespace-nowrap text-left leading-tight">
            <p className="text-xs font-bold text-[#0F2937]">{user?.name ?? 'Demo User'}</p>
            <p className="text-[10px] font-semibold text-[#36525E]">
              {isAdmin ? 'Organizer' : 'Participant'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          aria-label="Sign out"
          title="Sign out of demo session"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border-2 border-[#355F63] bg-white text-[#1E4652] shadow-[2px_2px_0_#8BC5CA] transition hover:-translate-y-0.5 hover:border-[#7E1D21] hover:bg-[#FDEBED] hover:text-[#982228]"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
};
