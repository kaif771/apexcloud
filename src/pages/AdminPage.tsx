import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  EyeOff,
  MapPin,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
  UserMinus,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { DEMO_GROUP_CODE } from '@/core/demoSeed';
import { analyzeFeasibility } from '@/core/solver';
import type { ExclusionRule, Participant, SanitizedExchangeGroup } from '@/core/types';
import { exchangeClient, IS_LIVE_AWS, saveOrganizerKey } from '@/services/exchangeClient';

export const AdminPage: React.FC = () => {
  const [group, setGroup] = useState<SanitizedExchangeGroup | null>(null);
  const [activeCode, setActiveCode] = useState<string>(DEMO_GROUP_CODE);
  const [availableCodes, setAvailableCodes] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  // Settings form state synced from loaded group
  const [nameInput, setNameInput] = useState('');
  const [budgetMinInput, setBudgetMinInput] = useState(25);
  const [budgetMaxInput, setBudgetMaxInput] = useState(50);
  const [currencyInput, setCurrencyInput] = useState('USD');
  const [exchangeDateInput, setExchangeDateInput] = useState('2026-12-24');

  // Add participant form
  const [newParticipantName, setNewParticipantName] = useState('');
  const [newParticipantCity, setNewParticipantCity] = useState('');

  // Add exclusion form
  const [ruleFromId, setRuleFromId] = useState('');
  const [ruleToId, setRuleToId] = useState('');
  const [ruleBidirectional, setRuleBidirectional] = useState(true);
  const [ruleReason, setRuleReason] = useState('');

  // Create new group modal/panel
  const [showNewGroupForm, setShowNewGroupForm] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupCode, setNewGroupCode] = useState('');
  const [newGroupBudgetMin, setNewGroupBudgetMin] = useState(25);
  const [newGroupBudgetMax, setNewGroupBudgetMax] = useState(50);
  const [newGroupCurrency, setNewGroupCurrency] = useState('USD');
  const [newGroupDate, setNewGroupDate] = useState('2026-12-24');

  // Load existing group by code (especially in AWS mode)
  const [lookupCode, setLookupCode] = useState('');
  const [lookupKey, setLookupKey] = useState('');

  const syncFormFromGroup = (loaded: SanitizedExchangeGroup) => {
    setNameInput(loaded.name);
    setBudgetMinInput(loaded.budgetMin);
    setBudgetMaxInput(loaded.budgetMax);
    setCurrencyInput(loaded.currency);
    setExchangeDateInput(loaded.exchangeDate);
    const active = loaded.participants.filter((p) => p.status === 'active');
    if (active.length >= 2) {
      setRuleFromId((prev) => (active.some((p) => p.id === prev) ? prev : active[0].id));
      setRuleToId((prev) => (active.some((p) => p.id === prev) ? prev : active[1].id));
    }
  };

  const loadGroup = useCallback(async (codeToLoad: string, orgKey?: string) => {
    setLoading(true);
    setError(null);
    try {
      const loaded = await exchangeClient.getOrganizerGroup(codeToLoad, orgKey);
      setGroup(loaded);
      setActiveCode(loaded.code);
      syncFormFromGroup(loaded);
      setAvailableCodes(exchangeClient.listLocalGroupCodes());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load group.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (IS_LIVE_AWS) {
      setLoading(false);
      setShowNewGroupForm(true);
    } else {
      void loadGroup(DEMO_GROUP_CODE);
    }
  }, [loadGroup]);

  const activeParticipants = useMemo(
    () => (group?.participants ?? []).filter((p) => p.status === 'active'),
    [group],
  );

  const feasibility = useMemo(() => {
    if (!group) return { feasible: false, activeCount: 0, issues: [] as string[] };
    const mapped: Participant[] = group.participants.map((p) => ({
      id: p.id,
      name: p.name,
      city: p.city,
      token: p.token,
      status: p.status,
      revealedAt: p.revealedAt,
      giftStatus: p.giftStatus,
      wishlist: [],
    }));
    return analyzeFeasibility(mapped, group.exclusions);
  }, [group]);

  const revealedCount = activeParticipants.filter((p) => Boolean(p.revealedAt)).length;
  const readyGiftsCount = activeParticipants.filter(
    (p) => p.giftStatus === 'purchased' || p.giftStatus === 'shipped',
  ).length;

  const participantNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of group?.participants ?? []) {
      map.set(p.id, p.name);
    }
    return map;
  }, [group]);

  const persistGroupChanges = async (
    nextParticipants: Array<{ id?: string; name: string; city: string; token?: string }>,
    nextExclusions: ExclusionRule[],
    successMessage: string,
  ) => {
    if (!group) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await exchangeClient.updateGroup(group.code, {
        name: nameInput,
        budgetMin: budgetMinInput,
        budgetMax: budgetMaxInput,
        currency: currencyInput,
        exchangeDate: exchangeDateInput,
        participants: nextParticipants,
        exclusions: nextExclusions,
      });
      setGroup(updated);
      syncFormFromGroup(updated);
      setNotice(successMessage);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update group.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!group) return;
    await persistGroupChanges(
      group.participants.map((p) => ({ id: p.id, name: p.name, city: p.city, token: p.token })),
      group.exclusions,
      'Group budget and details saved.',
    );
  };

  const handleAddParticipant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!group || !newParticipantName.trim()) return;
    const next = [
      ...group.participants.map((p) => ({
        id: p.id,
        name: p.name,
        city: p.city,
        token: p.token,
      })),
      {
        name: newParticipantName.trim(),
        city: newParticipantCity.trim() || 'Remote',
      },
    ];
    setNewParticipantName('');
    setNewParticipantCity('');
    await persistGroupChanges(next, group.exclusions, 'Participant added with a unique secret token.');
  };

  const handleRemoveParticipant = async (participantId: string) => {
    if (!group) return;
    const nextParticipants = group.participants
      .filter((p) => p.id !== participantId)
      .map((p) => ({ id: p.id, name: p.name, city: p.city, token: p.token }));
    const nextExclusions = group.exclusions.filter(
      (ex) => ex.fromId !== participantId && ex.toId !== participantId,
    );
    await persistGroupChanges(nextParticipants, nextExclusions, 'Participant removed.');
  };

  const handleAddExclusion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!group || !ruleFromId || !ruleToId) return;
    if (ruleFromId === ruleToId) {
      setError('Pick two different participants for an off-limits pair.');
      return;
    }
    const duplicate = group.exclusions.some(
      (ex) =>
        (ex.fromId === ruleFromId && ex.toId === ruleToId) ||
        (ex.bidirectional && ex.toId === ruleFromId && ex.fromId === ruleToId),
    );
    if (duplicate) {
      setError('That off-limits rule already exists.');
      return;
    }

    const newRule: ExclusionRule = {
      id: `ex-${Date.now().toString(36)}`,
      fromId: ruleFromId,
      toId: ruleToId,
      bidirectional: ruleBidirectional,
      reason: ruleReason.trim() || undefined,
    };
    setRuleReason('');
    await persistGroupChanges(
      group.participants.map((p) => ({ id: p.id, name: p.name, city: p.city, token: p.token })),
      [...group.exclusions, newRule],
      'Off-limits rule added.',
    );
  };

  const handleRemoveExclusion = async (ruleId: string) => {
    if (!group) return;
    await persistGroupChanges(
      group.participants.map((p) => ({ id: p.id, name: p.name, city: p.city, token: p.token })),
      group.exclusions.filter((ex) => ex.id !== ruleId),
      'Off-limits rule removed.',
    );
  };

  const handleRunDraw = async () => {
    if (!group) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await exchangeClient.runDraw(group.code);
      setGroup(updated);
      setNotice(
        `Valid draw sealed for ${updated.assignmentCount} participants! Share each person's secret reveal link — assignments remain hidden from you.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Draw failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleMarkDropout = async (participantId: string, participantName: string) => {
    if (!group) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const { group: updated, repairLog } = await exchangeClient.markDropout(
        group.code,
        participantId,
      );
      setGroup(updated);
      setNotice(repairLog.summary);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Could not repair draw after ${participantName} dropped out.`,
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await exchangeClient.createGroup({
        code: newGroupCode.trim() || undefined,
        name: newGroupName.trim() || 'Winter Gift Exchange',
        budgetMin: newGroupBudgetMin,
        budgetMax: newGroupBudgetMax,
        currency: newGroupCurrency,
        exchangeDate: newGroupDate,
        participants: [
          { name: 'Alex Rivera', city: 'San Francisco, CA' },
          { name: 'Jordan Lee', city: 'Boston, MA' },
          { name: 'Sam Patel', city: 'Atlanta, GA' },
          { name: 'Taylor Kim', city: 'Seattle, WA' },
        ],
      });
      setGroup(res.group);
      setActiveCode(res.group.code);
      syncFormFromGroup(res.group);
      setAvailableCodes(exchangeClient.listLocalGroupCodes());
      setShowNewGroupForm(false);
      setNewGroupName('');
      setNewGroupCode('');
      setNotice(
        `Created group ${res.group.code}. Save your Organizer Key: ${res.organizerKey}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create group.');
    } finally {
      setBusy(false);
    }
  };

  const handleLookupAwsGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupCode.trim()) return;
    if (lookupKey.trim()) {
      saveOrganizerKey(lookupCode.trim(), lookupKey.trim());
    }
    await loadGroup(lookupCode.trim(), lookupKey.trim() || undefined);
  };

  const handleResetDemo = () => {
    const reset = exchangeClient.resetDemoGroup();
    setGroup(reset);
    setActiveCode(reset.code);
    syncFormFromGroup(reset);
    setAvailableCodes(exchangeClient.listLocalGroupCodes());
    setError(null);
    setNotice('Reset demo group WINTER-24 with fresh valid assignments.');
  };

  const copyRevealLink = async (token: string) => {
    if (!group) return;
    const url = `${window.location.origin}/reveal?code=${encodeURIComponent(group.code)}&token=${encodeURIComponent(token)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedToken(token);
      setTimeout(() => setCopiedToken((curr) => (curr === token ? null : curr)), 2000);
    } catch {
      setNotice(`Reveal link: ${url}`);
    }
  };

  if (loading && !group) {
    return (
      <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-10 text-center text-sm text-[#475569]">
        Loading organizer workspace...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A]">
              Organizer Workspace
            </h1>
            {group && (
              <span className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-xs font-bold text-[#0F172A]">
                {group.code}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-[#475569]">
            Manage cities, block off-limits pairs, run a valid draw, and repair dropouts without
            spoilers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!IS_LIVE_AWS && availableCodes.length > 1 && (
            <select
              aria-label="Switch exchange group"
              value={activeCode}
              onChange={(e) => void loadGroup(e.target.value)}
              className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F172A]"
            >
              {availableCodes.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => setShowNewGroupForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New Group
          </button>

          {!IS_LIVE_AWS && (
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#475569] transition-colors hover:text-[#0F172A]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Demo
            </button>
          )}
        </div>
      </div>

      {/* Create New Group or Lookup Form */}
      {showNewGroupForm && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleCreateGroup}
            className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0F172A]">Create a New Exchange Group</h2>
              {group && (
                <button
                  type="button"
                  onClick={() => setShowNewGroupForm(false)}
                  className="text-xs font-semibold text-[#64748B] hover:text-[#0F172A]"
                >
                  Close
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#475569]">Group Name</label>
                <input
                  type="text"
                  required
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="e.g. College Crew 2026"
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569]">
                  Custom Code (optional)
                </label>
                <input
                  type="text"
                  value={newGroupCode}
                  onChange={(e) => setNewGroupCode(e.target.value)}
                  placeholder="e.g. CREW-26"
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm uppercase text-[#0F172A]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569]">
                  Budget Range ({newGroupCurrency})
                </label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    value={newGroupBudgetMin}
                    onChange={(e) => setNewGroupBudgetMin(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A]"
                  />
                  <span className="text-xs text-[#64748B]">to</span>
                  <input
                    type="number"
                    min={1}
                    value={newGroupBudgetMax}
                    onChange={(e) => setNewGroupBudgetMax(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-[#475569]">Currency</label>
                  <select
                    value={newGroupCurrency}
                    onChange={(e) => setNewGroupCurrency(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-sm text-[#0F172A]"
                  >
                    <option value="USD">USD</option>
                    <option value="CAD">CAD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569]">Ship By</label>
                  <input
                    type="date"
                    value={newGroupDate}
                    onChange={(e) => setNewGroupDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-sm text-[#0F172A]"
                  />
                </div>
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl bg-[#DC2626] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-50"
            >
              Create Group
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          {IS_LIVE_AWS && (
            <form
              onSubmit={handleLookupAwsGroup}
              className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm space-y-4"
            >
              <h2 className="text-base font-bold text-[#0F172A]">
                Open Existing AWS Group
              </h2>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#475569]">Group Code</label>
                  <input
                    type="text"
                    required
                    value={lookupCode}
                    onChange={(e) => setLookupCode(e.target.value)}
                    placeholder="e.g. CREW-26"
                    className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm uppercase text-[#0F172A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569]">
                    Organizer Key (optional if saved in browser)
                  </label>
                  <input
                    type="text"
                    value={lookupKey}
                    onChange={(e) => setLookupKey(e.target.value)}
                    placeholder="Saved automatically on creation"
                    className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
              >
                Load Group
              </button>
            </form>
          )}
        </div>
      )}

      {/* Alerts */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#B91C1C]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-[#047857]"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {group && (
        <>
          {/* Zero-Spoil Vault Banner */}
          <div className="flex flex-col gap-2 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-[#D97706]">
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold text-[#0F172A]">
                  Zero-Spoil Blind Vault Enabled
                </p>
                <p className="text-xs text-[#475569]">
                  Assignments are never returned to the organizer view — you can participate too
                  without seeing who drew whom.
                </p>
              </div>
            </div>
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                group.status === 'drawn'
                  ? 'border border-emerald-200 bg-emerald-50 text-[#059669]'
                  : 'border border-amber-200 bg-amber-50 text-[#D97706]'
              }`}
            >
              {group.status === 'drawn' ? 'Draw Sealed' : 'Setup Mode'}
            </span>
          </div>

          {/* Metrics Strip */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                Active Roster
              </p>
              <p className="mt-1.5 text-2xl font-extrabold text-[#0F172A]">
                {activeParticipants.length}{' '}
                <span className="text-sm font-medium text-[#475569]">
                  friends ({new Set(activeParticipants.map((p) => p.city)).size} cities)
                </span>
              </p>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                Envelopes &amp; Gifts
              </p>
              <p className="mt-1.5 text-2xl font-extrabold text-[#0F172A]">
                {group.status === 'drawn' ? `${revealedCount}/${activeParticipants.length}` : '0'}
                <span className="ml-1.5 text-sm font-medium text-[#475569]">
                  opened · {readyGiftsCount} gifts ready
                </span>
              </p>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                Off-Limits Feasibility
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                {feasibility.feasible ? (
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#059669]">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Valid draw guaranteed ({group.exclusions.length} rules)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#DC2626]">
                    <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                    Constraint conflict
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Main 2-Column Organizer Grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Column: Settings + Participants */}
            <div className="space-y-6 lg:col-span-7">
              {/* Group Settings */}
              <form
                onSubmit={handleSaveSettings}
                className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#0F172A]">
                    Exchange Details &amp; Budget
                  </h2>
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9] disabled:opacity-50"
                  >
                    Save Changes
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#475569]">Group Name</label>
                    <input
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:bg-[#FFFFFF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#475569]">
                      Budget ({currencyInput})
                    </label>
                    <div className="mt-1 flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        value={budgetMinInput}
                        onChange={(e) => setBudgetMinInput(Number(e.target.value))}
                        className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A]"
                      />
                      <span className="text-xs text-[#64748B]">–</span>
                      <input
                        type="number"
                        min={1}
                        value={budgetMaxInput}
                        onChange={(e) => setBudgetMaxInput(Number(e.target.value))}
                        className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A]"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-[#475569]">Currency</label>
                      <select
                        value={currencyInput}
                        onChange={(e) => setCurrencyInput(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-sm text-[#0F172A]"
                      >
                        <option value="USD">USD</option>
                        <option value="CAD">CAD</option>
                        <option value="EUR">EUR</option>
                        <option value="GBP">GBP</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#475569]">Ship By</label>
                      <input
                        type="date"
                        value={exchangeDateInput}
                        onChange={(e) => setExchangeDateInput(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-sm text-[#0F172A]"
                      />
                    </div>
                  </div>
                </div>
              </form>

              {/* Participants Roster */}
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />
                    <h2 className="text-base font-bold text-[#0F172A]">
                      Participants &amp; Private Reveal Links
                    </h2>
                  </div>
                  <span className="text-xs font-medium text-[#64748B]">
                    {group.participants.length} total
                  </span>
                </div>

                {/* Add Participant */}
                <form
                  onSubmit={handleAddParticipant}
                  className="mt-4 flex flex-col gap-2 sm:flex-row"
                >
                  <input
                    type="text"
                    value={newParticipantName}
                    onChange={(e) => setNewParticipantName(e.target.value)}
                    placeholder="Friend's name"
                    className="flex-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
                  />
                  <input
                    type="text"
                    value={newParticipantCity}
                    onChange={(e) => setNewParticipantCity(e.target.value)}
                    placeholder="City (e.g. Portland, OR)"
                    className="flex-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
                  />
                  <button
                    type="submit"
                    disabled={busy || !newParticipantName.trim()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E293B] disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add
                  </button>
                </form>

                {/* Participant List */}
                <ul className="mt-5 divide-y divide-[#E2E8F0]">
                  {group.participants.map((p) => {
                    const isDropped = p.status === 'dropped';
                    return (
                      <li
                        key={p.id}
                        className={`flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center ${
                          isDropped ? 'opacity-60' : ''
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-sm font-bold text-[#0F172A] ${
                                isDropped ? 'line-through' : ''
                              }`}
                            >
                              {p.name}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-md bg-[#F8FAFC] px-2 py-0.5 text-xs text-[#475569] border border-[#E2E8F0]">
                              <MapPin className="h-3 w-3 text-[#64748B]" aria-hidden="true" />
                              {p.city || 'Remote'}
                            </span>

                            {isDropped ? (
                              <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-[#DC2626] border border-red-200">
                                Dropped Out
                              </span>
                            ) : group.status === 'drawn' ? (
                              p.hasUpdatedMatch ? (
                                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-[#D97706] border border-amber-200">
                                  Envelope Updated
                                </span>
                              ) : p.revealedAt ? (
                                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-[#059669] border border-emerald-200">
                                  Opened
                                </span>
                              ) : (
                                <span className="rounded-full bg-[#F8FAFC] px-2.5 py-0.5 text-xs font-semibold text-[#475569] border border-[#E2E8F0]">
                                  Sealed
                                </span>
                              )
                            ) : null}
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                            <span>
                              Token:{' '}
                              <code className="rounded bg-[#F1F5F9] px-1.5 py-0.5 font-semibold text-[#0F172A]">
                                {p.token}
                              </code>
                            </span>
                            <span>·</span>
                            <span>{p.wishlistCount} wishlist items</span>
                            {group.status === 'drawn' && !isDropped && (
                              <>
                                <span>·</span>
                                <span className="capitalize">Gift: {p.giftStatus}</span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {!isDropped && (
                            <>
                              <button
                                type="button"
                                onClick={() => void copyRevealLink(p.token)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                              >
                                {copiedToken === p.token ? (
                                  <>
                                    <Check className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                    Copy Link
                                  </>
                                )}
                              </button>

                              <Link
                                to={`/reveal?code=${encodeURIComponent(group.code)}&token=${encodeURIComponent(p.token)}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold text-[#059669] hover:bg-emerald-50"
                              >
                                Open
                                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                              </Link>
                            </>
                          )}

                          {group.status === 'setup' && !isDropped && (
                            <button
                              type="button"
                              onClick={() => void handleRemoveParticipant(p.id)}
                              disabled={busy}
                              aria-label={`Remove ${p.name}`}
                              className="inline-flex items-center rounded-lg border border-[#E2E8F0] p-1.5 text-[#64748B] hover:border-red-200 hover:bg-red-50 hover:text-[#DC2626]"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}

                          {group.status === 'drawn' && !isDropped && (
                            <button
                              type="button"
                              onClick={() => void handleMarkDropout(p.id, p.name)}
                              disabled={busy}
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-[#D97706] hover:bg-amber-100 disabled:opacity-40"
                            >
                              <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
                              Dropout
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>

            {/* Right Column: Off-Limits Pairs + Draw & Dropout Repair */}
            <div className="space-y-6 lg:col-span-5">
              {/* Off-Limits Rules */}
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ArrowLeftRight className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
                    <h2 className="text-base font-bold text-[#0F172A]">Off-Limits Pairs</h2>
                  </div>
                  <span className="text-xs font-medium text-[#64748B]">
                    {group.exclusions.length} rules
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#475569]">
                  Block partners, households, or previous-year matches from drawing one another.
                </p>

                <form onSubmit={handleAddExclusion} className="mt-4 space-y-2.5">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <select
                      aria-label="First participant"
                      value={ruleFromId}
                      onChange={(e) => setRuleFromId(e.target.value)}
                      className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#0F172A]"
                    >
                      {activeParticipants.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Second participant"
                      value={ruleToId}
                      onChange={(e) => setRuleToId(e.target.value)}
                      className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#0F172A]"
                    >
                      {activeParticipants.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Direction"
                      value={ruleBidirectional ? 'both' : 'one'}
                      onChange={(e) => setRuleBidirectional(e.target.value === 'both')}
                      className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#0F172A]"
                    >
                      <option value="both">↔ Mutual (neither draws the other)</option>
                      <option value="one">→ One-way (first cannot draw second)</option>
                    </select>
                    <input
                      type="text"
                      value={ruleReason}
                      onChange={(e) => setRuleReason(e.target.value)}
                      placeholder="Reason (e.g. Partners)"
                      className="min-w-0 flex-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A] placeholder:text-[#94A3B8]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={busy || activeParticipants.length < 2}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9] disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add Off-Limits Rule
                  </button>
                </form>

                {/* Feasibility Callout */}
                {!feasibility.feasible && (
                  <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#B91C1C]">
                    {feasibility.issues[0]}
                  </div>
                )}

                {/* Rules List */}
                <ul className="mt-4 space-y-2">
                  {group.exclusions.length === 0 ? (
                    <li className="rounded-xl border border-dashed border-[#E2E8F0] p-3 text-center text-xs text-[#64748B]">
                      No pair exclusions added yet (self-matches are always blocked).
                    </li>
                  ) : (
                    group.exclusions.map((rule) => (
                      <li
                        key={rule.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-[#0F172A]">
                            {participantNameMap.get(rule.fromId) ?? rule.fromId}
                          </span>{' '}
                          <span className="text-[#DC2626] font-bold">
                            {rule.bidirectional ? '↔' : '→'}
                          </span>{' '}
                          <span className="font-semibold text-[#0F172A]">
                            {participantNameMap.get(rule.toId) ?? rule.toId}
                          </span>
                          {rule.reason && (
                            <span className="ml-1.5 text-[#64748B]">({rule.reason})</span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleRemoveExclusion(rule.id)}
                          disabled={busy}
                          aria-label="Delete exclusion rule"
                          className="rounded p-1 text-[#64748B] hover:bg-red-50 hover:text-[#DC2626]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              </div>

              {/* Draw Controls & Zero-Spoil Repair Log */}
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm space-y-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />
                  <h2 className="text-base font-bold text-[#0F172A]">
                    Draw Engine &amp; Dropout Repair
                  </h2>
                </div>

                <p className="text-xs leading-relaxed text-[#475569]">
                  {group.status === 'drawn'
                    ? 'Draw is live and sealed. If someone drops out late, click "Dropout" next to their name to bridge or minimally swap their links without revealing any matches.'
                    : 'Run the constraint-satisfying solver to seal private matches for every active participant.'}
                </p>

                <button
                  type="button"
                  onClick={() => void handleRunDraw()}
                  disabled={busy || !feasibility.feasible}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  {group.status === 'drawn' ? 'Re-Run Fresh Valid Draw' : 'Run Valid Draw Now'}
                </button>

                {/* Zero-Spoil Repair Logs */}
                {group.repairLogs.length > 0 && (
                  <div className="space-y-2.5 pt-2 border-t border-[#E2E8F0]">
                    <p className="text-xs font-bold uppercase tracking-wide text-[#475569]">
                      Zero-Spoil Dropout Repair Log
                    </p>
                    {group.repairLogs.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#0F172A]">
                            Dropout: {log.droppedParticipantName}
                          </span>
                          <span className="rounded-full bg-[#FFFFFF] px-2 py-0.5 text-[11px] font-semibold text-[#D97706] border border-amber-200">
                            {log.strategy === 'direct-bridge'
                              ? 'Direct Bridge (1 edge)'
                              : 'Minimal Swap'}
                          </span>
                        </div>
                        <p className="leading-relaxed text-[#475569]">{log.summary}</p>
                        <div className="flex flex-wrap gap-3 pt-1 text-[11px] font-semibold text-[#0F172A]">
                          <span className="text-[#D97706]">
                            {log.affectedCount} refreshed
                          </span>
                          <span className="text-[#059669]">
                            {log.preservedCount} untouched
                          </span>
                          <span className="text-[#475569]">0 exposed</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
