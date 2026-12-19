import type { ExchangeGroup } from '@/core/types';
import type { AdminActivityItem, Participant } from '@/types';

export type CityId = 'mumbai' | 'pune';

export interface CitySummary {
  id: CityId;
  name: 'Mumbai' | 'Pune';
  landmarkName: string;
  subtitle: string;
  participantCount: number;
  wishlistCompletionRate: number | null;
  recentActivity: Array<{
    id: string;
    title: string;
    detail: string;
    timestamp: string;
  }>;
  participants: Array<{
    id: string;
    name: string;
    codename: string;
    wishlistCompletion: number;
    statusLabel: string;
  }>;
}

export interface MumbaiPuneDataset {
  cities: Record<CityId, CitySummary>;
  totalParticipants: number;
  overallWishlistCompletion: number | null;
  isDemoData: boolean;
  hasActualCityData: boolean;
  dataSourceLabel: string;
  disclaimer: string;
}

const LOCAL_GROUPS_STORAGE_KEY = 'secret_santa_sorted_groups_v1';

const DEMO_MUMBAI_PARTICIPANTS: CitySummary['participants'] = [
  {
    id: 'demo-mum-1',
    name: 'Aarav Kulkarni',
    codename: 'Marine Drive Star',
    wishlistCompletion: 100,
    statusLabel: 'Verified',
  },
  {
    id: 'demo-mum-2',
    name: 'Meera Nair',
    codename: 'Bandra Lantern',
    wishlistCompletion: 80,
    statusLabel: 'Verified',
  },
  {
    id: 'demo-mum-3',
    name: 'Rohan Deshmukh',
    codename: 'Colaba Frost',
    wishlistCompletion: 50,
    statusLabel: 'Wishlist Pending',
  },
];

const DEMO_PUNE_PARTICIPANTS: CitySummary['participants'] = [
  {
    id: 'demo-pun-1',
    name: 'Ananya Joshi',
    codename: 'Sahyadri Pine',
    wishlistCompletion: 100,
    statusLabel: 'Verified',
  },
  {
    id: 'demo-pun-2',
    name: 'Kabir Gokhale',
    codename: 'Deccan Cedar',
    wishlistCompletion: 75,
    statusLabel: 'Verified',
  },
];

function matchCityId(rawCity: string | undefined): CityId | null {
  const normalized = String(rawCity || '').trim().toLowerCase();
  if (!normalized) return null;
  if (normalized.includes('mumbai') || normalized.includes('bombay')) return 'mumbai';
  if (normalized.includes('pune') || normalized.includes('poona')) return 'pune';
  return null;
}

function readLocalExchangeCityRecords(): Array<{
  cityId: CityId;
  id: string;
  name: string;
  wishlistCompletion: number;
  statusLabel: string;
  groupName: string;
}> {
  try {
    const raw = localStorage.getItem(LOCAL_GROUPS_STORAGE_KEY);
    if (!raw) return [];
    const store = JSON.parse(raw) as Record<string, ExchangeGroup>;
    const results: Array<{
      cityId: CityId;
      id: string;
      name: string;
      wishlistCompletion: number;
      statusLabel: string;
      groupName: string;
    }> = [];

    Object.values(store).forEach((group) => {
      (group.participants || []).forEach((p) => {
        const cityId = matchCityId(p.city);
        if (!cityId) return;
        const wishlistCount = Array.isArray(p.wishlist) ? p.wishlist.length : 0;
        results.push({
          cityId,
          id: p.id,
          name: p.name,
          wishlistCompletion: wishlistCount > 0 ? 100 : 0,
          statusLabel: p.revealedAt ? 'Revealed' : wishlistCount > 0 ? 'Wishlist Ready' : 'Joined',
          groupName: group.name,
        });
      });
    });
    return results;
  } catch {
    return [];
  }
}

function averageWishlist(items: Array<{ wishlistCompletion: number }>): number | null {
  if (items.length === 0) return null;
  const total = items.reduce((acc, item) => acc + item.wishlistCompletion, 0);
  return Math.round(total / items.length);
}

/**
 * Resolves participant counts, wishlist completion, and recent activity
 * strictly for Mumbai and Pune. Uses consented city-level records when available,
 * and otherwise surfaces either explicitly labelled Demo Data or an honest Empty State.
 */
