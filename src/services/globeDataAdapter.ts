import { IS_LIVE_AWS } from './exchangeClient';
import type { ExchangeEvent, Participant } from '../types';

export interface CityCoordinateEntry {
  city: string;
  country: string;
  coordinates: [number, number];
}

/**
 * Consented city-center coordinate lookup for mapping city-level strings
 * when backend records do not include latitude/longitude pairs.
 * Never stores or exposes street addresses or private participant details.
 */
const CITY_CENTER_COORDS: Record<string, CityCoordinateEntry> = {
  seattle: { city: 'Seattle', country: 'United States', coordinates: [47.6062, -122.3321] },
  london: { city: 'London', country: 'United Kingdom', coordinates: [51.5072, -0.1276] },
  tokyo: { city: 'Tokyo', country: 'Japan', coordinates: [35.6762, 139.6503] },
  'new york': { city: 'New York', country: 'United States', coordinates: [40.7128, -74.006] },
  toronto: { city: 'Toronto', country: 'Canada', coordinates: [43.6532, -79.3832] },
  berlin: { city: 'Berlin', country: 'Germany', coordinates: [52.52, 13.405] },
  sydney: { city: 'Sydney', country: 'Australia', coordinates: [-33.8688, 151.2093] },
  paris: { city: 'Paris', country: 'France', coordinates: [48.8566, 2.3522] },
  singapore: { city: 'Singapore', country: 'Singapore', coordinates: [1.3521, 103.8198] },
  reykjavik: { city: 'Reykjavik', country: 'Iceland', coordinates: [64.1466, -21.9426] },
  zurich: { city: 'Zurich', country: 'Switzerland', coordinates: [47.3769, 8.5417] },
  dublin: { city: 'Dublin', country: 'Ireland', coordinates: [53.3498, -6.2603] },
  stockholm: { city: 'Stockholm', country: 'Sweden', coordinates: [59.3293, 18.0686] },
  vancouver: { city: 'Vancouver', country: 'Canada', coordinates: [49.2827, -123.1207] },
  melbourne: { city: 'Melbourne', country: 'Australia', coordinates: [-37.8136, 144.9631] },
  amsterdam: { city: 'Amsterdam', country: 'Netherlands', coordinates: [52.3676, 4.9041] },
  chicago: { city: 'Chicago', country: 'United States', coordinates: [41.8781, -87.6298] },
  boston: { city: 'Boston', country: 'United States', coordinates: [42.3601, -71.0589] },
};

export interface GlobeNetworkDataset {
  events: ExchangeEvent[];
  participants: Participant[];
  isDemoData: boolean;
  isLiveBackendConfigured: boolean;
  dataSourceLabel: string;
  disclaimer: string;
}

export function resolveCityCenter(rawCity: string): CityCoordinateEntry | null {
  const normalized = rawCity.split(',')[0]?.trim().toLowerCase();
  if (!normalized) return null;
  return CITY_CENTER_COORDS[normalized] ?? null;
}

/**
 * Clean frontend adapter for Santa's Global Network.
 * Uses existing event and participant state while keeping demo geographic
 * coordinates explicitly separated and labeled until the backend API
 * provides consented city/country coordinates.
 */
export function buildGlobeNetworkDataset(
  events: ExchangeEvent[],
  participants: Participant[]
): GlobeNetworkDataset {
  const normalizedParticipants = participants.map((participant) => {
    const fallback = resolveCityCenter(participant.city);
    if (!fallback) return participant;
    return {
      ...participant,
      coordinates: participant.coordinates ?? fallback.coordinates,
    };
  });

  return {
    events,
    participants: normalizedParticipants,
    isDemoData: true,
    isLiveBackendConfigured: IS_LIVE_AWS,
    dataSourceLabel: IS_LIVE_AWS
      ? 'Demo Geo Overlay (Live API has no lat/lng)'
      : 'Demo Prototype Network',
    disclaimer:
      'Sample city-level hub locations only. No real user geolocation, street addresses, or secret assignments are stored or shown.',
  };
}
