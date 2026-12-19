import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Lock,
  Plus,
  ServerCog,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { useExchangeState } from '@/hooks/useExchangeState';
import { useToast } from '@/hooks/useToast';
import { formatCurrency } from '@/utils/formatters';

export const AdminMatchingPage: React.FC = () => {
  const {
    matchingConfig,
    events,
    participants,
    updateMatchingConfig,
    addRestrictedPair,
    removeRestrictedPair,
    runMockMatchingValidation,
  } = useExchangeState();
  const { showToast } = useToast();

  const [personA, setPersonA] = useState(participants[0]?.name ?? 'Elena Rostova');
  const [personB, setPersonB] = useState(participants[1]?.name ?? 'Marcus Sterling');
  const [reason, setReason] = useState('Same household');

  const selectedEvent = events.find((e) => e.id === matchingConfig.eventId) ?? events[0];

  const handleAddPair = (e: React.FormEvent) => {
    e.preventDefault();
    if (personA === personB) {
      showToast('Invalid pair', 'Select two different participants.', 'warning');
      return;
    }
    addRestrictedPair(personA, personB, reason);
    showToast('Restricted pair added', `${personA} ↔ ${personB} excluded in mock rules.`);
  };

  const handleRunValidation = () => {
    runMockMatchingValidation();
    showToast(
      'Mock validation complete',
      'Rule graph passed with 0 conflicts. Real pairings remain unimplemented on frontend.',
    );
  };

  return (
    <div className="space-y-6">
      <section className="command-panel rounded-3xl border border-champagne-400/20 p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-[11px] font-semibold text-emerald-200">
              <Lock className="h-3.5 w-3.5" />
              Prototype UI Only · No Real Assignments Generated or Exposed
            </span>
            <h2 className="mt-3 font-display text-2xl font-semibold text-frost-white">
              Matching Control & Safeguards
            </h2>
            <p className="mt-1 text-xs text-frost-muted">
              Configure rules, restricted pairs, and run a clearly labeled mock validation check.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/admin/live-draw"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-400/35 bg-festive-red/20 px-4 py-3 text-xs font-semibold text-rose-100 transition hover:bg-festive-red/30"
            >
              <ServerCog className="h-4 w-4" />
              Open Live AWS Draw Console
            </Link>
            <button
              type="button"
              onClick={handleRunValidation}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-champagne-400 to-champagne-500 px-5 py-3 text-xs font-semibold text-midnight-950 transition hover:brightness-110"
            >
              <Shuffle className="h-4 w-4" />
              Run Matching (Mock Validation)
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-midnight-950/60 p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-frost-muted">
              Participant Count
            </p>
            <p className="mt-1 flex items-center gap-2 font-display text-xl font-semibold text-frost-white">
              <Users className="h-4 w-4 text-champagne-300" />
              {selectedEvent?.participantCount ?? participants.length} Guests
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-midnight-950/60 p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-frost-muted">
              Budget Band
            </p>
            <p className="mt-1 font-display text-xl font-semibold text-champagne-200">
              {formatCurrency(matchingConfig.minBudget)}–{formatCurrency(matchingConfig.maxBudget)}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-midnight-950/60 p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-frost-muted">
              Matching Status
            </p>
            <p className="mt-1 flex items-center gap-1.5 font-mono text-sm font-semibold uppercase text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              {matchingConfig.drawStatus} (Mock)
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="command-panel space-y-5 rounded-3xl p-6 lg:col-span-7">
          <h3 className="font-display text-lg font-semibold text-frost-white">
            Matching Rules & Restricted Pairs
          </h3>

          <div>
            <label htmlFor="match-evt" className="mb-1 block text-xs font-medium text-frost-muted">
              Target Exchange Event
            </label>
            <select
              id="match-evt"
              value={matchingConfig.eventId}
              onChange={(e) => updateMatchingConfig({ eventId: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-midnight-950/80 px-3.5 py-2.5 text-sm text-frost-white outline-none focus:border-champagne-400/50"
            >
              {events.map((evt) => (
                <option key={evt.id} value={evt.id}>
                  {evt.name} ({evt.code})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="m-min" className="mb-1 block text-xs font-medium text-frost-muted">
                Min Budget
              </label>
              <input
                id="m-min"
                type="number"
                value={matchingConfig.minBudget}
                onChange={(e) => updateMatchingConfig({ minBudget: Number(e.target.value) })}
                className="w-full rounded-xl border border-white/10 bg-midnight-950/80 px-3 py-2 text-sm text-frost-white outline-none focus:border-champagne-400/50"
              />
            </div>
            <div>
              <label htmlFor="m-max" className="mb-1 block text-xs font-medium text-frost-muted">
                Max Budget
              </label>
              <input
                id="m-max"
                type="number"
                value={matchingConfig.maxBudget}
                onChange={(e) => updateMatchingConfig({ maxBudget: Number(e.target.value) })}
                className="w-full rounded-xl border border-white/10 bg-midnight-950/80 px-3 py-2 text-sm text-frost-white outline-none focus:border-champagne-400/50"
              />
            </div>
            <div>
              <label htmlFor="m-wish" className="mb-1 block text-xs font-medium text-frost-muted">
                Min Wishes
              </label>
              <input
                id="m-wish"
                type="number"
                min={1}
                max={10}
                value={matchingConfig.requireMinimumWishlistItems}
                onChange={(e) =>
                  updateMatchingConfig({ requireMinimumWishlistItems: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-white/10 bg-midnight-950/80 px-3 py-2 text-sm text-frost-white outline-none focus:border-champagne-400/50"
              />
            </div>
          </div>

          <div className="space-y-2.5 border-t border-white/10 pt-4">
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-midnight-950/60 p-3.5">
              <div>
                <p className="text-sm font-medium text-frost-white">Prevent Same-Household Pairs</p>
                <p className="text-xs text-frost-muted">
                  Avoid matching participants sharing a declared household group.
                </p>
              </div>
              <input
                type="checkbox"
                checked={matchingConfig.preventSameHousehold}
                onChange={(e) => updateMatchingConfig({ preventSameHousehold: e.target.checked })}
                className="h-4 w-4 accent-[#D8B76A]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-midnight-950/60 p-3.5">
              <div>
                <p className="text-sm font-medium text-frost-white">
                  Prevent Previous-Year Repeats
                </p>
                <p className="text-xs text-frost-muted">
                  Ensure fresh mystery pairings compared to prior holiday cycles.
                </p>
              </div>
              <input
                type="checkbox"
                checked={matchingConfig.preventPreviousYearRepeat}
                onChange={(e) =>
                  updateMatchingConfig({ preventPreviousYearRepeat: e.target.checked })
                }
                className="h-4 w-4 accent-[#D8B76A]"
              />
            </label>
          </div>

          {/* Restricted Pairs Editor */}
          <div className="space-y-3 border-t border-white/10 pt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-champagne-300">
              Restricted Pairs ({matchingConfig.restrictedPairs.length})
            </p>
            <div className="space-y-2">
              {matchingConfig.restrictedPairs.map((pair) => (
                <div
                  key={pair.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-midnight-950/65 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-frost-white">
                      {pair.personA} ↔ {pair.personB}
                    </p>
                    <p className="text-[11px] text-frost-muted">{pair.reason}</p>
                  </div>
                  <button
                    type="button"
                    aria-label="Remove restricted pair"
                    onClick={() => {
                      removeRestrictedPair(pair.id);
                      showToast('Restricted pair removed', undefined, 'info');
                    }}
                    className="rounded-lg p-1.5 text-frost-muted hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddPair} className="grid gap-2 sm:grid-cols-4">
              <select
                aria-label="First participant"
                value={personA}
                onChange={(e) => setPersonA(e.target.value)}
                className="rounded-xl border border-white/10 bg-midnight-950/80 px-2.5 py-2 text-xs text-frost-white"
              >
                {participants.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
              <select
                aria-label="Second participant"
                value={personB}
                onChange={(e) => setPersonB(e.target.value)}
                className="rounded-xl border border-white/10 bg-midnight-950/80 px-2.5 py-2 text-xs text-frost-white"
              >
                {participants.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason"
                className="rounded-xl border border-white/10 bg-midnight-950/80 px-2.5 py-2 text-xs text-frost-white"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-champagne-400/35 bg-champagne-400/15 px-3 py-2 text-xs font-semibold text-champagne-100 hover:bg-champagne-400/25"
              >
                <Plus className="h-3.5 w-3.5" />
                Exclude
              </button>
            </form>
          </div>
        </section>

        <section className="command-panel flex flex-col justify-between space-y-5 rounded-3xl p-6 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-frost-white">
                Mock Validation Results
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-xs font-semibold uppercase text-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {matchingConfig.drawStatus}
              </span>
            </div>

            <p className="mt-2 font-mono text-[11px] text-frost-muted">
              Last validated: {matchingConfig.lastValidatedAt}
            </p>

            <div className="mt-5 space-y-2.5">
              {matchingConfig.validationNotes.map((note, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-midnight-950/65 p-3 text-xs text-frost-muted"
                >
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-champagne-300" />
                  <span>{note}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-rose-400/25 bg-festive-red/10 p-4 text-xs text-rose-100">
            <div className="flex items-center gap-2 font-semibold">
              <ShieldCheck className="h-4 w-4 text-rose-300" />
              <span>Phase 3+ Backend Vault Boundary</span>
            </div>
            <p className="mt-1 leading-relaxed text-rose-100/85">
              Actual Secret Santa matching will run inside a secure backend so no organizer or
              client browser can inspect raw recipient assignments.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};