export function buildMumbaiPuneDataset(params: {
  stateParticipants: Participant[];
  activities: AdminActivityItem[];
  preferDemoWhenEmpty: boolean;
}): MumbaiPuneDataset {
  const { stateParticipants, activities, preferDemoWhenEmpty } = params;

  const mumbaiReal: CitySummary['participants'] = [];
  const puneReal: CitySummary['participants'] = [];

  stateParticipants.forEach((p) => {
    const cityId = matchCityId(p.city);
    if (!cityId) return;
    const entry = {
      id: p.id,
      name: p.name,
      codename: p.codename,
      wishlistCompletion: p.wishlistCompletion,
      statusLabel:
        p.registrationStatus === 'verified'
          ? 'Verified'
          : p.registrationStatus === 'wishlist_pending'
            ? 'Wishlist Pending'
            : 'Invited',
    };
    if (cityId === 'mumbai') mumbaiReal.push(entry);
    else puneReal.push(entry);
  });

  const localRecords = readLocalExchangeCityRecords();
  localRecords.forEach((rec) => {
    const target = rec.cityId === 'mumbai' ? mumbaiReal : puneReal;
    if (!target.some((existing) => existing.id === rec.id)) {
      target.push({
        id: rec.id,
        name: rec.name,
        codename: rec.groupName,
        wishlistCompletion: rec.wishlistCompletion,
        statusLabel: rec.statusLabel,
      });
    }
  });

  const hasActualCityData = mumbaiReal.length > 0 || puneReal.length > 0;
  const usingDemo = !hasActualCityData && preferDemoWhenEmpty;

  const mumbaiList = hasActualCityData
    ? mumbaiReal
    : usingDemo
      ? DEMO_MUMBAI_PARTICIPANTS
      : [];
  const puneList = hasActualCityData ? puneReal : usingDemo ? DEMO_PUNE_PARTICIPANTS : [];

  const mumbaiActivities = hasActualCityData
    ? activities
        .filter((a) => `${a.actor} ${a.action} ${a.target}`.toLowerCase().includes('mumbai'))
        .slice(0, 3)
        .map((a) => ({
          id: a.id,
          title: `${a.actor} · ${a.action}`,
          detail: a.target,
          timestamp: a.timestamp,
        }))
    : usingDemo
      ? [
          {
            id: 'demo-act-mum-1',
            title: 'Demo: Sea Link Hub Active',
            detail: 'Sample Mumbai participants updated winter gift preferences.',
            timestamp: 'Demo preview',
          },
        ]
      : [];

  const puneActivities = hasActualCityData
    ? activities
        .filter((a) => `${a.actor} ${a.action} ${a.target}`.toLowerCase().includes('pune'))
        .slice(0, 3)
        .map((a) => ({
          id: a.id,
          title: `${a.actor} · ${a.action}`,
          detail: a.target,
          timestamp: a.timestamp,
        }))
    : usingDemo
      ? [
          {
            id: 'demo-act-pun-1',
            title: 'Demo: Shaniwar Wada Circle',
            detail: 'Sample Pune participants linked wishlists for the Mumbai–Pune route.',
            timestamp: 'Demo preview',
          },
        ]
      : [];

  const allCombined = [...mumbaiList, ...puneList];

  return {
    cities: {
      mumbai: {
        id: 'mumbai',
        name: 'Mumbai',
        landmarkName: 'Gateway of India & Sea Link',
        subtitle: 'Coastal Christmas Harbor',
        participantCount: mumbaiList.length,
        wishlistCompletionRate: averageWishlist(mumbaiList),
        recentActivity: mumbaiActivities,
        participants: mumbaiList,
      },
      pune: {
        id: 'pune',
        name: 'Pune',
        landmarkName: 'Shaniwar Wada & Tech Greens',
        subtitle: 'Deccan Winter Courtyard',
        participantCount: puneList.length,
        wishlistCompletionRate: averageWishlist(puneList),
        recentActivity: puneActivities,
        participants: puneList,
      },
    },
    totalParticipants: allCombined.length,
    overallWishlistCompletion: averageWishlist(allCombined),
    isDemoData: usingDemo,
    hasActualCityData,
    dataSourceLabel: hasActualCityData
      ? 'Consented City-Level Data'
      : usingDemo
        ? 'Demo Data (Mumbai & Pune)'
        : 'No Consented City Data',
    disclaimer: hasActualCityData
      ? 'Showing consented city-level counts only. Exact addresses are never stored or displayed.'
      : 'No live Mumbai or Pune city-level participant records exist yet. Toggle Demo Data or add Mumbai/Pune participants in an exchange.',
  };
}
