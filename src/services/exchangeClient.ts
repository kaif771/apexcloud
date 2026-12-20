import { DEMO_GROUP_CODE, DEMO_ORGANIZER_KEY, createDemoSeedGroup } from '@/core/demoSeed';
import {
  analyzeFeasibility,
  generateValidDraw,
  repairDrawAfterDropout,
  sanitizeGroupForOrganizer,
} from '@/core/solver';
import type {
  ExchangeGroup,
  ExclusionRule,
  FeasibilityDiagnostic,
  GiftStatus,
  IssuedParticipantToken,
  JoinGroupResponse,
  ParticipantRevealView,
  PublicExchangeGroup,
  RepairLogEntry,
  SanitizedExchangeGroup,
  WishlistItem,
} from '@/core/types';

const rawApiUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim() ?? '';
export const API_BASE_URL = rawApiUrl.replace(/\/+$/, '');
export const IS_LIVE_AWS = API_BASE_URL.length > 0;

const STORAGE_KEY = 'secret_santa_sorted_groups_v1';
const ORGANIZER_KEYS_STORAGE = 'secret_santa_sorted_org_keys_v1';

function normalizeCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '');
}

function makeToken(name: string): string {
  const prefix =
    name
      .trim()
      .toUpperCase()
      .replace(/[^A-Z]/g, '')
      .slice(0, 4) || 'ELF';
  const bytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const suffix = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return `${prefix}-${suffix}`;
}

function makeIssuedEntry(
  code: string,
  participant: { id: string; name: string; city: string; token: string },
): IssuedParticipantToken {
  return {
    participantId: participant.id,
    name: participant.name,
    city: participant.city,
    token: participant.token,
    revealPath: `/reveal?code=${encodeURIComponent(code)}&token=${encodeURIComponent(participant.token)}`,
  };
}

function loadLocalStore(): Record<string, ExchangeGroup> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, ExchangeGroup>;
      if (parsed && Object.keys(parsed).length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fall through to seed
  }
  const seed = createDemoSeedGroup();
  const initial = { [seed.code]: seed };
  saveLocalStore(initial);
  saveOrganizerKey(seed.code, seed.organizerKey);
  return initial;
}

function saveLocalStore(store: Record<string, ExchangeGroup>): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export function getSavedOrganizerKey(code: string): string {
  const normalized = normalizeCode(code);
  try {
    const raw = localStorage.getItem(ORGANIZER_KEYS_STORAGE);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    if (map[normalized]) return map[normalized];
  } catch {
    // ignore
  }
  return normalized === DEMO_GROUP_CODE ? DEMO_ORGANIZER_KEY : '';
}

