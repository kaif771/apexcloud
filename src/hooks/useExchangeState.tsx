import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import {
  INITIAL_ADMIN_SETTINGS,
  INITIAL_ANONYMOUS_MESSAGES,
  INITIAL_MATCHING_CONFIG,
  INITIAL_MISSIONS,
  INITIAL_MYSTERY_STATE,
  INITIAL_PARTICIPANT_PROFILE,
  INITIAL_WISHLIST_ITEMS,
  MOCK_ADMIN_ACTIVITY,
  MOCK_DEADLINES,
  MOCK_EVENTS,
  MOCK_NOTIFICATIONS,
  MOCK_PARTICIPANTS,
  MOCK_RECIPIENT_PROFILE,
} from '@/data/mockData';
import { exchangeService } from '@/services/exchangeService';
import {
  AdminActivityItem,
  AdminSettingsState,
  AnonymousMessage,
  AppNotification,
  DeadlineItem,
  ExchangeEvent,
  MatchingRuleConfig,
  MissionStep,
  MockRecipientProfile,
  MysteryEnvelopeState,
  Participant,
  ParticipantProfile,
  WishlistItem,
} from '@/types';
import { createGiftIllustrationDataUri } from '@/utils/formatters';

interface WishlistInput {
  title: string;
  description: string;
  productUrl?: string;
  estimatedPrice: number;
  category: WishlistItem['category'];
  priority: WishlistItem['priority'];
  notes?: string;
}

interface EventInput {
  name: string;
  tagline: string;
  minBudget: number;
  maxBudget: number;
  currency: string;
  exchangeDeadline: string;
  registrationDeadline: string;
  regionLabel: string;
  status: ExchangeEvent['status'];
  code?: string;
}

interface ExchangeStateContextValue {
  events: ExchangeEvent[];
  participants: Participant[];
  wishlist: WishlistItem[];
  missions: MissionStep[];
  mysteryState: MysteryEnvelopeState;
  recipientProfile: MockRecipientProfile;
  messages: AnonymousMessage[];
  notifications: AppNotification[];
  deadlines: DeadlineItem[];
  matchingConfig: MatchingRuleConfig;
  adminActivity: AdminActivityItem[];
  adminSettings: AdminSettingsState;
  profile: ParticipantProfile;
  giftPrepProgress: number;
  setGiftPrepProgress: (progress: number) => void;
  addWishlistItem: (input: WishlistInput) => void;
  updateWishlistItem: (id: string, input: WishlistInput) => void;
  removeWishlistItem: (id: string) => void;
  sendAnonymousMessage: (channel: AnonymousMessage['channel'], content: string) => void;
  clearChannelMessages: (channel: AnonymousMessage['channel']) => void;
  markNotificationsRead: () => void;
  openMysteryEnvelope: () => void;
  discoverClue: (clueId: string) => void;
  askDetectiveQuestion: (question: string) => void;
  solveGrandRevealPuzzle: () => void;
  completeMission: (missionId: string) => void;
  skipMission: (missionId: string) => void;
  createEvent: (input: EventInput) => ExchangeEvent;
  updateEvent: (id: string, input: EventInput) => void;
  removeParticipant: (id: string) => void;
  updateMatchingConfig: (patch: Partial<MatchingRuleConfig>) => void;
  addRestrictedPair: (personA: string, personB: string, reason: string) => void;
  removeRestrictedPair: (pairId: string) => void;
  runMockMatchingValidation: () => void;
  updateAdminSettings: (patch: Partial<AdminSettingsState>) => void;
  updateProfile: (patch: Partial<ParticipantProfile>) => void;
  resetDemoWorkspace: () => void;
}

const ExchangeStateContext = createContext<ExchangeStateContextValue | undefined>(undefined);

const DETECTIVE_REPLIES = [
  'Mock Reply from Silver Pine: I love matte warm stoneware and understated brass details!',
  'Mock Reply from Silver Pine: Cedarwood, pine, and subtle bergamot are my favorite winter scents.',
  'Mock Reply from Silver Pine: Cozy hardcover books and small-batch chocolate always brighten snowy nights.',
];

