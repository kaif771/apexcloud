import { AuthUser, UserRole } from '@/types';
import { getInitials } from '@/utils/formatters';
import { clearLocalState, loadLocalState, saveLocalState } from '@/utils/storage';

const AUTH_STORAGE_KEY = 'auth_user';

export interface LoginCredentials {
  email: string;
  password: string;
  role?: UserRole;
}

export interface RegisterPayload {
  name: string;
  email: string;
  location: string;
  inviteCode?: string;
}

/**
 * Modular auth boundary designed to swap cleanly to Amazon Cognito in Phase 2+.
 * NOTE: Phase 1 uses simulated local demo state and is NOT real authentication.
 */
export interface IAuthService {
  getCurrentUser(): AuthUser | null;
  login(credentials: LoginCredentials): Promise<AuthUser>;
  register(payload: RegisterPayload): Promise<AuthUser>;
  joinByInvite(inviteCode: string, name: string, email: string): Promise<AuthUser>;
  switchRole(role: UserRole): AuthUser | null;
  logout(): void;
}

const DEMO_PARTICIPANT_USER: AuthUser = {
  id: 'demo-participant-01',
  name: 'Elena Rostova',
  email: 'elena.demo@secretsantasorted.example',
  role: 'participant',
  avatarInitials: 'ER',
  location: 'Reykjavik, Iceland (Demo)',
  inviteCode: 'AURORA-26',
  authProvider: 'mock-demo',
};

const DEMO_ADMIN_USER: AuthUser = {
  id: 'demo-admin-01',
  name: 'Clara Vance',
  email: 'clara.admin@secretsantasorted.example',
  role: 'admin',
  avatarInitials: 'CV',
  location: 'North Pole Command (Demo)',
  authProvider: 'mock-demo',
};

class MockAuthService implements IAuthService {
  getCurrentUser(): AuthUser | null {
    return loadLocalState<AuthUser | null>(AUTH_STORAGE_KEY, null);
  }

  async login(credentials: LoginCredentials): Promise<AuthUser> {
    const role: UserRole = credentials.role ?? 'participant';
    const base = role === 'admin' ? DEMO_ADMIN_USER : DEMO_PARTICIPANT_USER;
    const trimmedEmail = credentials.email.trim();
    const derivedName = trimmedEmail
      ? trimmedEmail.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
      : base.name;

    const user: AuthUser = {
      ...base,
      email: trimmedEmail || base.email,
      name: trimmedEmail && !trimmedEmail.includes('demo') ? derivedName : base.name,
      avatarInitials: getInitials(
        trimmedEmail && !trimmedEmail.includes('demo') ? derivedName : base.name,
      ),
      role,
      authProvider: 'mock-demo',
    };

    saveLocalState(AUTH_STORAGE_KEY, user);
    return user;
  }

  async register(payload: RegisterPayload): Promise<AuthUser> {
    const user: AuthUser = {
      id: `demo-user-${Date.now()}`,
      name: payload.name.trim() || 'Winter Guest',
      email: payload.email.trim() || 'guest.demo@secretsantasorted.example',
      role: 'participant',
      avatarInitials: getInitials(payload.name || 'Winter Guest'),
      location: payload.location.trim() || 'Winterfell (Demo)',
      inviteCode: payload.inviteCode?.trim() || 'AURORA-26',
      authProvider: 'mock-demo',
    };
    saveLocalState(AUTH_STORAGE_KEY, user);
    return user;
  }

  async joinByInvite(inviteCode: string, name: string, email: string): Promise<AuthUser> {
    return this.register({
      name,
      email,
      location: 'Invited Participant (Demo)',
      inviteCode: inviteCode.toUpperCase(),
    });
  }

  switchRole(role: UserRole): AuthUser | null {
    const current = this.getCurrentUser();
    if (!current) {
      const next = role === 'admin' ? DEMO_ADMIN_USER : DEMO_PARTICIPANT_USER;
      saveLocalState(AUTH_STORAGE_KEY, next);
      return next;
    }

    const switched: AuthUser =
      role === 'admin'
        ? {
            ...DEMO_ADMIN_USER,
            name: current.role === 'admin' ? current.name : DEMO_ADMIN_USER.name,
            avatarInitials:
              current.role === 'admin' ? current.avatarInitials : DEMO_ADMIN_USER.avatarInitials,
          }
        : {
            ...DEMO_PARTICIPANT_USER,
          };

    saveLocalState(AUTH_STORAGE_KEY, switched);
    return switched;
  }

  logout(): void {
    clearLocalState(AUTH_STORAGE_KEY);
  }
}

export const authService: IAuthService = new MockAuthService();
