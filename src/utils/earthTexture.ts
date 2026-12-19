import { ExchangeEvent, Participant, ParticipantRegistrationStatus } from '@/types';

export interface CityCluster {
  key: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
  participants: Participant[];
  eventNames: string[];
  primaryStatus: ParticipantRegistrationStatus;
  avgWishlist: number;
  avgMission: number;
}

export interface GlobeArc {
  id: string;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  eventName: string;
  color: [string, string];
}

export function buildCityClusters(
  participants: Participant[],
  events: ExchangeEvent[],
): CityCluster[] {
  const grouped = new Map<string, Participant[]>();

  participants.forEach((p) => {
    const key = `${p.city}, ${p.country}`;
    const existing = grouped.get(key) ?? [];
    existing.push(p);
    grouped.set(key, existing);
  });

  return Array.from(grouped.entries()).map(([key, list]) => {
    const eventNames = Array.from(
      new Set(
        list.map((p) => events.find((e) => e.id === p.eventId)?.name ?? 'Aurora Winter Exchange'),
      ),
    );
    const avgWishlist = Math.round(
      list.reduce((sum, p) => sum + p.wishlistCompletion, 0) / list.length,
    );
    const avgMission = Math.round(
      list.reduce((sum, p) => sum + p.missionProgress, 0) / list.length,
    );

    const hasVerified = list.some((p) => p.registrationStatus === 'verified');
    const hasPending = list.some((p) => p.registrationStatus === 'wishlist_pending');
    const primaryStatus: ParticipantRegistrationStatus = hasVerified
      ? 'verified'
      : hasPending
        ? 'wishlist_pending'
        : 'invited';

    return {
      key,
      city: list[0].city,
      country: list[0].country,
      lat: list[0].coordinates[0],
      lng: list[0].coordinates[1],
      participants: list,
      eventNames,
      primaryStatus,
      avgWishlist,
      avgMission,
    };
  });
}

export function buildEventArcs(
  clusters: CityCluster[],
  selectedCluster: CityCluster | null,
): GlobeArc[] {
  if (clusters.length < 2) return [];

  const arcs: GlobeArc[] = [];
  const anchor = selectedCluster ?? clusters[0];

  // Connect anchor hub to up to 6 other hubs, alternating champagne gold and Christmas red
  const targets = clusters.filter((c) => c.key !== anchor.key).slice(0, 6);
  targets.forEach((target, index) => {
    const isGold = index % 2 === 0;
    arcs.push({
      id: `arc-${anchor.key}-${target.key}`,
      startLat: anchor.lat,
      startLng: anchor.lng,
      endLat: target.lat,
      endLng: target.lng,
      eventName: target.eventNames[0] ?? 'Aurora Winter Exchange',
      color: isGold ? ['#F1DFAF', '#D8B76A'] : ['#D8B76A', '#B83A45'],
    });
  });

  // Add 2 subtle cross-links between non-anchor hubs for a cohesive global network
  if (clusters.length >= 4) {
    arcs.push({
      id: `arc-cross-1`,
      startLat: clusters[1].lat,
      startLng: clusters[1].lng,
      endLat: clusters[2].lat,
      endLng: clusters[2].lng,
      eventName: clusters[1].eventNames[0] ?? 'Global Circle',
      color: ['#D8B76A', '#B83A45'],
    });
  }

  return arcs;
}

/**
 * Generates an instant fallback dark Earth night-lights texture on an offscreen canvas
 * so the 3D globe still renders continents, oceans, and warm lights if external CDN textures are blocked.
 */
export function createProceduralEarthTexture(): string {
  const width = 1024;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Deep midnight ocean gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
  oceanGrad.addColorStop(0, '#07172E');
  oceanGrad.addColorStop(0.5, '#091E3C');
  oceanGrad.addColorStop(1, '#061224');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, width, height);

  // Stylized continent silhouettes (equirectangular approximation)
  const continents: Array<Array<[number, number]>> = [
    // North America
    [
      [120, 75], [240, 65], [300, 110], [275, 175], [225, 220], [195, 200], [150, 155], [105, 110],
    ],
    // South America
    [
      [255, 235], [320, 260], [335, 330], [295, 425], [270, 420], [250, 325],
    ],
    // Europe
    [
      [460, 75], [565, 65], [585, 115], [540, 145], [470, 145], [450, 115],
    ],
    // Africa
    [
      [465, 165], [575, 170], [600, 240], [565, 360], [515, 370], [485, 275], [445, 220],
    ],
    // Asia
    [
      [575, 68], [790, 70], [875, 125], [840, 205], [745, 225], [665, 210], [590, 165],
    ],
    // Australia
    [
      [790, 315], [880, 315], [895, 385], [820, 395], [785, 355],
    ],
    // Greenland
    [
      [330, 35], [400, 30], [405, 80], [345, 88],
    ],
  ];

  ctx.fillStyle = '#112B4E';
  ctx.strokeStyle = 'rgba(216, 183, 106, 0.18)';
  ctx.lineWidth = 1.5;

  continents.forEach((poly) => {
    ctx.beginPath();
    poly.forEach(([x, y], idx) => {
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // Subtle golden night-time city glow speckles across continents
  const citySeeds = [
    [290, 138], [230, 142], [200, 152], [485, 112], [512, 118], [535, 105],
    [455, 92], [545, 155], [760, 160], [855, 155], [850, 372], [315, 325],
    [555, 250], [685, 175], [720, 195],
  ];
  citySeeds.forEach(([cx, cy]) => {
    const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, 18);
    glow.addColorStop(0, 'rgba(241, 223, 175, 0.75)');
    glow.addColorStop(0.4, 'rgba(216, 183, 106, 0.25)');
    glow.addColorStop(1, 'rgba(216, 183, 106, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fill();
  });

  return canvas.toDataURL('image/png');
}