export function saveOrganizerKey(code: string, key: string): void {
  const normalized = normalizeCode(code);
  try {
    const raw = localStorage.getItem(ORGANIZER_KEYS_STORAGE);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[normalized] = key;
    localStorage.setItem(ORGANIZER_KEYS_STORAGE, JSON.stringify(map));
  } catch {
    // ignore
  }
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function buildLocalRevealView(
  group: ExchangeGroup,
  participantId: string,
): ParticipantRevealView {
  const me = group.participants.find((p) => p.id === participantId)!;
  const assignment =
    me.status !== 'dropped' && group.status === 'drawn'
      ? group.assignments.find((a) => a.giverId === me.id)
      : undefined;
  const recipient = assignment
    ? group.participants.find((p) => p.id === assignment.recipientId && p.status !== 'dropped')
    : null;

  return {
    group: {
      code: group.code,
      name: group.name,
      budgetMin: group.budgetMin,
      budgetMax: group.budgetMax,
      currency: group.currency,
      exchangeDate: group.exchangeDate,
      status: group.status,
    },
    me: {
      id: me.id,
      name: me.name,
      city: me.city,
      status: me.status,
      revealedAt: me.revealedAt,
      giftStatus: me.giftStatus,
      shippingNote: me.shippingNote,
      wishlist: me.wishlist,
      matchUpdatedByDropout: Boolean(assignment?.repairedFromDropout),
      matchUpdatedAt: assignment?.updatedAt,
    },
    recipient: recipient
      ? {
          name: recipient.name,
          city: recipient.city,
          shippingNote: recipient.shippingNote,
          wishlist: recipient.wishlist,
        }
      : null,
  };
}

export interface CreateGroupPayload {
  code?: string;
  name: string;
  budgetMin: number;
  budgetMax: number;
  currency: string;
  exchangeDate: string;
  allowSelfJoin?: boolean;
  participants: Array<{ name: string; city: string; email?: string }>;
  exclusions?: ExclusionRule[];
}

export interface UpdateGroupPayload {
  name?: string;
  budgetMin?: number;
  budgetMax?: number;
  currency?: string;
  exchangeDate?: string;
  allowSelfJoin?: boolean;
  participants?: Array<{ id?: string; name: string; city: string }>;
  exclusions?: ExclusionRule[];
}

export interface JoinGroupPayload {
  name: string;
  city?: string;
  email?: string;
  shippingNote?: string;
}

export const exchangeClient = {
  isLiveAws: IS_LIVE_AWS,

  listLocalGroupCodes(): string[] {
    if (IS_LIVE_AWS) return [];
    return Object.keys(loadLocalStore());
  },

  resetDemoGroup(): SanitizedExchangeGroup {
    const store = loadLocalStore();
    const seed = createDemoSeedGroup();
    store[seed.code] = seed;
    saveLocalStore(store);
    saveOrganizerKey(seed.code, seed.organizerKey);
    return sanitizeGroupForOrganizer(seed);
  },

  async checkHealth(): Promise<{ ok: boolean; service: string; runtime?: string; table?: string }> {
    if (IS_LIVE_AWS) {
      return apiRequest('/health');
    }
    return { ok: true, service: 'secret-santa-sorted-demo', runtime: 'browser-local' };
  },

  async getPublicGroup(rawCode: string): Promise<PublicExchangeGroup> {
    const code = normalizeCode(rawCode);
    if (IS_LIVE_AWS) {
      const res = await apiRequest<{ group: PublicExchangeGroup }>(
        `/groups/${encodeURIComponent(code)}/public`,
      );
      return res.group;
    }

    const store = loadLocalStore();
    const group = store[code];
    if (!group) {
      throw new Error(`Group ${code} not found.`);
    }
    return {
      code: group.code,
      name: group.name,
      budgetMin: group.budgetMin,
      budgetMax: group.budgetMax,
      currency: group.currency,
      exchangeDate: group.exchangeDate,
      status: group.status,
      participantCount: group.participants.filter((p) => p.status === 'active').length,
      joinOpen: group.status === 'setup',
    };
  },

  async joinGroup(rawCode: string, payload: JoinGroupPayload): Promise<JoinGroupResponse> {
    const code = normalizeCode(rawCode);
    if (IS_LIVE_AWS) {
      return apiRequest<JoinGroupResponse>(`/groups/${encodeURIComponent(code)}/join`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }

    const store = loadLocalStore();
    const group = store[code];
    if (!group) throw new Error(`Group ${code} not found.`);
    if (group.status !== 'setup') {
      throw new Error('This exchange has already been matched and is closed to new participants.');
    }

    const token = makeToken(payload.name);
    const participant = {
      id: `p-${Date.now().toString(36)}`,
      name: payload.name.trim(),
      city: (payload.city || '').trim(),
      token,
      status: 'active' as const,
      giftStatus: 'pending' as const,
      shippingNote: payload.shippingNote?.trim() || '',
      wishlist: [],
    };
    group.participants.push(participant);
    saveLocalStore(store);

    return {
      group: {
        code: group.code,
        name: group.name,
        budgetMin: group.budgetMin,
        budgetMax: group.budgetMax,
        currency: group.currency,
        exchangeDate: group.exchangeDate,
        status: group.status,
        participantCount: group.participants.filter((p) => p.status === 'active').length,
        joinOpen: true,
      },
      participant: {
        id: participant.id,
        name: participant.name,
        city: participant.city,
        status: participant.status,
      },
      token,
      revealPath: `/reveal?code=${encodeURIComponent(code)}&token=${encodeURIComponent(token)}`,
    };
  },

  async createGroup(
    payload: CreateGroupPayload,
  ): Promise<{
    group: SanitizedExchangeGroup;
    organizerKey: string;
    issuedTokens: IssuedParticipantToken[];
  }> {
    if (IS_LIVE_AWS) {
      const res = await apiRequest<{
        group: SanitizedExchangeGroup;
        organizerKey: string;
        issuedTokens?: IssuedParticipantToken[];
      }>('/groups', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      saveOrganizerKey(res.group.code, res.organizerKey);
      return { ...res, issuedTokens: res.issuedTokens ?? [] };
    }

    const store = loadLocalStore();
    const code =
      normalizeCode(payload.code || '') ||
      `SANTA-${Math.floor(100 + Math.random() * 900)}`;
    if (store[code]) {
      throw new Error(`Group code ${code} already exists.`);
    }

    const organizerKey = `org-${Date.now().toString(36)}`;
    const participants = payload.participants.map((p, idx) => ({
      id: `p-${Date.now().toString(36)}-${idx}`,
      name: p.name.trim(),
      city: p.city.trim(),
      token: makeToken(p.name),
      status: 'active' as const,
      giftStatus: 'pending' as const,
      wishlist: [],
    }));
    const issuedTokens = participants.map((p) => makeIssuedEntry(code, p));

    const group: ExchangeGroup = {
      code,
      organizerKey,
      name: payload.name.trim() || 'Holiday Exchange',
      budgetMin: Number(payload.budgetMin) || 25,
      budgetMax: Number(payload.budgetMax) || 50,
      currency: payload.currency || 'USD',
      exchangeDate: payload.exchangeDate || '2026-12-24',
      status: 'setup',
      participants,
      exclusions: payload.exclusions ?? [],
      assignments: [],
      repairLogs: [],
    };

    store[code] = group;
    saveLocalStore(store);
    saveOrganizerKey(code, organizerKey);
    return { group: sanitizeGroupForOrganizer(group), organizerKey, issuedTokens };
  },

  async getOrganizerGroup(
    rawCode: string,
    organizerKeyOverride?: string,
  ): Promise<SanitizedExchangeGroup> {
    const code = normalizeCode(rawCode);
    const organizerKey = organizerKeyOverride || getSavedOrganizerKey(code);

    if (IS_LIVE_AWS) {
      const res = await apiRequest<{ group: SanitizedExchangeGroup }>(
        `/groups/${encodeURIComponent(code)}`,
        { headers: { 'x-organizer-key': organizerKey } },
      );
      return res.group;
    }

    const store = loadLocalStore();
    const group = store[code];
    if (!group) {
      throw new Error(`Group ${code} not found.`);
    }
    return sanitizeGroupForOrganizer(group);
  },

  async checkFeasibility(
    rawCode: string,
    organizerKeyOverride?: string,
  ): Promise<FeasibilityDiagnostic> {
    const code = normalizeCode(rawCode);
    const organizerKey = organizerKeyOverride || getSavedOrganizerKey(code);

    if (IS_LIVE_AWS) {
      return apiRequest<FeasibilityDiagnostic>(
        `/groups/${encodeURIComponent(code)}/feasibility`,
        { headers: { 'x-organizer-key': organizerKey } },
      );
    }

    const store = loadLocalStore();
    const group = store[code];
    if (!group) throw new Error(`Group ${code} not found.`);
    return analyzeFeasibility(group.participants, group.exclusions);
  },

  async updateGroup(
    rawCode: string,
    payload: UpdateGroupPayload,
    organizerKeyOverride?: string,
  ): Promise<{ group: SanitizedExchangeGroup; issuedTokens: IssuedParticipantToken[] }> {
    const code = normalizeCode(rawCode);
    const organizerKey = organizerKeyOverride || getSavedOrganizerKey(code);

    if (IS_LIVE_AWS) {
      const res = await apiRequest<{
        group: SanitizedExchangeGroup;
        issuedTokens?: IssuedParticipantToken[];
      }>(`/groups/${encodeURIComponent(code)}`, {
        method: 'PUT',
        headers: { 'x-organizer-key': organizerKey },
        body: JSON.stringify(payload),
      });
      return { group: res.group, issuedTokens: res.issuedTokens ?? [] };
    }

    const store = loadLocalStore();
    const group = store[code];
    if (!group) throw new Error(`Group ${code} not found.`);

    const isDrawn = group.status === 'drawn';
    if (
      isDrawn &&
      ((payload.budgetMin !== undefined && Number(payload.budgetMin) !== group.budgetMin) ||
        (payload.budgetMax !== undefined && Number(payload.budgetMax) !== group.budgetMax) ||
        (payload.currency !== undefined && payload.currency !== group.currency))
    ) {
      throw new Error('Budget and currency are locked after matching is completed.');
    }

    if (payload.name !== undefined) group.name = payload.name.trim();
    if (payload.budgetMin !== undefined) group.budgetMin = Number(payload.budgetMin);
    if (payload.budgetMax !== undefined) group.budgetMax = Number(payload.budgetMax);
    if (payload.currency !== undefined) group.currency = payload.currency;
    if (payload.exchangeDate !== undefined) group.exchangeDate = payload.exchangeDate;

    const issuedTokens: IssuedParticipantToken[] = [];
    if (Array.isArray(payload.participants)) {
      if (isDrawn && payload.participants.length !== group.participants.length) {
        throw new Error(
          'Participants cannot be added or removed after matching. Use dropout repair for late withdrawals.',
        );
      }
      const existingById = new Map(group.participants.map((p) => [p.id, p]));
      group.participants = payload.participants.map((p, idx) => {
        const prev = p.id ? existingById.get(p.id) : undefined;
        if (prev) {
          return {
            ...prev,
            name: p.name.trim(),
            city: p.city.trim(),
          };
        }
        const created = {
          id: p.id || `p-${Date.now().toString(36)}-${idx}`,
          name: p.name.trim(),
          city: p.city.trim(),
          token: makeToken(p.name),
          status: 'active' as const,
          giftStatus: 'pending' as const,
          wishlist: [],
        };
        issuedTokens.push(makeIssuedEntry(code, created));
        return created;
      });
    }
    if (Array.isArray(payload.exclusions)) {
      if (isDrawn) {
        const prevKey = JSON.stringify(
          group.exclusions.map((e) => [e.fromId, e.toId, e.bidirectional]).sort(),
        );
        const nextKey = JSON.stringify(
          payload.exclusions.map((e) => [e.fromId, e.toId, e.bidirectional]).sort(),
        );
        if (prevKey !== nextKey) {
          throw new Error('Exclusion rules are locked after matching is completed.');
        }
      }
      group.exclusions = payload.exclusions;
    }

    saveLocalStore(store);
    return { group: sanitizeGroupForOrganizer(group), issuedTokens };
  },

  async addParticipant(
    rawCode: string,
    payload: { name: string; city: string; email?: string },
    organizerKeyOverride?: string,
  ): Promise<{ group: SanitizedExchangeGroup; issuedToken: IssuedParticipantToken }> {
    const code = normalizeCode(rawCode);
    const organizerKey = organizerKeyOverride || getSavedOrganizerKey(code);

    if (IS_LIVE_AWS) {
      return apiRequest<{ group: SanitizedExchangeGroup; issuedToken: IssuedParticipantToken }>(
        `/groups/${encodeURIComponent(code)}/participants`,
        {
          method: 'POST',
          headers: { 'x-organizer-key': organizerKey },
          body: JSON.stringify(payload),
        },
      );
    }

    const store = loadLocalStore();
    const group = store[code];
    if (!group) throw new Error(`Group ${code} not found.`);
    if (group.status === 'drawn') {
      throw new Error('Cannot add participants after matching is completed.');
    }

    const created = {
      id: `p-${Date.now().toString(36)}`,
      name: payload.name.trim(),
      city: payload.city.trim(),
      token: makeToken(payload.name),
      status: 'active' as const,
      giftStatus: 'pending' as const,
      wishlist: [],
    };
    group.participants.push(created);
    saveLocalStore(store);
    return {
      group: sanitizeGroupForOrganizer(group),
      issuedToken: makeIssuedEntry(code, created),
    };
  },

  async updateParticipant(
    rawCode: string,
    participantId: string,
    payload: { name?: string; city?: string },
    organizerKeyOverride?: string,
  ): Promise<SanitizedExchangeGroup> {
    const code = normalizeCode(rawCode);
    const organizerKey = organizerKeyOverride || getSavedOrganizerKey(code);

    if (IS_LIVE_AWS) {
      const res = await apiRequest<{ group: SanitizedExchangeGroup }>(
        `/groups/${encodeURIComponent(code)}/participants/${encodeURIComponent(participantId)}`,
        {
          method: 'PATCH',
          headers: { 'x-organizer-key': organizerKey },
          body: JSON.stringify(payload),
        },
      );
      return res.group;
    }

    const store = loadLocalStore();
    const group = store[code];
    if (!group) throw new Error(`Group ${code} not found.`);
    group.participants = group.participants.map((p) =>
      p.id === participantId
        ? {
            ...p,
            name: payload.name !== undefined ? payload.name.trim() : p.name,
            city: payload.city !== undefined ? payload.city.trim() : p.city,
          }
        : p,
    );
    saveLocalStore(store);
    return sanitizeGroupForOrganizer(group);
  },

  async removeParticipant(
    rawCode: string,
    participantId: string,
    organizerKeyOverride?: string,
  ): Promise<SanitizedExchangeGroup> {
    const code = normalizeCode(rawCode);
    const organizerKey = organizerKeyOverride || getSavedOrganizerKey(code);

    if (IS_LIVE_AWS) {
      const res = await apiRequest<{ group: SanitizedExchangeGroup }>(
        `/groups/${encodeURIComponent(code)}/participants/${encodeURIComponent(participantId)}`,
        {
          method: 'DELETE',
          headers: { 'x-organizer-key': organizerKey },
        },
      );
      return res.group;
    }

    const store = loadLocalStore();
    const group = store[code];
    if (!group) throw new Error(`Group ${code} not found.`);
    if (group.status === 'drawn') {
      throw new Error('Cannot delete participants after matching. Use dropout repair instead.');
    }
    group.participants = group.participants.filter((p) => p.id !== participantId);
    group.exclusions = group.exclusions.filter(
      (ex) => ex.fromId !== participantId && ex.toId !== participantId,
    );
    saveLocalStore(store);
    return sanitizeGroupForOrganizer(group);
  },

  async runDraw(
    rawCode: string,
    organizerKeyOverride?: string,
    forceRedraw = false,
  ): Promise<SanitizedExchangeGroup> {
    const code = normalizeCode(rawCode);
    const organizerKey = organizerKeyOverride || getSavedOrganizerKey(code);

    if (IS_LIVE_AWS) {
      const res = await apiRequest<{ group: SanitizedExchangeGroup }>(
        `/groups/${encodeURIComponent(code)}/draw`,
        {
          method: 'POST',
          headers: { 'x-organizer-key': organizerKey },
          body: JSON.stringify({ forceRedraw }),
        },
      );
      return res.group;
    }

    const store = loadLocalStore();
    const group = store[code];
    if (!group) throw new Error(`Group ${code} not found.`);
    if (group.status === 'drawn' && !forceRedraw) {
      throw new Error('Matching draw has already been executed.');
    }

    const result = generateValidDraw(group.participants, group.exclusions);
    if (!result.ok) {
      throw new Error(result.reason);
    }

    group.status = 'drawn';
    group.drawnAt = new Date().toISOString();
    group.assignments = result.assignments;
    group.participants = group.participants.map((p) => ({
      ...p,
      revealedAt: undefined,
      giftStatus: 'pending',
    }));
    group.repairLogs = [];

    saveLocalStore(store);
    return sanitizeGroupForOrganizer(group);
  },

  async markDropout(
    rawCode: string,
    participantId: string,
    organizerKeyOverride?: string,
  ): Promise<{ group: SanitizedExchangeGroup; repairLog: RepairLogEntry }> {
    const code = normalizeCode(rawCode);
    const organizerKey = organizerKeyOverride || getSavedOrganizerKey(code);

    if (IS_LIVE_AWS) {
      return apiRequest<{ group: SanitizedExchangeGroup; repairLog: RepairLogEntry }>(
        `/groups/${encodeURIComponent(code)}/participants/${encodeURIComponent(participantId)}/dropout`,
        {
          method: 'POST',
          headers: { 'x-organizer-key': organizerKey },
        },
      );
    }

    const store = loadLocalStore();
    const group = store[code];
    if (!group) throw new Error(`Group ${code} not found.`);
    if (group.status !== 'drawn') {
      throw new Error('Run the draw before marking a post-draw dropout.');
    }

    const repaired = repairDrawAfterDropout(
      group.participants,
      group.exclusions,
      group.assignments,
      participantId,
    );
    if (!repaired.ok) {
      throw new Error(repaired.reason);
    }

    group.participants = group.participants.map((p) =>
      p.id === participantId ? { ...p, status: 'dropped' } : p,
    );
    group.assignments = repaired.assignments;
    group.repairLogs = [repaired.repairLog, ...group.repairLogs];

    saveLocalStore(store);
    return {
      group: sanitizeGroupForOrganizer(group),
      repairLog: repaired.repairLog,
    };
  },

  async fetchRevealView(
    rawCode: string,
    rawToken: string,
    markRevealed = false,
  ): Promise<ParticipantRevealView> {
    const code = normalizeCode(rawCode);
    const token = rawToken.trim().toUpperCase();

    if (!code || !token) {
      throw new Error('Enter both a Group Code and your Secret Token.');
    }

    if (IS_LIVE_AWS) {
      return apiRequest<ParticipantRevealView>('/reveal', {
        method: 'POST',
        headers: { 'x-participant-token': token },
        body: JSON.stringify({ code, markRevealed }),
      });
    }

    const store = loadLocalStore();
    const group = store[code];
    if (!group) {
      throw new Error(`No exchange group found for code "${code}".`);
    }

    const idx = group.participants.findIndex((p) => p.token.toUpperCase() === token);
    if (idx === -1) {
      throw new Error(`Secret Token "${token}" does not match anyone in ${code}.`);
    }
    if (group.participants[idx].status === 'dropped') {
      throw new Error('This participant has dropped out of the exchange.');
    }

    if (markRevealed && group.status === 'drawn' && !group.participants[idx].revealedAt) {
      group.participants[idx] = {
        ...group.participants[idx],
        revealedAt: new Date().toISOString(),
      };
      saveLocalStore(store);
    }

    return buildLocalRevealView(group, group.participants[idx].id);
  },

  async updateMyWishlist(
    rawCode: string,
    rawToken: string,
    wishlist: WishlistItem[],
    shippingNote: string,
    city: string,
  ): Promise<ParticipantRevealView> {
    const code = normalizeCode(rawCode);
    const token = rawToken.trim().toUpperCase();

    if (IS_LIVE_AWS) {
      return apiRequest<ParticipantRevealView>('/reveal/wishlist', {
        method: 'PUT',
        headers: { 'x-participant-token': token },
        body: JSON.stringify({ code, wishlist, shippingNote, city }),
      });
    }

    const store = loadLocalStore();
    const group = store[code];
    if (!group) throw new Error(`Group ${code} not found.`);

    const idx = group.participants.findIndex((p) => p.token.toUpperCase() === token);
    if (idx === -1) throw new Error('Invalid Secret Token.');
    if (group.participants[idx].status === 'dropped') {
      throw new Error('This participant has dropped out of the exchange.');
    }

    group.participants[idx] = {
      ...group.participants[idx],
      wishlist,
      shippingNote,
      city: city.trim(),
    };
    saveLocalStore(store);
    return buildLocalRevealView(group, group.participants[idx].id);
  },

  async updateMyGiftStatus(
    rawCode: string,
    rawToken: string,
    giftStatus: GiftStatus,
  ): Promise<ParticipantRevealView> {
    const code = normalizeCode(rawCode);
    const token = rawToken.trim().toUpperCase();

    if (IS_LIVE_AWS) {
      return apiRequest<ParticipantRevealView>('/reveal/gift-status', {
        method: 'PUT',
        headers: { 'x-participant-token': token },
        body: JSON.stringify({ code, giftStatus }),
      });
    }

    const store = loadLocalStore();
    const group = store[code];
    if (!group) throw new Error(`Group ${code} not found.`);

    const idx = group.participants.findIndex((p) => p.token.toUpperCase() === token);
    if (idx === -1) throw new Error('Invalid Secret Token.');
    if (group.participants[idx].status === 'dropped') {
      throw new Error('This participant has dropped out of the exchange.');
    }
    if (group.status !== 'drawn') {
      throw new Error('Gift status can only be updated after matching is completed.');
    }

    group.participants[idx] = {
      ...group.participants[idx],
      giftStatus,
    };
    saveLocalStore(store);
    return buildLocalRevealView(group, group.participants[idx].id);
  },
};
