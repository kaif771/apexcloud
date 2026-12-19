import type { ExchangeGroup } from '@/core/types';
import { INDIA_CITIES, IndiaCityReference } from '@/data/indiaCities';
import { API_BASE_URL, IS_LIVE_AWS } from '@/services/exchangeClient';

export interface ServerCityAggregation {
  city: string;
  state: string;
  participantCount: number;
  wishlistCompletedCount: number;
  wishlistCompletionRate: number;
  revealedCount: number;
  activeEventCount: number;
  eventNames: string[];
  recentActivity: string[];
}

export interface IndiaNetworkCityNode extends IndiaCityReference {
  participantCount: number;
  wishlistCompletedCount: number;
  wishlistCompletionRate: number | null;
  revealedCount: number;
  activeEventCount: number;
  eventNames: string[];
  recentActivity: string[];
  hasActivity: boolean;
}

export interface IndiaNetworkSnapshot {
  source: 'aws-dynamodb-aggregated' | 'local-exchange-store';
  totalGroups: number;
  totalParticipants: number;
  mappedParticipantsCount: number;
  unmappedParticipantsCount: number;
  cities: IndiaNetworkCityNode[];
}

const LOCAL_GROUPS_STORAGE_KEY = 'secret_santa_sorted_groups_v1';

function matchReferenceCity(rawCity: string | undefined): IndiaCityReference | null {
  const normalized = String(rawCity || '').trim().toLowerCase();
  if (!normalized) return null;
  return (
    INDIA_CITIES.find((ref) => ref.aliases.some((alias) => normalized.includes(alias))) ?? null
  );
}

function aggregateLocalGroups(): Omit<IndiaNetworkSnapshot, 'cities'> & {
  aggregatedByCity: Map<string, ServerCityAggregation>;
} {
  let groups: ExchangeGroup[] = [];
  try {
    const raw = localStorage.getItem(LOCAL_GROUPS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, ExchangeGroup>;
      groups = Object.values(parsed || {});
    }
  } catch {
    groups = [];
  }

  const buckets = new Map<
    string,
    {
      city: string;
      state: string;
      participantCount: number;
      wishlistCompletedCount: number;
      revealedCount: number;
      eventNames: Set<string>;
      drawnEvents: Set<string>;
    }
  >();

  let totalParticipants = 0;
  let mappedParticipantsCount = 0;
  let unmappedParticipantsCount = 0;

  for (const group of groups) {
    const groupName = String(group?.name || 'Holiday Exchange').trim();
    const participants = Array.isArray(group?.participants) ? group.participants : [];

    for (const p of participants) {
      if (p?.status === 'dropped') continue;
      totalParticipants += 1;

      const ref = matchReferenceCity(p?.city);
      if (!ref) {
        unmappedParticipantsCount += 1;
        continue;
      }

      mappedParticipantsCount += 1;
      const existing = buckets.get(ref.city) ?? {
        city: ref.city,
        state: ref.state,
        participantCount: 0,
        wishlistCompletedCount: 0,
        revealedCount: 0,
        eventNames: new Set<string>(),
        drawnEvents: new Set<string>(),
      };

      existing.participantCount += 1;
      if (Array.isArray(p?.wishlist) && p.wishlist.length > 0) {
        existing.wishlistCompletedCount += 1;
      }
      if (p?.revealedAt) {
        existing.revealedCount += 1;
      }
      existing.eventNames.add(groupName);
      if (group?.status === 'drawn') {
        existing.drawnEvents.add(groupName);
      }
      buckets.set(ref.city, existing);
    }
  }

  const aggregatedByCity = new Map<string, ServerCityAggregation>();
  buckets.forEach((b, city) => {
    const wishlistCompletionRate =
      b.participantCount > 0
        ? Math.round((b.wishlistCompletedCount / b.participantCount) * 100)
        : 0;
    const recentActivity: string[] = [];
    if (b.drawnEvents.size > 0) {
      recentActivity.push(
        `Matching draw completed for ${Array.from(b.drawnEvents).slice(0, 2).join(', ')}`,
      );
    }
    if (b.wishlistCompletedCount > 0) {
      recentActivity.push(
        `${b.wishlistCompletedCount} of ${b.participantCount} participant(s) have wishlist items`,
      );
    }
    if (b.revealedCount > 0) {
      recentActivity.push(`${b.revealedCount} match reveal(s) opened`);
    }

    aggregatedByCity.set(city, {
      city: b.city,
      state: b.state,
      participantCount: b.participantCount,
      wishlistCompletedCount: b.wishlistCompletedCount,
      wishlistCompletionRate,
      revealedCount: b.revealedCount,
      activeEventCount: b.eventNames.size,
      eventNames: Array.from(b.eventNames),
      recentActivity,
    });
  });

  return {
    source: 'local-exchange-store',
    totalGroups: groups.length,
    totalParticipants,
    mappedParticipantsCount,
    unmappedParticipantsCount,
    aggregatedByCity,
  };
}

