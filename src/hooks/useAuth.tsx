import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { authService, LoginCredentials, RegisterPayload } from '@/services/authService';
import { AuthUser, UserRole } from '@/types';

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (credentials: LoginCredentials) => Promise<AuthUser>;
  register: (payload: RegisterPayload) => Promise<AuthUser>;
  joinByInvite: (inviteCode: string, name: string, email: string) => Promise<AuthUser>;
  switchRole: (role: UserRole) => AuthUser | null;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => authService.getCurrentUser());

  const login = useCallback(async (credentials: LoginCredentials) => {
    const nextUser = await authService.login(credentials);
    setUser(nextUser);
    return nextUser;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const nextUser = await authService.register(payload);
    setUser(nextUser);
    return nextUser;
  }, []);

  const joinByInvite = useCallback(async (inviteCode: string, name: string, email: string) => {
    const nextUser = await authService.joinByInvite(inviteCode, name, email);
    setUser(nextUser);
    return nextUser;
  }, []);

  const switchRole = useCallback((role: UserRole) => {
    const updated = authService.switchRole(role);
    setUser(updated);
    return updated;
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login,
      register,
      joinByInvite,
      switchRole,
      logout,
    }),
    [user, login, register, joinByInvite, switchRole, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
