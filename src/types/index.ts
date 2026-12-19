export type UserRole = 'participant' | 'admin';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarInitials: string;
  location: string;
  inviteCode?: string;
  /** Future Amazon Cognito integration placeholder */
  authProvider: 'mock-demo' | 'cognito';
}

export type EventStatus = 'active' | 'matching_open' | 'upcoming' | 'completed';

export interface ExchangeEvent {
  id: string;
  name: string;
  code: string;
  tagline: string;
  status: EventStatus;
  participantCount: number;
  wishlistCompletionRate: number;
  missionCompletionRate: number;
  giftBudget: {
    min: number;
    max: number;
    currency: string;
  };
  exchangeDeadline: string;
  registrationDeadline: string;
  matchingDate: string;
  organizerName: string;
  regionLabel: string;
  healthScore: number;
}

export type ParticipantRegistrationStatus = 'verified' | 'wishlist_pending' | 'invited';

export interface Participant {
  id: string;
  name: string;
  codename: string;
  email: string;
  city: string;
  country: string;
  coordinates: [number, number];
  registrationStatus: ParticipantRegistrationStatus;
  wishlistCompletion: number;
  wishlistCount: number;
  missionProgress: number;
  giftPrepProgress: number;
  interests: string[];
  personalityStyle: string;
  eventId: string;
  joinedAt: string;
  isMockLocation: true;
}

export type WishlistCategory =
  | 'Cozy & Warm'
  | 'Books & Culture'
  | 'Tech & Desk'
  | 'Artisan Food'
  | 'Wellness'
  | 'Experiences';

export interface WishlistItem {
  id: string;
  title: string;
  description: string;
  productUrl?: string;
  estimatedPrice: number;
  currency: string;
  category: WishlistCategory;
  imageUrl: string;
  priority: 'high' | 'medium' | 'nice-to-have';
  notes?: string;
}

export interface MissionStep {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  description: string;
  status: 'unlocked' | 'completed' | 'locked' | 'skipped';
  optional?: boolean;
  clueText?: string;
  rewardBadge: string;
  unlockCondition: string;
}

export interface DetectiveQuestion {
  id: string;
  question: string;
  answer: string;
  askedAt: string;
}

export interface MockRecipientProfile {
  codename: string;
  displayAlias: string;
  regionHint: string;
  mysteryTheme: string;
  personalityNote: string;
  favoriteColors: string[];
  interests: string[];
  giftPreferences: string[];
  avoidNotes: string;
  wishlistPreview: Array<{
    id: string;
    title: string;
    category: WishlistCategory;
    estimatedPrice: number;
    priority: WishlistItem['priority'];
    note: string;
  }>;
}

export interface MysteryEnvelopeState {
  eventId: string;
  assignmentSealed: boolean;
  envelopeOpened: boolean;
  /** Mock recipient dossier — does not expose real participant graph assignments */
  recipientCodename: string;
  mysteryTheme: string;
  cluesUnlockedCount: number;
  totalClues: number;
  discoveredClueIds: string[];
  detectiveQuestions: DetectiveQuestion[];
  puzzleSolved: boolean;
  recipientClues: Array<{
    id: string;
    label: string;
    value: string;
    unlocked: boolean;
  }>;
}

export interface GiftGenieMessage {
  id: string;
  sender: 'user' | 'genie';
  text: string;
  timestamp: string;
  suggestions?: GiftSuggestion[];
  isMockAiNotice?: boolean;
}

export interface GiftSuggestion {
  id: string;
  title: string;
  reason: string;
  estimatedPrice: number;
  category: WishlistCategory;
  matchScore: number;
}

export interface AnonymousMessage {
  id: string;
  channel: 'to-my-santa' | 'to-my-recipient';
  senderAlias: string;
  isOwnMessage: boolean;
  content: string;
  timestamp: string;
}

export interface AppNotification {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  category: 'mystery' | 'wishlist' | 'deadline' | 'system';
  unread: boolean;
}

export interface DeadlineItem {
  id: string;
  title: string;
  date: string;
  daysLeftLabel: string;
  status: 'urgent' | 'upcoming' | 'completed';
}

export interface RestrictedPair {
  id: string;
  personA: string;
  personB: string;
  reason: string;
}

export interface MatchingRuleConfig {
  eventId: string;
  minBudget: number;
  maxBudget: number;
  currency: string;
  preventSameHousehold: boolean;
  preventPreviousYearRepeat: boolean;
  requireMinimumWishlistItems: number;
  restrictedPairs: RestrictedPair[];
  drawStatus: 'ready' | 'pending_validation' | 'sealed';
  lastValidatedAt: string;
  validationNotes: string[];
}

export interface AdminActivityItem {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
  severity: 'info' | 'success' | 'warning';
}

export interface AdminSettingsState {
  organizerName: string;
  organizerTitle: string;
  organizerEmail: string;
  defaultCurrency: string;
  defaultBudgetCap: number;
  enableMysteryClues: boolean;
  enableAnonymousChat: boolean;
  notifyOnWishlistMilestone: boolean;
  notifyOnDeadlineAlert: boolean;
  notifyDailyDigest: boolean;
  themeAccent: 'champagne' | 'crimson' | 'aurora';
  snowDensity: 'subtle' | 'normal' | 'off';
}

export interface ParticipantProfile {
  name: string;
  email: string;
  codename: string;
  avatarPreset: string;
  city: string;
  country: string;
  bio: string;
  interests: string[];
  favoriteColors: string[];
  giftStyle: string;
  avoidList: string;
  preferredCategories: WishlistCategory[];
  quizAnswers: {
    winterDrink: string;
    eveningVibe: string;
    surprisePreference: string;
  };
}