function mergeWithVerifiedCities(
  byCity: Map<string, ServerCityAggregation>,
): IndiaNetworkCityNode[] {
  const nodes = INDIA_CITIES.map((ref) => {
    const stats = byCity.get(ref.city);
    return {
      ...ref,
      participantCount: stats?.participantCount ?? 0,
      wishlistCompletedCount: stats?.wishlistCompletedCount ?? 0,
      wishlistCompletionRate: stats ? stats.wishlistCompletionRate : null,
      revealedCount: stats?.revealedCount ?? 0,
      activeEventCount: stats?.activeEventCount ?? 0,
      eventNames: stats?.eventNames ?? [],
      recentActivity: stats?.recentActivity ?? [],
      hasActivity: Boolean(stats && stats.participantCount > 0),
    };
  });

  // Sort Mumbai and Pune first when they have registered participants, then active count desc
  return nodes.sort((a, b) => {
    if (a.hasActivity !== b.hasActivity) return a.hasActivity ? -1 : 1;
    if (a.hasActivity && b.hasActivity) {
      const priority = (name: string) => (name === 'Mumbai' ? 0 : name === 'Pune' ? 1 : 2);
      const pa = priority(a.city);
      const pb = priority(b.city);
      if (pa !== pb) return pa - pb;
      if (b.participantCount !== a.participantCount) {
        return b.participantCount - a.participantCount;
      }
    }
    return a.city.localeCompare(b.city);
  });
}

export async function fetchIndiaNetworkSnapshot(): Promise<IndiaNetworkSnapshot> {
  if (IS_LIVE_AWS) {
    const res = await fetch(`${API_BASE_URL}/analytics/india-cities`);
    if (!res.ok) {
      throw new Error(`Failed to fetch India city analytics (${res.status})`);
    }
    const payload = (await res.json()) as {
      totalGroups: number;
      totalParticipants: number;
      mappedParticipantsCount: number;
      unmappedParticipantsCount: number;
      cities: ServerCityAggregation[];
    };

    const byCity = new Map<string, ServerCityAggregation>();
    (payload.cities || []).forEach((c) => byCity.set(c.city, c));

    return {
      source: 'aws-dynamodb-aggregated',
      totalGroups: payload.totalGroups ?? 0,
      totalParticipants: payload.totalParticipants ?? 0,
      mappedParticipantsCount: payload.mappedParticipantsCount ?? 0,
      unmappedParticipantsCount: payload.unmappedParticipantsCount ?? 0,
      cities: mergeWithVerifiedCities(byCity),
    };
  }

  const local = aggregateLocalGroups();
  return {
    source: local.source,
    totalGroups: local.totalGroups,
    totalParticipants: local.totalParticipants,
    mappedParticipantsCount: local.mappedParticipantsCount,
    unmappedParticipantsCount: local.unmappedParticipantsCount,
    cities: mergeWithVerifiedCities(local.aggregatedByCity),
  };
}
