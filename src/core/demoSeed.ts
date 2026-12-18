import { generateValidDraw } from './solver';
import type { ExchangeGroup, ExclusionRule, Participant } from './types';

export const DEMO_GROUP_CODE = 'WINTER-24';
export const DEMO_ORGANIZER_KEY = 'demo-organizer-winter-24';

export function createDemoSeedGroup(): ExchangeGroup {
  const participants: Participant[] = [
    {
      id: 'p-maya',
      name: 'Maya Lin',
      city: 'Seattle, WA',
      token: 'ELF-MAYA',
      status: 'active',
      revealedAt: '2026-12-15T18:10:00.000Z',
      giftStatus: 'purchased',
      shippingNote: 'Leave package with apartment concierge (Unit 408).',
      wishlist: [
        {
          id: 'w-maya-1',
          title: 'Pour-Over Ceramic Dripper (Matte White)',
          estimatedPrice: 34,
          note: 'V60 size 02 preferred',
          priority: 'must-have',
        },
        {
          id: 'w-maya-2',
          title: 'Merino Wool Hiking Socks (Size M)',
          estimatedPrice: 26,
          note: 'Forest green or charcoal',
          priority: 'nice-to-have',
        },
      ],
    },
    {
      id: 'p-liam',
      name: "Liam O'Connor",
      city: 'Austin, TX',
      token: 'ELF-LIAM',
      status: 'active',
      revealedAt: '2026-12-16T09:30:00.000Z',
      giftStatus: 'pending',
      shippingNote: 'Front porch has a covered lockbox.',
      wishlist: [
        {
          id: 'w-liam-1',
          title: 'Small-Batch Smoked Chipotle Hot Sauce Trio',
          estimatedPrice: 32,
          note: 'Love medium-to-hot heat',
          priority: 'must-have',
        },
        {
          id: 'w-liam-2',
          title: 'Analog Kitchen Timer (Brushed Steel)',
          estimatedPrice: 28,
          priority: 'nice-to-have',
        },
      ],
    },
    {
      id: 'p-priya',
      name: 'Priya Nair',
      city: 'Toronto, ON',
      token: 'ELF-PRIYA',
      status: 'active',
      giftStatus: 'pending',
      shippingNote: 'Buzz #214 on delivery; no peanuts please.',
      wishlist: [
        {
          id: 'w-priya-1',
          title: 'Hardcover Architecture Sketchbook (A5)',
          estimatedPrice: 29,
          note: 'Dot-grid or blank heavy paper',
          priority: 'must-have',
        },
        {
          id: 'w-priya-2',
          title: 'Single-Origin Loose Leaf Earl Grey Tin',
          estimatedPrice: 24,
          priority: 'nice-to-have',
        },
      ],
    },
    {
      id: 'p-noah',
      name: 'Noah Brooks',
      city: 'Brooklyn, NY',
      token: 'ELF-NOAH',
      status: 'active',
      giftStatus: 'pending',
      shippingNote: 'Building mailroom inside vestibule.',
      wishlist: [
        {
          id: 'w-noah-1',
          title: 'Insulated Travel Tumbler (12 oz)',
          estimatedPrice: 35,
          note: 'Leakproof lid for subway commute',
          priority: 'must-have',
        },
        {
          id: 'w-noah-2',
          title: 'Sci-Fi Short Story Anthology',
          estimatedPrice: 22,
          priority: 'nice-to-have',
        },
      ],
    },
    {
      id: 'p-sofia',
      name: 'Sofia Alvarez',
      city: 'Chicago, IL',
      token: 'ELF-SOFIA',
      status: 'active',
      giftStatus: 'pending',
      shippingNote: 'Apt 3F — ring bell twice.',
      wishlist: [
        {
          id: 'w-sofia-1',
          title: 'Beeswax Taper Candle Set + Brass Holder',
          estimatedPrice: 38,
          priority: 'must-have',
        },
        {
          id: 'w-sofia-2',
          title: 'Italian Olive Oil Tin (500 ml)',
          estimatedPrice: 30,
          priority: 'nice-to-have',
        },
      ],
    },
    {
      id: 'p-ethan',
      name: 'Ethan Park',
      city: 'Denver, CO',
      token: 'ELF-ETHAN',
      status: 'active',
      giftStatus: 'pending',
      shippingNote: 'Side gate unlocked during weekdays.',
      wishlist: [
        {
          id: 'w-ethan-1',
          title: 'Compact Headlamp for Winter Trail Runs',
          estimatedPrice: 40,
          note: 'USB-C rechargeable preferred',
          priority: 'must-have',
        },
        {
          id: 'w-ethan-2',
          title: 'Dark Chocolate Espresso Beans',
          estimatedPrice: 18,
          priority: 'nice-to-have',
        },
      ],
    },
  ];

  const exclusions: ExclusionRule[] = [
    {
      id: 'ex-1',
      fromId: 'p-maya',
      toId: 'p-noah',
      bidirectional: true,
      reason: 'Partners',
    },
    {
      id: 'ex-2',
      fromId: 'p-priya',
      toId: 'p-sofia',
      bidirectional: true,
      reason: 'Former roommates',
    },
    {
      id: 'ex-3',
      fromId: 'p-liam',
      toId: 'p-ethan',
      bidirectional: false,
      reason: "Last year's match",
    },
  ];

  const draw = generateValidDraw(participants, exclusions);

  return {
    code: DEMO_GROUP_CODE,
    organizerKey: DEMO_ORGANIZER_KEY,
    name: 'Cross-City Friends 2026',
    budgetMin: 25,
    budgetMax: 50,
    currency: 'USD',
    exchangeDate: '2026-12-24',
    status: draw.ok ? 'drawn' : 'setup',
    drawnAt: draw.ok ? '2026-12-15T12:00:00.000Z' : undefined,
    participants,
    exclusions,
    assignments: draw.ok ? draw.assignments : [],
    repairLogs: [],
  };
}
