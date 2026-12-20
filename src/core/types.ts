export type GiftStatus = 'pending' | 'purchased' | 'shipped';
export type ParticipantStatus = 'active' | 'dropped';
export type WishlistPriority = 'must-have' | 'nice-to-have';

export interface WishlistItem {
  id: string;
  title: string;
  estimatedPrice: number;
  url?: string;
  note?: string;
  priority: WishlistPriority;
}

export interface Participant {
  id: string;
  name: string;
  city: string;
  token: string;
  status: ParticipantStatus;
  revealedAt?: string;
  giftStatus: GiftStatus;
  shippingNote?: string;
  wishlist: WishlistItem[];
}

export interface ExclusionRule {
  id: string;
  fromId: string;
  toId: string;
  bidirectional: boolean;
  reason?: string;
}

export interface DrawAssignment {
  giverId: string;
  recipientId: string;
  updatedAt?: string;
  repairedFromDropout?: boolean;
}

export type RepairStrategy = 'direct-bridge' | 'minimal-swap' | 'unrevealed-redraw';

export interface RepairLogEntry {
  id: string;
  timestamp: string;
  droppedParticipantId: string;
  droppedParticipantName: string;
  strategy: RepairStrategy;
  affectedCount: number;
  preservedCount: number;
  summary: string;
}

export interface ExchangeGroup {
  code: string;
  organizerKey: string;
  name: string;
  budgetMin: number;
  budgetMax: number;
  currency: string;
  exchangeDate: string;
  status: 'setup' | 'drawn';
  drawnAt?: string;
  participants: Participant[];
  exclusions: ExclusionRule[];
  assignments: DrawAssignment[];
  repairLogs: RepairLogEntry[];
}

export interface IssuedParticipantToken {
  participantId: string;
  name: string;
  city: string;
  token: string;
  revealPath: string;
}

export interface PublicExchangeGroup {
  code: string;
  name: string;
  budgetMin: number;
  budgetMax: number;
  currency: string;
  exchangeDate: string;
  status: 'setup' | 'drawn';
  participantCount: number;
  joinOpen: boolean;
}

export interface JoinGroupResponse {
  group: PublicExchangeGroup;
  participant: {
    id: string;
    name: string;
    city: string;
    status: ParticipantStatus;
  };
  token: string;
  revealPath: string;
}

/**
 * Sanitized view returned to the organizer: strictly omits assignments and
 * secret participant reveal tokens so the organizer never sees who drew whom.
 */
export interface SanitizedExchangeGroup {
  code: string;
  name: string;
  budgetMin: number;
  budgetMax: number;
  currency: string;
  exchangeDate: string;
  status: 'setup' | 'drawn';
  drawnAt?: string;
  createdAt?: string;
  updatedAt?: string;
  version?: number;
  allowSelfJoin?: boolean;
  participants: Array<{
    id: string;
    name: string;
    city: string;
    status: ParticipantStatus;
    revealedAt?: string;
    giftStatus: GiftStatus;
    wishlistCount: number;
    hasUpdatedMatch?: boolean;
  }>;
  exclusions: ExclusionRule[];
  repairLogs: RepairLogEntry[];
  assignmentCount: number;
}

export interface ParticipantRevealView {
  group: {
    code: string;
    name: string;
    budgetMin: number;
    budgetMax: number;
    currency: string;
    exchangeDate: string;
    status: 'setup' | 'drawn';
  };
  me: {
    id: string;
    name: string;
    city: string;
    token?: string;
    status: ParticipantStatus;
    revealedAt?: string;
    giftStatus: GiftStatus;
    shippingNote?: string;
    wishlist: WishlistItem[];
    matchUpdatedByDropout: boolean;
    matchUpdatedAt?: string;
  };
  recipient: {
    name: string;
    city: string;
    shippingNote?: string;
    wishlist: WishlistItem[];
  } | null;
}

export interface FeasibilityDiagnostic {
  feasible: boolean;
  activeCount: number;
  issues: string[];
}
