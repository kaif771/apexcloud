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
  Gift,
  MapPin,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings2,
  ShieldAlert,
  Sparkles,
  Trash2,
  UserMinus,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ChristmasCard } from '@/components/common/ChristmasCard';
import { EmptyState } from '@/components/common/EmptyState';
import { FestiveButton } from '@/components/common/FestiveButton';
import { LoadingState } from '@/components/common/LoadingState';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { WinterPanel } from '@/components/common/WinterPanel';
import { DEMO_GROUP_CODE } from '@/core/demoSeed';
import { analyzeFeasibility } from '@/core/solver';
import type {
  ExclusionRule,
  IssuedParticipantToken,
  Participant,
  SanitizedExchangeGroup,
} from '@/core/types';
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
  const [copiedInvite, setCopiedInvite] = useState(false);
  // One-time reveal tokens held ONLY in memory immediately after creation/add.
  // Never returned by GET /groups/:code so organizers cannot spy on participants.
  const [issuedTokensMap, setIssuedTokensMap] = useState<Record<string, IssuedParticipantToken>>({});

  const [nameInput, setNameInput] = useState('');
  const [budgetMinInput, setBudgetMinInput] = useState(25);
  const [budgetMaxInput, setBudgetMaxInput] = useState(50);
  const [currencyInput, setCurrencyInput] = useState('USD');
  const [exchangeDateInput, setExchangeDateInput] = useState('2026-12-24');

  const [newParticipantName, setNewParticipantName] = useState('');
  const [newParticipantCity, setNewParticipantCity] = useState('');

  const [ruleFromId, setRuleFromId] = useState('');
  const [ruleToId, setRuleToId] = useState('');
  const [ruleBidirectional, setRuleBidirectional] = useState(true);
  const [ruleReason, setRuleReason] = useState('');

  const [showNewGroupForm, setShowNewGroupForm] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupCode, setNewGroupCode] = useState('');
  const [newGroupBudgetMin, setNewGroupBudgetMin] = useState(25);
  const [newGroupBudgetMax, setNewGroupBudgetMax] = useState(50);
  const [newGroupCurrency, setNewGroupCurrency] = useState('USD');
  const [newGroupDate, setNewGroupDate] = useState('2026-12-24');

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
      token: '',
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
    nextParticipants: Array<{ id?: string; name: string; city: string }>,
    nextExclusions: ExclusionRule[],
    successMessage: string,
  ) => {
    if (!group) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await exchangeClient.updateGroup(group.code, {
        name: nameInput,
        budgetMin: budgetMinInput,
        budgetMax: budgetMaxInput,
        currency: currencyInput,
        exchangeDate: exchangeDateInput,
        participants: nextParticipants,
        exclusions: nextExclusions,
      });
      setGroup(res.group);
      syncFormFromGroup(res.group);
      if (res.issuedTokens.length > 0) {
        setIssuedTokensMap((prev) => {
          const next = { ...prev };
          for (const item of res.issuedTokens) {
            next[item.participantId] = item;
          }
          return next;
        });
      }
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
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const payload =
        group.status === 'drawn'
          ? { name: nameInput, exchangeDate: exchangeDateInput }
          : {
              name: nameInput,
              budgetMin: budgetMinInput,
              budgetMax: budgetMaxInput,
              currency: currencyInput,
              exchangeDate: exchangeDateInput,
            };
      const res = await exchangeClient.updateGroup(group.code, payload);
      setGroup(res.group);
      syncFormFromGroup(res.group);
      setNotice(
        group.status === 'drawn'
          ? 'Group title and ship-by date saved (budget is locked after matching).'
          : 'Group budget and details saved.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update group.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddParticipant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!group || !newParticipantName.trim()) return;
    const name = newParticipantName.trim();
    const city = newParticipantCity.trim() || 'Remote';
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await exchangeClient.addParticipant(group.code, { name, city });
      setNewParticipantName('');
      setNewParticipantCity('');
      setGroup(res.group);
      syncFormFromGroup(res.group);
      setIssuedTokensMap((prev) => ({
        ...prev,
        [res.issuedToken.participantId]: res.issuedToken,
      }));
      setNotice(
        `Added ${res.issuedToken.name}. Copy their one-time reveal link now — it is hidden after reload.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add participant.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveParticipant = async (participantId: string) => {
    if (!group) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await exchangeClient.removeParticipant(group.code, participantId);
      setGroup(updated);
      syncFormFromGroup(updated);
      setIssuedTokensMap((prev) => {
        const next = { ...prev };
        delete next[participantId];
        return next;
      });
      setNotice('Participant removed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove participant.');
    } finally {
      setBusy(false);
    }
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
      group.participants.map((p) => ({ id: p.id, name: p.name, city: p.city })),
      [...group.exclusions, newRule],
      'Off-limits rule added.',
    );
  };

  const handleRemoveExclusion = async (ruleId: string) => {
    if (!group) return;
    await persistGroupChanges(
      group.participants.map((p) => ({ id: p.id, name: p.name, city: p.city })),
      group.exclusions.filter((ex) => ex.id !== ruleId),
      'Off-limits rule removed.',
    );
  };

  const handleRunDraw = async () => {
    if (!group) return;
    const forceRedraw = group.status === 'drawn';
    if (
      forceRedraw &&
      !window.confirm(
        'Re-running the draw will replace all current assignments and reset reveal status. Continue?',
      )
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await exchangeClient.runDraw(group.code, undefined, forceRedraw);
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
      if (res.issuedTokens.length > 0) {
        const nextMap: Record<string, IssuedParticipantToken> = {};
        for (const item of res.issuedTokens) {
          nextMap[item.participantId] = item;
        }
        setIssuedTokensMap(nextMap);
      }
      setShowNewGroupForm(false);
      setNewGroupName('');
      setNewGroupCode('');
      setNotice(
        `Created group ${res.group.code}. Save your Organizer Key: ${res.organizerKey} — and share the one-time reveal links below before refreshing.`,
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

  const copyInviteLink = async () => {
    if (!group) return;
    const url = `${window.location.origin}/join/${encodeURIComponent(group.code)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2000);
    } catch {
      setNotice(`Invite link: ${url}`);
    }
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
    return <LoadingState label="Loading live organizer workspace..." />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge={group ? `Group Code · ${group.code}` : IS_LIVE_AWS ? 'Live AWS API' : 'Demo Mode'}
        title="Live Group Organizer & Zero-Spoil Draw"
        subtitle="Manage participants, block off-limits pairs, run constraint-satisfying draws, and repair late dropouts without spoilers."
        icon={Gift}
        decoration="gift"
        actions={
          <>
            {!IS_LIVE_AWS && availableCodes.length > 1 && (
              <select
                aria-label="Switch exchange group"
                value={activeCode}
                onChange={(e) => void loadGroup(e.target.value)}
                className="rounded-xl border border-[#A9C9DB]/25 bg-[#111B2A] px-3 py-2 text-xs font-semibold text-[#F3F5F7]"
              >
                {availableCodes.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            )}

            <FestiveButton
              type="button"
              variant="snow"
              size="sm"
              onClick={() => setShowNewGroupForm((v) => !v)}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New Group
            </FestiveButton>

            {!IS_LIVE_AWS && (
              <FestiveButton type="button" variant="ice" size="sm" onClick={handleResetDemo}>
                <RotateCcw className="h-3.5 w-3.5 text-[#A9C9DB]" aria-hidden="true" />
                Reset Demo
              </FestiveButton>
            )}
          </>
        }
      />

      {showNewGroupForm && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <WinterPanel
            title="Create a New Exchange Group"
            icon={Gift}
            decoration="tree"
            headerAction={
              group ? (
                <button
                  type="button"
                  onClick={() => setShowNewGroupForm(false)}
                  className="text-xs font-semibold text-[#A9C9DB] hover:text-[#F4E9D7]"
                >
                  Close
                </button>
              ) : undefined
            }
          >
            <form onSubmit={handleCreateGroup} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#AAB5C3]">
                    Group Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    placeholder="e.g. College Crew 2026"
                    className="snow-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#AAB5C3]">
                    Custom Code (optional)
                  </label>
                  <input
                    type="text"
                    value={newGroupCode}
                    onChange={(e) => setNewGroupCode(e.target.value)}
                    placeholder="e.g. CREW-26"
                    className="snow-input uppercase"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#AAB5C3]">
                    Budget Range ({newGroupCurrency})
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      value={newGroupBudgetMin}
                      onChange={(e) => setNewGroupBudgetMin(Number(e.target.value))}
                      className="snow-input"
                    />
                    <span className="text-xs text-[#AAB5C3]">to</span>
                    <input
                      type="number"
                      min={1}
                      value={newGroupBudgetMax}
                      onChange={(e) => setNewGroupBudgetMax(Number(e.target.value))}
                      className="snow-input"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#AAB5C3]">
                      Currency
                    </label>
                    <select
                      value={newGroupCurrency}
                      onChange={(e) => setNewGroupCurrency(e.target.value)}
                      className="snow-input"
                    >
                      <option value="USD">USD</option>
                      <option value="CAD">CAD</option>
                      <option value="EUR">EUR</option>
                      <option value="GBP">GBP</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#AAB5C3]">
                      Ship By
                    </label>
                    <input
                      type="date"
                      value={newGroupDate}
                      onChange={(e) => setNewGroupDate(e.target.value)}
                      className="snow-input"
                    />
                  </div>
                </div>
              </div>

              <FestiveButton type="submit" variant="crimson" disabled={busy}>
                <span>Create Group</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </FestiveButton>
            </form>
          </WinterPanel>

          {IS_LIVE_AWS && (
            <WinterPanel title="Open Existing AWS Group" icon={Sparkles} decoration="ornament">
              <form onSubmit={handleLookupAwsGroup} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#AAB5C3]">
                    Group Code
                  </label>
                  <input
                    type="text"
                    required
                    value={lookupCode}
                    onChange={(e) => setLookupCode(e.target.value)}
                    placeholder="e.g. CREW-26"
                    className="snow-input uppercase"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#AAB5C3]">
                    Organizer Key (optional if saved in browser)
                  </label>
                  <input
                    type="text"
                    value={lookupKey}
                    onChange={(e) => setLookupKey(e.target.value)}
                    placeholder="Saved automatically on creation"
                    className="snow-input"
                  />
                </div>
                <FestiveButton type="submit" variant="snow" disabled={busy}>
                  Load Group
                </FestiveButton>
              </form>
            </WinterPanel>
          )}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[#BD454B]/45 bg-[#BD454B]/20 px-4 py-3 text-sm text-[#F4E9D7]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E58A8F]" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-[#2E7261]/55 bg-[#21453B]/45 px-4 py-3 text-sm text-[#E4F7F1]"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7AD0B8]" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {!group && !showNewGroupForm && (
        <EmptyState
          icon={Gift}
          title="No Exchange Group Loaded"
          description="Create a new exchange group or load an existing group code to manage participants and run a Secret Santa draw."
          action={
            <FestiveButton type="button" onClick={() => setShowNewGroupForm(true)}>
              Create New Group
            </FestiveButton>
          }
        />
      )}

      {group && (
        <>
          <ChristmasCard frostCap className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#A9C9DB]/25 bg-[#172638] text-[#A9C9DB]">
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#F3F5F7]">
                  Zero-Spoil Blind Vault Enabled
                </p>
                <p className="text-xs text-[#AAB5C3]">
                  Assignments are never returned to the organizer view — you can participate too
                  without seeing who drew whom.
                </p>
              </div>
            </div>
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                group.status === 'drawn'
                  ? 'border-[#2E7261]/55 bg-[#21453B]/55 text-[#9DE0CC]'
                  : 'border-[#A9C9DB]/30 bg-[#172638] text-[#F4E9D7]'
              }`}
            >
              {group.status === 'drawn' ? 'Draw Sealed' : 'Setup Mode'}
            </span>
          </ChristmasCard>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              title="Active Roster"
              value={activeParticipants.length}
              subtitle={`${new Set(activeParticipants.map((p) => p.city)).size} cities`}
              icon={Users}
              accent="ice"
            />
            <StatCard
              title="Envelopes Opened"
              value={
                group.status === 'drawn' ? `${revealedCount}/${activeParticipants.length}` : '0'
              }
              subtitle={`${readyGiftsCount} gifts ready`}
              icon={Gift}
              accent="emerald"
            />
            <StatCard
              title="Off-Limits Rules"
              value={feasibility.feasible ? 'Valid' : 'Conflict'}
              subtitle={
                feasibility.feasible
                  ? `${group.exclusions.length} active exclusion rule(s)`
                  : 'Constraint conflict detected'
              }
              icon={feasibility.feasible ? CheckCircle2 : ShieldAlert}
              accent={feasibility.feasible ? 'emerald' : 'crimson'}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <WinterPanel
                title="Exchange Details & Budget"
                icon={Settings2}
                decoration="snowflake"
                headerAction={
                  <FestiveButton
                    type="button"
                    variant="ice"
                    size="sm"
                    disabled={busy}
                    onClick={(e) => {
                      e.preventDefault();
                      void handleSaveSettings(e);
                    }}
                  >
                    Save Changes
                  </FestiveButton>
                }
              >
                <form onSubmit={handleSaveSettings} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-[#AAB5C3]">
                      Group Name
                    </label>
                    <input
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      className="snow-input"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#AAB5C3]">
                      Budget ({currencyInput})
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        disabled={group.status === 'drawn'}
                        value={budgetMinInput}
                        onChange={(e) => setBudgetMinInput(Number(e.target.value))}
                        className="snow-input disabled:opacity-50"
                      />
                      <span className="text-xs text-[#AAB5C3]">–</span>
                      <input
                        type="number"
                        min={1}
                        disabled={group.status === 'drawn'}
                        value={budgetMaxInput}
                        onChange={(e) => setBudgetMaxInput(Number(e.target.value))}
                        className="snow-input disabled:opacity-50"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-[100px_1fr]">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#AAB5C3]">
                        Currency
                      </label>
                      <select
                        disabled={group.status === 'drawn'}
                        value={currencyInput}
                        onChange={(e) => setCurrencyInput(e.target.value)}
                        className="snow-input disabled:opacity-50"
                      >
                        <option value="USD">USD</option>
                        <option value="INR">INR</option>
                        <option value="CAD">CAD</option>
                        <option value="EUR">EUR</option>
                        <option value="GBP">GBP</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#AAB5C3]">
                        Ship By
                      </label>
                      <input
                        type="date"
                        value={exchangeDateInput}
                        onChange={(e) => setExchangeDateInput(e.target.value)}
                        className="snow-input"
                      />
                    </div>
                  </div>
                </form>
              </WinterPanel>

              <WinterPanel
                title="Participants & Invite Controls"
                badge={`${group.participants.length} total`}
                icon={Users}
                decoration="gift"
              >
                {group.status === 'setup' ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#2E7261]/45 bg-[#21453B]/30 px-3.5 py-2.5 text-xs text-[#E4F7F1]">
                      <span>
                        Share this invite link so guests join privately and receive their own secret
                        token:
                      </span>
                      <button
                        type="button"
                        onClick={() => void copyInviteLink()}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#2E7261]/55 bg-[#21453B]/60 px-2.5 py-1 text-xs font-semibold text-[#9DE0CC] hover:bg-[#21453B]"
                      >
                        {copiedInvite ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Invite Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy Invite Link
                          </>
                        )}
                      </button>
                    </div>

                    <form
                      onSubmit={handleAddParticipant}
                      className="flex flex-col gap-2 sm:flex-row"
                    >
                      <input
                        type="text"
                        value={newParticipantName}
                        onChange={(e) => setNewParticipantName(e.target.value)}
                        placeholder="Friend's name"
                        className="snow-input flex-1"
                      />
                      <input
                        type="text"
                        value={newParticipantCity}
                        onChange={(e) => setNewParticipantCity(e.target.value)}
                        placeholder="City (e.g. Mumbai, Maharashtra)"
                        className="snow-input flex-1"
                      />
                      <FestiveButton
                        type="submit"
                        variant="snow"
                        size="sm"
                        disabled={busy || !newParticipantName.trim()}
                        className="shrink-0"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        Add
                      </FestiveButton>
                    </form>
                  </div>
                ) : (
                  <p className="rounded-xl border border-[#A9C9DB]/20 bg-[#111B2A] px-3.5 py-2.5 text-xs text-[#AAB5C3]">
                    Roster is locked after matching to protect existing envelopes. If someone drops
                    out, click <strong>Dropout</strong> next to their name to run zero-spoil repair.
                  </p>
                )}

                {group.participants.length === 0 ? (
                  <div className="mt-5">
                    <EmptyState
                      icon={Users}
                      title="No participants yet"
                      description="Add at least 3 active participants above to run a Secret Santa draw."
                    />
                  </div>
                ) : (
                  <ul className="mt-5 space-y-2.5">
                    {group.participants.map((p) => {
                      const isDropped = p.status === 'dropped';
                      const oneTimeIssued = issuedTokensMap[p.id];
                      return (
                        <li
                          key={p.id}
                          className={`flex flex-col justify-between gap-3 rounded-xl border border-[#A9C9DB]/10 bg-[#111B2A] p-3.5 sm:flex-row sm:items-center ${
                            isDropped ? 'opacity-60' : ''
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`text-sm font-semibold text-[#F3F5F7] ${
                                  isDropped ? 'line-through' : ''
                                }`}
                              >
                                {p.name}
                              </span>
                              <span className="inline-flex items-center gap-1 rounded-md border border-[#A9C9DB]/15 bg-[#172638] px-2 py-0.5 text-xs text-[#AAB5C3]">
                                <MapPin className="h-3 w-3 text-[#A9C9DB]" aria-hidden="true" />
                                {p.city || 'Remote'}
                              </span>

                              {isDropped ? (
                                <span className="rounded-full border border-[#BD454B]/40 bg-[#BD454B]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#F4E9D7]">
                                  Dropped Out
                                </span>
                              ) : group.status === 'drawn' ? (
                                p.hasUpdatedMatch ? (
                                  <span className="rounded-full border border-[#D9B66E]/35 bg-[#D9B66E]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#F4E9D7]">
                                    Envelope Updated
                                  </span>
                                ) : p.revealedAt ? (
                                  <span className="rounded-full border border-[#2E7261]/55 bg-[#21453B]/55 px-2.5 py-0.5 text-[11px] font-semibold text-[#9DE0CC]">
                                    Opened
                                  </span>
                                ) : (
                                  <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-[#AAB5C3]">
                                    Sealed
                                  </span>
                                )
                              ) : null}
                            </div>

                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#AAB5C3]">
                              {oneTimeIssued ? (
                                <span>
                                  One-time Token:{' '}
                                  <code className="rounded border border-[#D9B66E]/35 bg-[#172638] px-1.5 py-0.5 font-mono font-semibold text-[#F4E9D7]">
                                    {oneTimeIssued.token}
                                  </code>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[#7AD0B8]">
                                  <EyeOff className="h-3 w-3" aria-hidden="true" />
                                  Token sealed (private)
                                </span>
                              )}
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

                          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                            {!isDropped && oneTimeIssued && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => void copyRevealLink(oneTimeIssued.token)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#A9C9DB]/20 bg-[#172638] px-2.5 py-1.5 text-xs font-semibold text-[#AAB5C3] hover:text-[#F3F5F7]"
                                >
                                  {copiedToken === oneTimeIssued.token ? (
                                    <>
                                      <Check className="h-3.5 w-3.5 text-[#7AD0B8]" />
                                      Copied
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3.5 w-3.5" />
                                      Copy Link
                                    </>
                                  )}
                                </button>

                                <Link
                                  to={oneTimeIssued.revealPath}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#2E7261]/55 bg-[#21453B]/45 px-2.5 py-1.5 text-xs font-semibold text-[#9DE0CC] hover:bg-[#21453B]/75"
                                >
                                  Open
                                  <ExternalLink className="h-3 w-3" />
                                </Link>
                              </>
                            )}

                            {group.status === 'setup' && !isDropped && (
                              <button
                                type="button"
                                onClick={() => void handleRemoveParticipant(p.id)}
                                disabled={busy}
                                aria-label={`Remove ${p.name}`}
                                className="inline-flex items-center rounded-lg border border-[#A9C9DB]/15 p-1.5 text-[#AAB5C3] hover:border-[#BD454B]/45 hover:bg-[#BD454B]/20 hover:text-[#F4E9D7]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}

                            {group.status === 'drawn' && !isDropped && (
                              <button
                                type="button"
                                onClick={() => void handleMarkDropout(p.id, p.name)}
                                disabled={busy}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#D9B66E]/35 bg-[#D9B66E]/15 px-2.5 py-1.5 text-xs font-semibold text-[#F4E9D7] hover:bg-[#D9B66E]/25 disabled:opacity-40"
                              >
                                <UserMinus className="h-3.5 w-3.5" />
                                Dropout
                              </button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </WinterPanel>
            </div>

            <div className="space-y-6 lg:col-span-5">
              <WinterPanel
                title="Off-Limits Pairs"
                badge={`${group.exclusions.length} rules`}
                icon={ArrowLeftRight}
                decoration="candy"
              >
                <p className="text-xs text-[#AAB5C3]">
                  Block partners, households, or previous-year matches from drawing one another.
                </p>

                <form onSubmit={handleAddExclusion} className="mt-4 space-y-2.5">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <select
                      aria-label="First participant"
                      value={ruleFromId}
                      onChange={(e) => setRuleFromId(e.target.value)}
                      className="snow-input text-xs"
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
                      className="snow-input text-xs"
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
                      className="snow-input w-auto text-xs"
                    >
                      <option value="both">↔ Mutual</option>
                      <option value="one">→ One-way</option>
                    </select>
                    <input
                      type="text"
                      value={ruleReason}
                      onChange={(e) => setRuleReason(e.target.value)}
                      placeholder="Reason (e.g. Partners)"
                      className="snow-input min-w-0 flex-1 text-xs"
                    />
                  </div>

                  <FestiveButton
                    type="submit"
                    variant="ice"
                    size="sm"
                    disabled={busy || group.status === 'drawn' || activeParticipants.length < 2}
                    className="w-full"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {group.status === 'drawn' ? 'Rules Locked After Draw' : 'Add Off-Limits Rule'}
                  </FestiveButton>
                </form>

                {!feasibility.feasible && (
                  <div className="mt-4 rounded-xl border border-[#BD454B]/45 bg-[#BD454B]/20 p-3 text-xs text-[#F4E9D7]">
                    {feasibility.issues[0]}
                  </div>
                )}

                <ul className="mt-4 space-y-2">
                  {group.exclusions.length === 0 ? (
                    <li className="rounded-xl border border-dashed border-[#A9C9DB]/20 bg-[#111B2A] p-3 text-center text-xs text-[#AAB5C3]">
                      No pair exclusions added yet (self-matches are always blocked).
                    </li>
                  ) : (
                    group.exclusions.map((rule) => (
                      <li
                        key={rule.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#A9C9DB]/10 bg-[#111B2A] px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-[#F3F5F7]">
                            {participantNameMap.get(rule.fromId) ?? rule.fromId}
                          </span>{' '}
                          <span className="font-bold text-[#BD454B]">
                            {rule.bidirectional ? '↔' : '→'}
                          </span>{' '}
                          <span className="font-semibold text-[#F3F5F7]">
                            {participantNameMap.get(rule.toId) ?? rule.toId}
                          </span>
                          {rule.reason && (
                            <span className="ml-1.5 text-[#AAB5C3]">({rule.reason})</span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleRemoveExclusion(rule.id)}
                          disabled={busy || group.status === 'drawn'}
                          aria-label="Delete exclusion rule"
                          className="rounded p-1 text-[#AAB5C3] hover:bg-[#BD454B]/20 hover:text-[#F4E9D7] disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              </WinterPanel>

              <WinterPanel
                title="Draw Engine & Dropout Repair"
                icon={Sparkles}
                decoration="ornament"
              >
                <p className="text-xs leading-relaxed text-[#AAB5C3]">
                  {group.status === 'drawn'
                    ? 'Draw is live and sealed. If someone drops out late, click "Dropout" next to their name to bridge or minimally swap links without revealing any matches.'
                    : 'Run the constraint-satisfying solver to seal private matches for every active participant.'}
                </p>

                <FestiveButton
                  type="button"
                  variant="crimson"
                  onClick={() => void handleRunDraw()}
                  disabled={busy || !feasibility.feasible}
                  className="mt-4 w-full"
                >
                  <RefreshCw className="h-4 w-4" />
                  {group.status === 'drawn' ? 'Re-Run Fresh Valid Draw' : 'Run Valid Draw Now'}
                </FestiveButton>

                {group.repairLogs.length > 0 && (
                  <div className="mt-4 space-y-2.5 border-t border-[#A9C9DB]/10 pt-4">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#A9C9DB]">
                      Zero-Spoil Repair Log
                    </p>
                    {group.repairLogs.map((log) => (
                      <ChristmasCard key={log.id} className="space-y-1.5 p-3.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#F3F5F7]">
                            Dropout: {log.droppedParticipantName}
                          </span>
                          <span className="rounded-full border border-[#A9C9DB]/25 bg-[#172638] px-2 py-0.5 text-[10px] font-semibold text-[#A9C9DB]">
                            {log.strategy === 'direct-bridge'
                              ? 'Direct Bridge (1 edge)'
                              : 'Minimal Swap'}
                          </span>
                        </div>
                        <p className="leading-relaxed text-[#AAB5C3]">{log.summary}</p>
                        <div className="flex flex-wrap gap-3 pt-1 text-[11px] font-semibold">
                          <span className="text-[#F4E9D7]">{log.affectedCount} refreshed</span>
                          <span className="text-[#9DE0CC]">{log.preservedCount} untouched</span>
                          <span className="text-[#AAB5C3]">0 exposed</span>
                        </div>
                      </ChristmasCard>
                    ))}
                  </div>
                )}
              </WinterPanel>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
