import { ExchangeEvent, GiftSuggestion, Participant, WishlistCategory } from '@/types';

export interface GiftGenieQuery {
  prompt: string;
  budget: number;
  interests: string;
  category?: WishlistCategory | 'Any';
}

export interface GiftGenieResponse {
  replyText: string;
  suggestions: GiftSuggestion[];
}

/**
 * Modular AI Assistant boundary ready for Amazon Bedrock / AWS API integration.
 * NOTE: Phase 1 returns deterministic simulated/mock suggestions.
 */
export interface IAiAssistantService {
  askGiftGenie(query: GiftGenieQuery): Promise<GiftGenieResponse>;
  askAdminCopilot(
    question: string,
    context: { events: ExchangeEvent[]; participants: Participant[] },
  ): Promise<string>;
}

const CATALOG_TEMPLATES: Array<{
  keywords: string[];
  title: string;
  reason: string;
  ratio: number;
  category: WishlistCategory;
}> = [
  {
    keywords: ['coffee', 'tea', 'matcha', 'mug', 'ceramic', 'brew'],
    title: 'Artisan Stoneware Pour-Over & Mug Duo',
    reason: 'Tailored to slow winter morning rituals with a tactile matte ceramic finish.',
    ratio: 0.86,
    category: 'Artisan Food',
  },
  {
    keywords: ['book', 'read', 'mystery', 'folklore', 'journal', 'pen', 'stationery'],
    title: 'Clothbound Winter Mystery Anthology + Brass Bookmark',
    reason: 'Pairs cozy fireside reading with a heirloom-grade keepsake bookmark.',
    ratio: 0.72,
    category: 'Books & Culture',
  },
  {
    keywords: ['candle', 'cozy', 'wool', 'scarf', 'warm', 'hygge', 'cabin'],
    title: 'Cedarwood & Smoked Pine Beeswax Candle + Merino Socks',
    reason: 'Creates an effortless warm cabin atmosphere within a comfortable gift budget.',
    ratio: 0.78,
    category: 'Cozy & Warm',
  },
  {
    keywords: ['desk', 'tech', 'photo', 'camera', 'vinyl', 'music', 'design'],
    title: 'Walnut & Brushed Brass Desk Organizer Tray',
    reason: 'Elevates an everyday creative workspace without clutter or guesswork.',
    ratio: 0.9,
    category: 'Tech & Desk',
  },
  {
    keywords: ['chocolate', 'bake', 'pastry', 'spice', 'cocoa', 'food'],
    title: 'Single-Origin Winter Truffle & Spiced Cocoa Flight',
    reason: 'Small-batch seasonal tasting set that feels celebratory and easy to share.',
    ratio: 0.68,
    category: 'Artisan Food',
  },
  {
    keywords: ['wellness', 'spa', 'skincare', 'relax', 'calm', 'botanical'],
    title: 'Nordic Hinoki Bath Soak & Linen Eye Pillow',
    reason: 'Encourages restful winter evenings with clean botanical aromatics.',
    ratio: 0.8,
    category: 'Wellness',
  },
];

class MockAiService implements IAiAssistantService {
  async askGiftGenie(query: GiftGenieQuery): Promise<GiftGenieResponse> {
    const normalized = `${query.prompt} ${query.interests}`.toLowerCase();
    const budget = Math.max(15, query.budget || 50);

    const scored = CATALOG_TEMPLATES.map((tpl) => {
      const hits = tpl.keywords.filter((kw) => normalized.includes(kw)).length;
      const categoryBoost = query.category && query.category !== 'Any' && tpl.category === query.category ? 2 : 0;
      return { tpl, score: hits + categoryBoost };
    }).sort((a, b) => b.score - a.score);

    const topThree = scored.slice(0, 3).map(({ tpl, score }, index) => ({
      id: `genie-sug-${Date.now()}-${index}`,
      title: tpl.title,
      reason: tpl.reason,
      estimatedPrice: Math.max(12, Math.round(budget * tpl.ratio)),
      category: tpl.category,
      matchScore: Math.min(98, 84 + score * 4 - index * 2),
    }));

    const interestLabel = query.interests.trim() || 'thoughtful winter craft';
    return {
      replyText: `Simulated Gift Genie Preview (Mock AI): Based on a ~$${budget} budget and interest signals around "${interestLabel}", here are three curated mystery-safe ideas you can refine or save as inspiration.`,
      suggestions: topThree,
    };
  }

  async askAdminCopilot(
    question: string,
    context: { events: ExchangeEvent[]; participants: Participant[] },
  ): Promise<string> {
    const q = question.toLowerCase();
    const totalParticipants = context.participants.length;
    const pendingWishlist = context.participants.filter(
      (p) => p.registrationStatus !== 'verified' || p.wishlistCompletion < 60,
    );
    const avgWishlist = Math.round(
      context.participants.reduce((acc, p) => acc + p.wishlistCompletion, 0) /
        Math.max(1, totalParticipants),
    );
    const activeEvents = context.events.filter((e) => e.status === 'active').length;

    if (q.includes('wishlist') || q.includes('remind') || q.includes('pending')) {
      const names = pendingWishlist.map((p) => `${p.name} (${p.wishlistCompletion}%)`).join(', ');
      return `[Simulated Admin Insight · Mock AI] Across ${totalParticipants} tracked demo participants, average wishlist readiness is ${avgWishlist}%. ${pendingWishlist.length} participant(s) need a gentle reminder before the Wishlist Lock: ${names || 'none'}.`;
    }

    if (q.includes('match') || q.includes('draw') || q.includes('health')) {
      return `[Simulated Admin Insight · Mock AI] Currently ${activeEvents} event is live and ${context.events.length} total exchanges are configured. Simulated derangement constraints show 0 pairing conflicts, while secret pairings stay sealed off-client by architectural design.`;
    }

    if (q.includes('budget') || q.includes('deadline')) {
      const nextEvent = context.events[0];
      return `[Simulated Admin Insight · Mock AI] Primary event "${nextEvent?.name ?? 'Aurora Winter Exchange'}" carries a ${nextEvent?.giftBudget.currency ?? 'USD'} ${nextEvent?.giftBudget.min ?? 35}–${nextEvent?.giftBudget.max ?? 75} budget band with exchange deadline on Dec 24. Recommend sending a final wishlist nudge 48 hours prior.`;
    }

    return `[Simulated Admin Insight · Mock AI] Summary of North Pole Command Center: ${context.events.length} events configured, ${totalParticipants} mock participants monitored across global demo hubs, and ${avgWishlist}% mean wishlist completion. Ask about pending wishlists, matching readiness, or budget pacing for specific recommendations.`;
  }
}

export const aiService: IAiAssistantService = new MockAiService();
