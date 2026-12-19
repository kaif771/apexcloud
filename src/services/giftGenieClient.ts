import { API_BASE_URL, IS_LIVE_AWS } from './exchangeClient';

export type GenieStageId =
  | 'recipient_intelligence'
  | 'creative_curator'
  | 'budget_safety_auditor'
  | 'santa_recommendation';

export interface GiftGenieRecommendation {
  gift_name: string;
  description: string;
  estimated_min_price: number;
  estimated_max_price: number;
  currency: string;
  why_it_matches: string;
  interest_connection: string;
  personalization_tip: string;
}

export interface GiftGenieApiResponse {
  requestId: string;
  eventCode: string;
  budgetMax: number;
  currency: string;
  stagesCompleted: GenieStageId[];
  retryCount: number;
  modelCallsUsed: number;
  recipientSummary: string;
  auditSummary: string;
  rejectedCount: number;
  recommendations: GiftGenieRecommendation[];
  overallMessage: string;
  budgetCompliant: boolean;
  source: 'aws-bedrock-multi-agent' | 'demo-fallback';
}

export class GiftGenieApiError extends Error {
  code: string;
  statusCode: number;

  constructor(code: string, message: string, statusCode = 503) {
    super(message);
    this.name = 'GiftGenieApiError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export async function requestGiftGenieRecommendations(params: {
  eventCode: string;
  participantToken: string;
  additionalInstructions?: string;
}): Promise<GiftGenieApiResponse> {
  if (!IS_LIVE_AWS) {
    throw new GiftGenieApiError(
      'BEDROCK_NOT_CONFIGURED',
      'Gift Genie AI is currently unavailable. Please try again later.',
      503,
    );
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}/gift-genie/recommendations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventCode: params.eventCode.trim().toUpperCase(),
        participantToken: params.participantToken.trim().toUpperCase(),
        additionalInstructions: (params.additionalInstructions || '').trim(),
      }),
    });
  } catch {
    throw new GiftGenieApiError(
      'NETWORK_ERROR',
      'Gift Genie AI is currently unavailable. Please try again later.',
      503,
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const code = String(data?.code || 'BEDROCK_UNAVAILABLE');
    const backendMsg = String(data?.error || '').trim();

    const userMessage =
      code === 'MISSING_WISHLIST' ||
      code === 'UNAUTHORIZED_PARTICIPANT' ||
      code === 'MISSING_EVENT_BUDGET' ||
      code === 'DRAW_NOT_READY' ||
      code === 'GROUP_NOT_FOUND' ||
      code === 'INSUFFICIENT_RECOMMENDATIONS' ||
      code === 'INVALID_EVENT_CODE' ||
      code === 'INSTRUCTIONS_TOO_LONG'
        ? backendMsg || 'Unable to generate recommendations for this exchange.'
        : 'Gift Genie AI is currently unavailable. Please try again later.';

    throw new GiftGenieApiError(code, userMessage, res.status);
  }

  return data as GiftGenieApiResponse;
}

/**
 * Explicit opt-in DEMO DATA preview for local development when Bedrock is not enabled.
 * Never invoked automatically and never labeled as real AI output.
 */
export function buildDemoFallbackPreview(
  eventCode: string,
  budgetMax = 50,
  currency = 'USD',
): GiftGenieApiResponse {
  const safeBudget = Math.max(20, budgetMax);
  const recs: GiftGenieRecommendation[] = [
    {
      gift_name: 'Hand-Thrown Ceramic Pour-Over & Mug Set',
      description:
        'A matte stoneware coffee dripper paired with an insulated ceramic mug for calm winter mornings.',
      estimated_min_price: Math.round(safeBudget * 0.6),
      estimated_max_price: Math.round(safeBudget * 0.88),
      currency,
      why_it_matches: 'Fits cozy morning rituals and tactile handcrafted homeware preferences.',
      interest_connection: 'Artisan coffee & warm cabin aesthetic',
      personalization_tip: 'Pair with a small bag of locally roasted winter-spice beans.',
    },
    {
      gift_name: 'Clothbound Winter Mystery Anthology & Brass Bookmark',
      description:
        'A curated hardcover collection of classic winter detective stories accompanied by an engraved brass page marker.',
      estimated_min_price: Math.round(safeBudget * 0.45),
      estimated_max_price: Math.round(safeBudget * 0.72),
      currency,
      why_it_matches: 'Ideal for fireside reading without exceeding the group gift cap.',
      interest_connection: 'Cozy reading & mystery fiction',
      personalization_tip: 'Tuck a handwritten riddle inside the front cover.',
    },
    {
      gift_name: 'Cedarwood Beeswax Candle & Merino Lounge Socks',
      description:
        'Clean-burning forest-scented beeswax candle bundled with breathable merino wool cabin socks.',
      estimated_min_price: Math.round(safeBudget * 0.55),
      estimated_max_price: Math.round(safeBudget * 0.82),
      currency,
      why_it_matches: 'Combines practical winter warmth with subtle botanical aromatics.',
      interest_connection: 'Winter wellness & cozy home comfort',
      personalization_tip: 'Wrap in kraft paper with a sprig of dried rosemary or pine.',
    },
  ];

  return {
    requestId: 'demo-preview-only',
    eventCode: eventCode || 'DEMO-NORTH',
    budgetMax: safeBudget,
    currency,
    stagesCompleted: [],
    retryCount: 0,
    modelCallsUsed: 0,
    recipientSummary: 'DEMO DATA ONLY — Sample winter cozy & artisan coffee profile.',
    auditSummary: 'DEMO DATA ONLY — Not audited by Amazon Bedrock.',
    rejectedCount: 0,
    recommendations: recs,
    overallMessage:
      'DEMO DATA PREVIEW: These sample cards demonstrate the recommendation layout while Amazon Bedrock is offline.',
    budgetCompliant: true,
    source: 'demo-fallback',
  };
}

const FAVORITES_STORAGE_KEY = 'secret_santa_genie_favorites_v1';

export interface SavedGenieFavorite extends GiftGenieRecommendation {
  savedAt: string;
  eventCode: string;
  source: 'aws-bedrock-multi-agent' | 'demo-fallback';
}

export function loadSavedGenieFavorites(): SavedGenieFavorite[] {
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toggleSavedGenieFavorite(
  item: GiftGenieRecommendation,
  eventCode: string,
  source: 'aws-bedrock-multi-agent' | 'demo-fallback',
): SavedGenieFavorite[] {
  const existing = loadSavedGenieFavorites();
  const idx = existing.findIndex(
    (f) => f.gift_name.toLowerCase() === item.gift_name.toLowerCase(),
  );
  let next: SavedGenieFavorite[];
  if (idx >= 0) {
    next = existing.filter((_, i) => i !== idx);
  } else {
    next = [
      {
        ...item,
        savedAt: new Date().toISOString(),
        eventCode,
        source,
      },
      ...existing,
    ];
  }
  try {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}
