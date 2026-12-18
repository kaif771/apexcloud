import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { ParticipantLayout } from '@/components/layout/ParticipantLayout';
import { useAuth } from '@/hooks/useAuth';
import { AdminAiCopilotPage } from '@/pages/admin/AdminAiCopilotPage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminEventsPage } from '@/pages/admin/AdminEventsPage';
import { AdminMatchingPage } from '@/pages/admin/AdminMatchingPage';
import { AdminParticipantsPage } from '@/pages/admin/AdminParticipantsPage';
import { AdminSettingsPage } from '@/pages/admin/AdminSettingsPage';
import { WorldMapPage } from '@/pages/admin/WorldMapPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { GiftGeniePage } from '@/pages/participant/GiftGeniePage';
import { MessagesPage } from '@/pages/participant/MessagesPage';
import { MysteryPage } from '@/pages/participant/MysteryPage';
import { ParticipantDashboardPage } from '@/pages/participant/ParticipantDashboardPage';
import { ProfilePage } from '@/pages/participant/ProfilePage';
import { WishlistPage } from '@/pages/participant/WishlistPage';
import { JoinInvitePage } from '@/pages/public/JoinInvitePage';
import { RouteGuard } from '@/routes/RouteGuard';

const RootRedirect: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={user.role === 'admin' ? '/admin' : '/app'} replace />;
};

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RootRedirect />} />

        {/* Public Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/join/:inviteCode" element={<JoinInvitePage />} />

        {/* Participant Portal */}
        <Route element={<RouteGuard requiredRole="participant" />}>
          <Route path="/app" element={<ParticipantLayout />}>
            <Route index element={<ParticipantDashboardPage />} />
            <Route path="mystery" element={<MysteryPage />} />
            <Route path="wishlist" element={<WishlistPage />} />
            <Route path="gift-genie" element={<GiftGeniePage />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
        </Route>

        {/* Admin Portal — North Pole Command Center */}
        <Route element={<RouteGuard requiredRole="admin" />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="map" element={<WorldMapPage />} />
            <Route path="events" element={<AdminEventsPage />} />
            <Route path="participants" element={<AdminParticipantsPage />} />
            <Route path="matching" element={<AdminMatchingPage />} />
            <Route path="ai-copilot" element={<AdminAiCopilotPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<RootRedirect />} />
      </Routes>
    </BrowserRouter>
  );
};
