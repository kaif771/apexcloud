import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { UserRole } from '@/types';

interface RouteGuardProps {
  requiredRole?: UserRole;
}

/**
 * Reusable route guard boundary structured for future Amazon Cognito JWT/group validation.
 * In Phase 1, relies on mock local demo session state.
 */
export const RouteGuard: React.FC<RouteGuardProps> = ({ requiredRole }) => {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (requiredRole && user.role !== requiredRole) {
    const fallbackPath = user.role === 'admin' ? '/admin' : '/app';
    return <Navigate to={fallbackPath} replace />;
  }

  return <Outlet />;
};
