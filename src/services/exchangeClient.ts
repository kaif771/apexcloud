import { DEMO_GROUP_CODE, DEMO_ORGANIZER_KEY, createDemoSeedGroup } from '@/core/demoSeed';
import {
  generateValidDraw,
  repairDrawAfterDropout,
  sanitizeGroupForOrganizer,
} from '@/core/solver';
import type {
  ExchangeGroup,
  ExclusionRule,
  GiftStatus,
  ParticipantRevealView,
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
  const rand = Math.floor(1000 + Math.random() * 9000).toString(16).toUpperCase();
  return `${prefix}-${rand}`;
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
  const assignment = group.assignments.find((a) => a.giverId === me.id);
  const recipient = assignment
    ? group.participants.find((p) => p.id === assignment.recipientId)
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
      token: me.token,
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
  participants: Array<{ name: string; city: string }>;
  exclusions?: ExclusionRule[];
}

export interface UpdateGroupPayload {
  name: string;
  budgetMin: number;
  budgetMax: number;
  currency: string;
  exchangeDate: string;
  participants: Array<{ id?: string; name: string; city: string; token?: string }>;
  exclusions: ExclusionRule[];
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

  async createGroup(
    payload: CreateGroupPayload,
  ): Promise<{ group: SanitizedExchangeGroup; organizerKey: string }> {
    if (IS_LIVE_AWS) {
      const res = await apiRequest<{ group: SanitizedExchangeGroup; organizerKey: string }>(
        '/groups',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
      );
      saveOrganizerKey(res.group.code, res.organizerKey);
      return res;
    }

    const store = loadLocalStore();
    const code =
      normalizeCode(payload.code || '') ||
      `SANTA-${Math.floor(100 + Math.random() * 900)}`;
    if (store[code]) {
      throw new Error(`Group code ${code} already exists.`);
    }

    const organizerKey = `org-${Date.now().toString(36)}`;
    const group: ExchangeGroup = {
      code,
      organizerKey,
      name: payload.name.trim() || 'Holiday Exchange',
      budgetMin: Number(payload.budgetMin) || 25,
      budgetMax: Number(payload.budgetMax) || 50,
      currency: payload.currency || 'USD',
      exchangeDate: payload.exchangeDate || '2026-12-24',
      status: 'setup',
      participants: payload.participants.map((p, idx) => ({
        id: `p-${Date.now().toString(36)}-${idx}`,
        name: p.name.trim(),
        city: p.city.trim(),
        token: makeToken(p.name),
        status: 'active',
        giftStatus: 'pending',
        wishlist: [],
      })),
      exclusions: payload.exclusions ?? [],
      assignments: [],
      repairLogs: [],
    };

    store[code] = group;
    saveLocalStore(store);
    saveOrganizerKey(code, organizerKey);
    return { group: sanitizeGroupForOrganizer(group), organizerKey };
  },

  async getOrganizerGroup(
    rawCode: string,
    organizerKeyOverride?: string,
  ): Promise<SanitizedExchangeGroup> {
    const code = normalizeCode(rawCode);
    const organizerKey = organizerKeyOverride || getSavedOrganizerKey(code);

    if (IS_LIVE_AWS) {
      const res = await apiRequest<{ group: SanitizedExchangeGroup }>(`/groups/${encodeURIComponent(code)}`, {
        headers: { 'x-organizer-key': organizerKey },
      });
      return res.group;
    }

    const store = loadLocalStore();
    const group = store[code];
    if (!group) {
      throw new Error(`Group ${code} not found.`);
    }
    return sanitizeGroupForOrganizer(group);
  },

  async updateGroup(
    rawCode: string,
    payload: UpdateGroupPayload,
    organizerKeyOverride?: string,
  ): Promise<SanitizedExchangeGroup> {
    const code = normalizeCode(rawCode);
    const organizerKey = organizerKeyOverride || getSavedOrganizerKey(code);

    if (IS_LIVE_AWS) {
      const res = await apiRequest<{ group: SanitizedExchangeGroup }>(
        `/groups/${encodeURIComponent(code)}`,
        {
          method: 'PUT',
          headers: { 'x-organizer-key': organizerKey },
          body: JSON.stringify(payload),
        },
      );
      return res.group;
    }

    const store = loadLocalStore();
    const group = store[code];
    if (!group) throw new Error(`Group ${code} not found.`);

    const existingById = new Map(group.participants.map((p) => [p.id, p]));
    group.name = payload.name.trim();
    group.budgetMin = Number(payload.budgetMin);
    group.budgetMax = Number(payload.budgetMax);
    group.currency = payload.currency;
    group.exchangeDate = payload.exchangeDate;
    group.participants = payload.participants.map((p, idx) => {
      const prev = p.id ? existingById.get(p.id) : undefined;
      if (prev) {
        return {
          ...prev,
          name: p.name.trim(),
          city: p.city.trim(),
        };
      }
      return {
        id: p.id || `p-${Date.now().toString(36)}-${idx}`,
        name: p.name.trim(),
        city: p.city.trim(),
        token: p.token || makeToken(p.name),
        status: 'active',
        giftStatus: 'pending',
        wishlist: [],
      };
    });
    group.exclusions = payload.exclusions;

    saveLocalStore(store);
    return sanitizeGroupForOrganizer(group);
  },

  async runDraw(
    rawCode: string,
    organizerKeyOverride?: string,
  ): Promise<SanitizedExchangeGroup> {
    const code = normalizeCode(rawCode);
    const organizerKey = organizerKeyOverride || getSavedOrganizerKey(code);

    if (IS_LIVE_AWS) {
      const res = await apiRequest<{ group: SanitizedExchangeGroup }>(
        `/groups/${encodeURIComponent(code)}/draw`,
        {
          method: 'POST',
          headers: { 'x-organizer-key': organizerKey },
        },
      );
      return res.group;
    }

    const store = loadLocalStore();
    const group = store[code];
    if (!group) throw new Error(`Group ${code} not found.`);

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
        body: JSON.stringify({ code, token, markRevealed }),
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
        body: JSON.stringify({ code, token, wishlist, shippingNote, city }),
      });
    }

    const store = loadLocalStore();
    const group = store[code];
    if (!group) throw new Error(`Group ${code} not found.`);

    const idx = group.participants.findIndex((p) => p.token.toUpperCase() === token);
    if (idx === -1) throw new Error('Invalid Secret Token.');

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
        body: JSON.stringify({ code, token, giftStatus }),
      });
    }

    const store = loadLocalStore();
    const group = store[code];
    if (!group) throw new Error(`Group ${code} not found.`);

    const idx = group.participants.findIndex((p) => p.token.toUpperCase() === token);
    if (idx === -1) throw new Error('Invalid Secret Token.');

    group.participants[idx] = {
      ...group.participants[idx],
      giftStatus,
    };
    saveLocalStore(store);
    return buildLocalRevealView(group, group.participants[idx].id);
  },
};
