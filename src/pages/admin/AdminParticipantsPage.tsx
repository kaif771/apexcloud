import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, MapPin, Search, Sparkles, Trash2, Users, X } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { useExchangeState } from '@/hooks/useExchangeState';
import { useToast } from '@/hooks/useToast';
import { Participant, ParticipantRegistrationStatus } from '@/types';
import { getInitials } from '@/utils/formatters';

const STATUS_BADGE: Record<ParticipantRegistrationStatus, { label: string; style: string }> = {
  verified: {
    label: 'Verified',
    style: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
  },
  wishlist_pending: {
    label: 'Wishlist Pending',
    style: 'border-champagne-400/30 bg-champagne-400/10 text-champagne-200',
  },
  invited: {
    label: 'Invited',
    style: 'border-rose-400/30 bg-festive-red/15 text-rose-200',
  },
};

export const AdminParticipantsPage: React.FC = () => {
  const { participants, events, removeParticipant } = useExchangeState();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ParticipantRegistrationStatus | 'all'>('all');
  const [eventFilter, setEventFilter] = useState<string>('all');
  const [cityFilter, setCityFilter] = useState<string>('all');
  const [drawerParticipant, setDrawerParticipant] = useState<Participant | null>(null);
  const [participantToRemove, setParticipantToRemove] = useState<Participant | null>(null);

  const uniqueCities = useMemo(
    () => Array.from(new Set(participants.map((p) => p.city))).sort(),
    [participants],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return participants.filter((p) => {
      const matchesQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.codename.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || p.registrationStatus === statusFilter;
      const matchesEvent = eventFilter === 'all' || p.eventId === eventFilter;
      const matchesCity = cityFilter === 'all' || p.city === cityFilter;
      return matchesQ && matchesStatus && matchesEvent && matchesCity;
    });
  }, [participants, search, statusFilter, eventFilter, cityFilter]);

  const handleConfirmRemove = () => {
    if (!participantToRemove) return;
    removeParticipant(participantToRemove.id);
    if (drawerParticipant?.id === participantToRemove.id) {
      setDrawerParticipant(null);
    }
    showToast(
      'Participant removed',
      `${participantToRemove.name} removed from mock roster.`,
      'warning',
    );
    setParticipantToRemove(null);
  };

  return (
    <div className="space-y-6">
      <section className="command-panel rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-frost-white">
              Participant Roster ({filtered.length})
            </h2>
            <p className="text-xs text-frost-muted">
              Mock participant table · Secret pairings are never stored or exposed here.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-champagne-400/30 bg-champagne-400/10 px-3 py-1 text-xs text-champagne-200">
            <Users className="h-3.5 w-3.5" />
            Mock Demo Data
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-frost-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, codename, email..."
              className="w-full rounded-xl border border-white/10 bg-midnight-950/80 py-2.5 pl-9 pr-3 text-xs text-frost-white outline-none focus:border-champagne-400/50"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by city"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-midnight-950/80 px-3 py-2.5 text-xs text-frost-white outline-none focus:border-champagne-400/50"
            >
              <option value="all">All Cities (Mock)</option>
              {uniqueCities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by event"
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-midnight-950/80 px-3 py-2.5 text-xs text-frost-white outline-none focus:border-champagne-400/50"
            >
              <option value="all">All Events</option>
              {events.map((evt) => (
                <option key={evt.id} value={evt.id}>
                  {evt.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter wishlist status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as ParticipantRegistrationStatus | 'all')
              }
              className="w-full rounded-xl border border-white/10 bg-midnight-950/80 px-3 py-2.5 text-xs text-frost-white outline-none focus:border-champagne-400/50"
            >
              <option value="all">All Statuses</option>
              <option value="verified">Verified</option>
              <option value="wishlist_pending">Pending</option>
              <option value="invited">Invited</option>
            </select>
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No participants match your filters"
          description="Adjust your search term or filter dropdowns to view mock participants."
        />
      ) : (
        <>
          {/* Responsive Desktop/Tablet Table */}
          <div className="command-panel hidden overflow-hidden rounded-2xl md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 bg-midnight-950/75 text-[11px] uppercase tracking-wider text-frost-muted">
                  <tr>
                    <th className="px-4 py-3.5">Participant</th>
                    <th className="px-4 py-3.5">Mock City</th>
                    <th className="px-4 py-3.5">Event</th>
                    <th className="px-4 py-3.5">Wishlist Status</th>
                    <th className="px-4 py-3.5">Missions</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filtered.map((p) => {
                    const badge = STATUS_BADGE[p.registrationStatus];
                    const eventName =
                      events.find((e) => e.id === p.eventId)?.name ?? 'Aurora Exchange';
                    return (
                      <tr
                        key={p.id}
                        className="transition hover:bg-white/[0.03]"
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[#1E4652] bg-[#CBECE9] text-xs font-extrabold text-[#0F2937]">
                              {getInitials(p.name)}
                            </div>
                            <div>
                              <p className="font-semibold text-frost-white">{p.name}</p>
                              <p className="text-[11px] text-frost-muted">{p.codename}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-frost-muted">
                          {p.city}, {p.country}
                        </td>
                        <td className="px-4 py-3.5 text-frost-white">{eventName}</td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <span
                              className={`whitespace-nowrap rounded-full border-2 px-2.5 py-0.5 text-xs font-bold ${badge.style}`}
                            >
                              {badge.label}
                            </span>
                            <span className="font-mono font-bold text-[#1E4652]">
                              {p.wishlistCompletion}%
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-16 overflow-hidden rounded-full border border-[#7FB7BC] bg-[#E6F4F9]">
                              <div
                                className="h-full rounded-full bg-[#1F6A56]"
                                style={{ width: `${p.missionProgress}%` }}
                              />
                            </div>
                            <span className="font-mono text-[11px] text-frost-muted">
                              {p.missionProgress}%
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDrawerParticipant(p)}
                              className="inline-flex items-center gap-1 rounded-lg border border-champagne-400/30 bg-champagne-400/10 px-2.5 py-1 text-[11px] font-medium text-champagne-200 hover:bg-champagne-400/20"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Inspect
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove ${p.name}`}
                              onClick={() => setParticipantToRemove(p)}
                              className="rounded-lg border border-rose-400/30 bg-festive-red/15 p-1.5 text-rose-200 hover:bg-festive-red/30"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List */}
          <div className="grid gap-3 md:hidden">
            {filtered.map((p) => {
              const badge = STATUS_BADGE[p.registrationStatus];
              return (
                <div key={p.id} className="command-panel rounded-2xl p-4 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-frost-white">{p.name}</p>
                      <p className="text-[11px] text-frost-muted">
                        {p.codename} · {p.city}
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${badge.style}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-frost-muted">
                    <span>Wishlist: {p.wishlistCompletion}%</span>
                    <span>Missions: {p.missionProgress}%</span>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setDrawerParticipant(p)}
                      className="flex-1 rounded-lg border border-champagne-400/30 bg-champagne-400/10 py-1.5 font-medium text-champagne-200"
                    >
                      Open Details
                    </button>
                    <button
                      type="button"
                      onClick={() => setParticipantToRemove(p)}
                      className="rounded-lg border border-rose-400/30 bg-festive-red/15 px-3 py-1.5 text-rose-200"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Participant Detail Drawer */}
      <AnimatePresence>
        {drawerParticipant && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerParticipant(null)}
              className="fixed inset-0 bg-midnight-950/75 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="relative z-10 flex h-full w-full max-w-md flex-col justify-between border-l border-champagne-400/25 bg-[#091A32] p-6 shadow-gold"
            >
              <div className="space-y-5 overflow-y-auto">
                <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border border-champagne-400/40 bg-midnight-800 font-semibold text-champagne-200">
                      {getInitials(drawerParticipant.name)}
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-semibold text-frost-white">
                        {drawerParticipant.name}
                      </h3>
                      <p className="text-xs text-champagne-300">
                        Codename: {drawerParticipant.codename}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Close participant drawer"
                    onClick={() => setDrawerParticipant(null)}
                    className="rounded-lg border border-white/10 p-1.5 text-frost-muted hover:text-frost-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-midnight-950/60 p-3">
                    <span className="flex items-center gap-1.5 text-frost-muted">
                      <MapPin className="h-3.5 w-3.5 text-champagne-300" />
                      {drawerParticipant.city}, {drawerParticipant.country} (Mock)
                    </span>
                    <span className="font-mono text-champagne-200">
                      Joined {drawerParticipant.joinedAt}
                    </span>
                  </div>

                  <div>
                    <p className="font-semibold text-champagne-200">Personality & Style</p>
                    <p className="mt-1 leading-relaxed text-frost-muted">
                      {drawerParticipant.personalityStyle}
                    </p>
                  </div>

                  <div>
                    <p className="mb-1.5 font-semibold text-champagne-200">Interests</p>
                    <div className="flex flex-wrap gap-1.5">
                      {drawerParticipant.interests.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 rounded-full border border-champagne-400/25 bg-champagne-400/10 px-2.5 py-0.5 text-champagne-100"
                        >
                          <Sparkles className="h-3 w-3" />
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5 rounded-xl border border-white/10 bg-midnight-950/60 p-3.5">
                    <div className="flex justify-between">
                      <span className="text-frost-muted">Wishlist Completion</span>
                      <span className="font-mono text-champagne-200">
                        {drawerParticipant.wishlistCompletion}% ({drawerParticipant.wishlistCount} items)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-midnight-900">
                      <div
                        className="h-full rounded-full bg-champagne-400"
                        style={{ width: `${drawerParticipant.wishlistCompletion}%` }}
                      />
                    </div>
                    <div className="flex justify-between pt-1">
                      <span className="text-frost-muted">Mystery Mission Progress</span>
                      <span className="font-mono text-emerald-300">
                        {drawerParticipant.missionProgress}%
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-midnight-900">
                      <div
                        className="h-full rounded-full bg-emerald-400"
                        style={{ width: `${drawerParticipant.missionProgress}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setParticipantToRemove(drawerParticipant)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-400/35 bg-festive-red/15 py-2.5 text-xs font-semibold text-rose-200 hover:bg-festive-red/25"
                >
                  <Trash2 className="h-4 w-4" />
                  Remove Participant from Roster
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        isOpen={Boolean(participantToRemove)}
        onClose={() => setParticipantToRemove(null)}
        onConfirm={handleConfirmRemove}
        title="Remove Participant?"
        message={`Remove ${participantToRemove?.name ?? ''} from the mock roster? This updates local prototype state only.`}
        confirmLabel="Remove Participant"
      />
    </div>
  );
};
