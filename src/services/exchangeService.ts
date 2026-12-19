import {
  INITIAL_ADMIN_SETTINGS,
  INITIAL_ANONYMOUS_MESSAGES,
  INITIAL_MATCHING_CONFIG,
  INITIAL_MISSIONS,
  INITIAL_MYSTERY_STATE,
  INITIAL_PARTICIPANT_PROFILE,
  INITIAL_WISHLIST_ITEMS,
  MOCK_EVENTS,
  MOCK_PARTICIPANTS,
} from '@/data/mockData';
import {
  AdminSettingsState,
  AnonymousMessage,
  ExchangeEvent,
  MatchingRuleConfig,
  MissionStep,
  MysteryEnvelopeState,
  Participant,
  ParticipantProfile,
  WishlistItem,
} from '@/types';
import { clearLocalState, loadLocalState, saveLocalState } from '@/utils/storage';

const KEYS = [
  'events',
  'participants',
  'wishlist',
  'missions',
  'mystery_state',
  'messages',
  'matching_config',
  'admin_settings',
  'participant_profile',
];

/**
 * Modular data service ready for future AWS AppSync / API Gateway integration.
 * Uses localStorage persistence in Phase 1-2 so prototype interactions persist locally.
 */
export const exchangeService = {
  getEvents(): ExchangeEvent[] {
    return loadLocalState('events', MOCK_EVENTS);
  },
  saveEvents(events: ExchangeEvent[]): void {
    saveLocalState('events', events);
  },
  getParticipants(): Participant[] {
    return loadLocalState('participants', MOCK_PARTICIPANTS);
  },
  saveParticipants(participants: Participant[]): void {
    saveLocalState('participants', participants);
  },
  getWishlist(): WishlistItem[] {
    return loadLocalState('wishlist', INITIAL_WISHLIST_ITEMS);
  },
  saveWishlist(items: WishlistItem[]): void {
    saveLocalState('wishlist', items);
  },
  getMissions(): MissionStep[] {
    return loadLocalState('missions', INITIAL_MISSIONS);
  },
  saveMissions(missions: MissionStep[]): void {
    saveLocalState('missions', missions);
  },
  getMysteryState(): MysteryEnvelopeState {
    return loadLocalState('mystery_state', INITIAL_MYSTERY_STATE);
  },
  saveMysteryState(state: MysteryEnvelopeState): void {
    saveLocalState('mystery_state', state);
  },
  getMessages(): AnonymousMessage[] {
    return loadLocalState('messages', INITIAL_ANONYMOUS_MESSAGES);
  },
  saveMessages(messages: AnonymousMessage[]): void {
    saveLocalState('messages', messages);
  },
  getMatchingConfig(): MatchingRuleConfig {
    return loadLocalState('matching_config', INITIAL_MATCHING_CONFIG);
  },
  saveMatchingConfig(config: MatchingRuleConfig): void {
    saveLocalState('matching_config', config);
  },
  getAdminSettings(): AdminSettingsState {
    return loadLocalState('admin_settings', INITIAL_ADMIN_SETTINGS);
  },
  saveAdminSettings(settings: AdminSettingsState): void {
    saveLocalState('admin_settings', settings);
  },
  getParticipantProfile(): ParticipantProfile {
    return loadLocalState('participant_profile', INITIAL_PARTICIPANT_PROFILE);
  },
  saveParticipantProfile(profile: ParticipantProfile): void {
    saveLocalState('participant_profile', profile);
  },
  resetAllDemoData(): void {
    KEYS.forEach((k) => clearLocalState(k));
  },
};