export const ExchangeStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [events, setEvents] = useState<ExchangeEvent[]>(() => exchangeService.getEvents());
  const [participants, setParticipants] = useState<Participant[]>(() =>
    exchangeService.getParticipants(),
  );
  const [wishlist, setWishlist] = useState<WishlistItem[]>(() => exchangeService.getWishlist());
  const [missions, setMissions] = useState<MissionStep[]>(() => exchangeService.getMissions());
  const [mysteryState, setMysteryState] = useState<MysteryEnvelopeState>(() =>
    exchangeService.getMysteryState(),
  );
  const [messages, setMessages] = useState<AnonymousMessage[]>(() =>
    exchangeService.getMessages(),
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(MOCK_NOTIFICATIONS);
  const [matchingConfig, setMatchingConfig] = useState<MatchingRuleConfig>(() =>
    exchangeService.getMatchingConfig(),
  );
  const [adminActivity, setAdminActivity] = useState<AdminActivityItem[]>(MOCK_ADMIN_ACTIVITY);
  const [adminSettings, setAdminSettings] = useState<AdminSettingsState>(() =>
    exchangeService.getAdminSettings(),
  );
  const [profile, setProfile] = useState<ParticipantProfile>(() =>
    exchangeService.getParticipantProfile(),
  );
  const [giftPrepProgress, setGiftPrepProgress] = useState<number>(65);

  const addWishlistItem = useCallback((input: WishlistInput) => {
    const newItem: WishlistItem = {
      id: `wish-${Date.now()}`,
      title: input.title.trim(),
      description: input.description.trim(),
      productUrl: input.productUrl?.trim() || undefined,
      estimatedPrice: Number(input.estimatedPrice) || 25,
      currency: 'USD',
      category: input.category,
      priority: input.priority,
      notes: input.notes?.trim() || undefined,
      imageUrl: createGiftIllustrationDataUri(input.title, '#D8B76A', '#B83A45'),
    };
    setWishlist((prev) => {
      const next = [newItem, ...prev];
      exchangeService.saveWishlist(next);
      return next;
    });
  }, []);

  const updateWishlistItem = useCallback((id: string, input: WishlistInput) => {
    setWishlist((prev) => {
      const next = prev.map((item) =>
        item.id === id
          ? {
              ...item,
              title: input.title.trim(),
              description: input.description.trim(),
              productUrl: input.productUrl?.trim() || undefined,
              estimatedPrice: Number(input.estimatedPrice) || item.estimatedPrice,
              category: input.category,
              priority: input.priority,
              notes: input.notes?.trim() || undefined,
            }
          : item,
      );
      exchangeService.saveWishlist(next);
      return next;
    });
  }, []);

  const removeWishlistItem = useCallback((id: string) => {
    setWishlist((prev) => {
      const next = prev.filter((item) => item.id !== id);
      exchangeService.saveWishlist(next);
      return next;
    });
  }, []);

  const advanceMissionChain = useCallback((missionId: string, status: 'completed' | 'skipped') => {
    setMissions((prev) => {
      const idx = prev.findIndex((m) => m.id === missionId);
      if (idx === -1) return prev;
      const next = prev.map((m, i) => {
        if (m.id === missionId) {
          return { ...m, status };
        }
        if (i === idx + 1 && m.status === 'locked') {
          return { ...m, status: 'unlocked' as const };
        }
        return m;
      });
      exchangeService.saveMissions(next);
      return next;
    });
  }, []);

  const completeMission = useCallback(
    (missionId: string) => {
      advanceMissionChain(missionId, 'completed');
    },
    [advanceMissionChain],
  );

  const skipMission = useCallback(
    (missionId: string) => {
      advanceMissionChain(missionId, 'skipped');
    },
    [advanceMissionChain],
  );

  const openMysteryEnvelope = useCallback(() => {
    setMysteryState((prev) => {
      if (prev.envelopeOpened) return prev;
      const next: MysteryEnvelopeState = { ...prev, envelopeOpened: true };
      exchangeService.saveMysteryState(next);
      return next;
    });
  }, []);

  const discoverClue = useCallback(
    (clueId: string) => {
      setMysteryState((prev) => {
        if (prev.discoveredClueIds.includes(clueId)) return prev;
        const discoveredClueIds = [...prev.discoveredClueIds, clueId];
        const unlockedClues = prev.recipientClues.map((c) =>
          c.id === clueId ? { ...c, unlocked: true } : c,
        );
        const next: MysteryEnvelopeState = {
          ...prev,
          discoveredClueIds,
          cluesUnlockedCount: Math.min(prev.totalClues, discoveredClueIds.length + 1),
          recipientClues: unlockedClues,
        };
        exchangeService.saveMysteryState(next);
        if (discoveredClueIds.length >= 2) {
          advanceMissionChain('msn-01', 'completed');
        }
        return next;
      });
    },
    [advanceMissionChain],
  );

  const askDetectiveQuestion = useCallback(
    (question: string) => {
      const trimmed = question.trim();
      if (!trimmed) return;
      setMysteryState((prev) => {
        const answer = DETECTIVE_REPLIES[prev.detectiveQuestions.length % DETECTIVE_REPLIES.length];
        const next: MysteryEnvelopeState = {
          ...prev,
          detectiveQuestions: [
            {
              id: `dq-${Date.now()}`,
              question: trimmed,
              answer,
              askedAt: 'Just now',
            },
            ...prev.detectiveQuestions,
          ],
        };
        exchangeService.saveMysteryState(next);
        return next;
      });
      advanceMissionChain('msn-02', 'completed');
    },
    [advanceMissionChain],
  );

  const solveGrandRevealPuzzle = useCallback(() => {
    setMysteryState((prev) => {
      const updatedClues = prev.recipientClues.map((c) => ({ ...c, unlocked: true }));
      const next: MysteryEnvelopeState = {
        ...prev,
        puzzleSolved: true,
        cluesUnlockedCount: prev.totalClues,
        recipientClues: updatedClues,
      };
      exchangeService.saveMysteryState(next);
      return next;
    });
    advanceMissionChain('msn-04', 'completed');
  }, [advanceMissionChain]);

  const sendAnonymousMessage = useCallback(
    (channel: AnonymousMessage['channel'], content: string) => {
      const trimmed = content.trim();
      if (!trimmed) return;

      const outgoing: AnonymousMessage = {
        id: `msg-${Date.now()}`,
        channel,
        senderAlias:
          channel === 'to-my-recipient'
            ? 'Your Secret Santa (You)'
            : `You (${profile.codename})`,
        isOwnMessage: true,
        content: trimmed,
        timestamp: 'Just now',
      };

      setMessages((prev) => {
        const next = [...prev, outgoing];
        exchangeService.saveMessages(next);
        return next;
      });
    },
    [profile.codename],
  );

  const clearChannelMessages = useCallback((channel: AnonymousMessage['channel']) => {
    setMessages((prev) => {
      const next = prev.filter((m) => m.channel !== channel);
      exchangeService.saveMessages(next);
      return next;
    });
  }, []);

  const markNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }, []);

  const createEvent = useCallback((input: EventInput): ExchangeEvent => {
    const fallbackCode =
      input.name
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '-')
        .slice(0, 10) || 'SANTA-26';

    const created: ExchangeEvent = {
      id: `evt-${Date.now()}`,
      name: input.name.trim(),
      code: (input.code?.trim() || `${fallbackCode}-26`).toUpperCase(),
      tagline: input.tagline.trim() || 'Curated winter mystery gift exchange',
      status: input.status,
      participantCount: 1,
      wishlistCompletionRate: 0,
      missionCompletionRate: 0,
      giftBudget: {
        min: input.minBudget,
        max: input.maxBudget,
        currency: input.currency || 'USD',
      },
      exchangeDeadline: input.exchangeDeadline,
      registrationDeadline: input.registrationDeadline,
      matchingDate: input.registrationDeadline,
      organizerName: 'Clara Vance',
      regionLabel: input.regionLabel.trim() || 'Global (Mock)',
      healthScore: 100,
    };

    setEvents((prev) => {
      const next = [created, ...prev];
      exchangeService.saveEvents(next);
      return next;
    });

    setAdminActivity((prev) => [
      {
        id: `act-${Date.now()}`,
        actor: 'Clara Vance (Admin)',
        action: 'created new gift exchange event',
        target: created.name,
        timestamp: 'Just now',
        severity: 'success',
      },
      ...prev,
    ]);

    return created;
  }, []);

  const updateEvent = useCallback((id: string, input: EventInput) => {
    setEvents((prev) => {
      const next = prev.map((evt) =>
        evt.id === id
          ? {
              ...evt,
              name: input.name.trim(),
              tagline: input.tagline.trim(),
              code: (input.code?.trim() || evt.code).toUpperCase(),
              status: input.status,
              giftBudget: {
                min: input.minBudget,
                max: input.maxBudget,
                currency: input.currency || evt.giftBudget.currency,
              },
              exchangeDeadline: input.exchangeDeadline,
              registrationDeadline: input.registrationDeadline,
              regionLabel: input.regionLabel.trim() || evt.regionLabel,
            }
          : evt,
      );
      exchangeService.saveEvents(next);
      return next;
    });
  }, []);

  const removeParticipant = useCallback((id: string) => {
    setParticipants((prev) => {
      const removed = prev.find((p) => p.id === id);
      const next = prev.filter((p) => p.id !== id);
      exchangeService.saveParticipants(next);
      if (removed) {
        setAdminActivity((act) => [
          {
            id: `act-${Date.now()}`,
            actor: 'Clara Vance (Admin)',
            action: 'removed participant from demo roster',
            target: removed.name,
            timestamp: 'Just now',
            severity: 'warning',
          },
          ...act,
        ]);
      }
      return next;
    });
  }, []);

  const updateMatchingConfig = useCallback((patch: Partial<MatchingRuleConfig>) => {
    setMatchingConfig((prev) => {
      const next = { ...prev, ...patch };
      exchangeService.saveMatchingConfig(next);
      return next;
    });
  }, []);

  const addRestrictedPair = useCallback((personA: string, personB: string, reason: string) => {
    if (!personA.trim() || !personB.trim() || personA === personB) return;
    setMatchingConfig((prev) => {
      const next: MatchingRuleConfig = {
        ...prev,
        restrictedPairs: [
          ...prev.restrictedPairs,
          {
            id: `pair-${Date.now()}`,
            personA: personA.trim(),
            personB: personB.trim(),
            reason: reason.trim() || 'Organizer exclusion',
          },
        ],
      };
      exchangeService.saveMatchingConfig(next);
      return next;
    });
  }, []);

  const removeRestrictedPair = useCallback((pairId: string) => {
    setMatchingConfig((prev) => {
      const next: MatchingRuleConfig = {
        ...prev,
        restrictedPairs: prev.restrictedPairs.filter((p) => p.id !== pairId),
      };
      exchangeService.saveMatchingConfig(next);
      return next;
    });
  }, []);

  const runMockMatchingValidation = useCallback(() => {
    setMatchingConfig((prev) => {
      const next: MatchingRuleConfig = {
        ...prev,
        drawStatus: 'ready',
        lastValidatedAt: `${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC (Simulated)`,
        validationNotes: [
          `Simulated graph check passed for ${participants.length} demo participants (0 self-matches).`,
          `${prev.restrictedPairs.length} restricted pair exclusion(s) verified in mock check.`,
          prev.preventSameHousehold
            ? 'Household exclusion rule verified (mock constraint check).'
            : 'Household exclusion rule disabled by organizer.',
          'Actual match pairs are NOT generated or stored on the client — reserved for AWS backend.',
        ],
      };
      exchangeService.saveMatchingConfig(next);
      return next;
    });

    setAdminActivity((prev) => [
      {
        id: `act-${Date.now()}`,
        actor: 'Matching Validator (Mock)',
        action: 'completed pre-draw rule validation',
        target: 'Aurora Winter Exchange 2026',
        timestamp: 'Just now',
        severity: 'success',
      },
      ...prev,
    ]);
  }, [participants.length]);

  const updateAdminSettings = useCallback((patch: Partial<AdminSettingsState>) => {
    setAdminSettings((prev) => {
      const next = { ...prev, ...patch };
      exchangeService.saveAdminSettings(next);
      return next;
    });
  }, []);

  const updateProfile = useCallback((patch: Partial<ParticipantProfile>) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      exchangeService.saveParticipantProfile(next);
      return next;
    });
  }, []);

  const resetDemoWorkspace = useCallback(() => {
    exchangeService.resetAllDemoData();
    setEvents(MOCK_EVENTS);
    setParticipants(MOCK_PARTICIPANTS);
    setWishlist(INITIAL_WISHLIST_ITEMS);
    setMissions(INITIAL_MISSIONS);
    setMysteryState(INITIAL_MYSTERY_STATE);
    setMessages(INITIAL_ANONYMOUS_MESSAGES);
    setMatchingConfig(INITIAL_MATCHING_CONFIG);
    setAdminSettings(INITIAL_ADMIN_SETTINGS);
    setProfile(INITIAL_PARTICIPANT_PROFILE);
    setAdminActivity(MOCK_ADMIN_ACTIVITY);
    setGiftPrepProgress(65);
  }, []);

  const value = useMemo<ExchangeStateContextValue>(
    () => ({
      events,
      participants,
      wishlist,
      missions,
      mysteryState,
      recipientProfile: MOCK_RECIPIENT_PROFILE,
      messages,
      notifications,
      deadlines: MOCK_DEADLINES,
      matchingConfig,
      adminActivity,
      adminSettings,
      profile,
      giftPrepProgress,
      setGiftPrepProgress,
      addWishlistItem,
      updateWishlistItem,
      removeWishlistItem,
      sendAnonymousMessage,
      clearChannelMessages,
      markNotificationsRead,
      openMysteryEnvelope,
      discoverClue,
      askDetectiveQuestion,
      solveGrandRevealPuzzle,
      completeMission,
      skipMission,
      createEvent,
      updateEvent,
      removeParticipant,
      updateMatchingConfig,
      addRestrictedPair,
      removeRestrictedPair,
      runMockMatchingValidation,
      updateAdminSettings,
      updateProfile,
      resetDemoWorkspace,
    }),
    [
      events,
      participants,
      wishlist,
      missions,
      mysteryState,
      messages,
      notifications,
      matchingConfig,
      adminActivity,
      adminSettings,
      profile,
      giftPrepProgress,
      addWishlistItem,
      updateWishlistItem,
      removeWishlistItem,
      sendAnonymousMessage,
      clearChannelMessages,
      markNotificationsRead,
      openMysteryEnvelope,
      discoverClue,
      askDetectiveQuestion,
      solveGrandRevealPuzzle,
      completeMission,
      skipMission,
      createEvent,
      updateEvent,
      removeParticipant,
      updateMatchingConfig,
      addRestrictedPair,
      removeRestrictedPair,
      runMockMatchingValidation,
      updateAdminSettings,
      updateProfile,
      resetDemoWorkspace,
    ],
  );

  return (
    <ExchangeStateContext.Provider value={value}>{children}</ExchangeStateContext.Provider>
  );
};

export function useExchangeState(): ExchangeStateContextValue {
  const ctx = useContext(ExchangeStateContext);
  if (!ctx) {
    throw new Error('useExchangeState must be used inside ExchangeStateProvider');
  }
  return ctx;
}
