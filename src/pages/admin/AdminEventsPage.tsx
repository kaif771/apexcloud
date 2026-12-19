import React, { useMemo, useState } from 'react';
import { CalendarPlus, Search } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { EventCard } from '@/components/common/EventCard';
import { Modal } from '@/components/common/Modal';
import { useExchangeState } from '@/hooks/useExchangeState';
import { useToast } from '@/hooks/useToast';
import { EventStatus, ExchangeEvent } from '@/types';

export const AdminEventsPage: React.FC = () => {
  const { events, createEvent, updateEvent } = useExchangeState();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<EventStatus | 'all'>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<ExchangeEvent | null>(null);

  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [code, setCode] = useState('');
  const [minBudget, setMinBudget] = useState('25');
  const [maxBudget, setMaxBudget] = useState('60');
  const [exchangeDate, setExchangeDate] = useState('2026-12-24');
  const [registrationDate, setRegistrationDate] = useState('2026-12-20');
  const [regionLabel, setRegionLabel] = useState('Global (Demo)');
  const [status, setStatus] = useState<EventStatus>('upcoming');

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((evt) => {
      const matchesQ =
        !q || evt.name.toLowerCase().includes(q) || evt.code.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || evt.status === statusFilter;
      return matchesQ && matchesStatus;
    });
  }, [events, search, statusFilter]);

  const openCreateModal = () => {
    setEditingEvent(null);
    setName('');
    setTagline('');
    setCode('');
    setMinBudget('25');
    setMaxBudget('60');
    setExchangeDate('2026-12-24');
    setRegistrationDate('2026-12-20');
    setRegionLabel('Global (Demo)');
    setStatus('upcoming');
    setIsModalOpen(true);
  };

  const openEditModal = (evt: ExchangeEvent) => {
    setEditingEvent(evt);
    setName(evt.name);
    setTagline(evt.tagline);
    setCode(evt.code);
    setMinBudget(String(evt.giftBudget.min));
    setMaxBudget(String(evt.giftBudget.max));
    setExchangeDate(evt.exchangeDeadline.slice(0, 10));
    setRegistrationDate(evt.registrationDeadline.slice(0, 10));
    setRegionLabel(evt.regionLabel);
    setStatus(evt.status);
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const payload = {
      name,
      tagline,
      code,
      minBudget: Number(minBudget) || 25,
      maxBudget: Number(maxBudget) || 60,
      currency: 'USD',
      exchangeDeadline: `${exchangeDate}T20:00:00Z`,
      registrationDeadline: `${registrationDate}T23:59:00Z`,
      regionLabel,
      status,
    };

    if (editingEvent) {
      updateEvent(editingEvent.id, payload);
      showToast('Event updated', `Saved changes to "${name.trim()}".`);
    } else {
      const created = createEvent(payload);
      showToast('Event created', `Invite code ${created.code} ready to share.`);
    }
    setIsModalOpen(false);
  };

  const handleCopyInvite = async (evt: ExchangeEvent) => {
    const inviteUrl = `${window.location.origin}/join/${evt.code}`;
    try {
      await navigator.clipboard.writeText(inviteUrl);
    } catch {
      // Fallback if clipboard API restricted
    }
    showToast('Invitation link copied', inviteUrl, 'info');
  };

  return (
    <div className="space-y-6">
      <section className="command-panel flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-semibold text-frost-white">
            Gift Exchange Events ({events.length})
          </h2>
          <p className="text-xs text-frost-muted">
            Create, edit, and copy invite links for Secret Santa exchanges (mock mode).
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-champagne-400 to-champagne-500 px-4 py-2.5 text-xs font-semibold text-midnight-950 transition hover:brightness-110"
        >
          <CalendarPlus className="h-4 w-4" />
          Create Event
        </button>
      </section>

      <section className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-frost-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search events by name or invite code..."
            className="w-full rounded-xl border border-white/10 bg-midnight-950/80 py-2.5 pl-9 pr-3 text-xs text-frost-white outline-none focus:border-champagne-400/50"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(['all', 'active', 'matching_open', 'upcoming'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl border px-3 py-2 text-xs font-medium capitalize transition ${
                statusFilter === st
                  ? 'border-champagne-400/50 bg-champagne-400/15 text-champagne-100'
                  : 'border-white/10 bg-midnight-950/70 text-frost-muted hover:text-frost-white'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>
      </section>

      {filteredEvents.length === 0 ? (
        <EmptyState
          title="No matching events"
          description="Try clearing your search filter or create a new gift exchange circle."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredEvents.map((evt) => (
            <EventCard
              key={evt.id}
              event={evt}
              onEdit={openEditModal}
              onCopyInvite={handleCopyInvite}
            />
          ))}
        </div>
      )}

      {/* Create / Edit Event Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingEvent ? 'Edit Exchange Event' : 'Create Exchange Event'}
        subtitle="Changes persist in local frontend state for Phase 2 prototyping."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="evt-name" className="mb-1 block text-xs font-medium text-frost-muted">
                Event Name
              </label>
              <input
                id="evt-name"
                type="text"
                required
                placeholder="e.g. Solstice Design Guild 2026"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3.5 py-2 text-sm text-frost-white outline-none focus:border-champagne-400/50"
              />
            </div>

            <div>
              <label htmlFor="evt-code" className="mb-1 block text-xs font-medium text-frost-muted">
                Invite Code
              </label>
              <input
                id="evt-code"
                type="text"
                placeholder="SOLSTICE-26"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3.5 py-2 font-mono text-sm text-champagne-200 outline-none focus:border-champagne-400/50"
              />
            </div>
          </div>

          <div>
            <label htmlFor="evt-tag" className="mb-1 block text-xs font-medium text-frost-muted">
              Description
            </label>
            <input
              id="evt-tag"
              type="text"
              placeholder="Cozy winter gift mystery for remote teammates"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3.5 py-2 text-sm text-frost-white outline-none focus:border-champagne-400/50"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="evt-min" className="mb-1 block text-xs font-medium text-frost-muted">
                Min Budget
              </label>
              <input
                id="evt-min"
                type="number"
                value={minBudget}
                onChange={(e) => setMinBudget(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3 py-2 text-sm text-frost-white outline-none focus:border-champagne-400/50"
              />
            </div>
            <div>
              <label htmlFor="evt-max" className="mb-1 block text-xs font-medium text-frost-muted">
                Max Budget
              </label>
              <input
                id="evt-max"
                type="number"
                value={maxBudget}
                onChange={(e) => setMaxBudget(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3 py-2 text-sm text-frost-white outline-none focus:border-champagne-400/50"
              />
            </div>
            <div>
              <label htmlFor="evt-status" className="mb-1 block text-xs font-medium text-frost-muted">
                Status
              </label>
              <select
                id="evt-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as EventStatus)}
                className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-2.5 py-2 text-sm text-frost-white outline-none focus:border-champagne-400/50"
              >
                <option value="active">Active</option>
                <option value="matching_open">Matching Open</option>
                <option value="upcoming">Upcoming</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="evt-regdate" className="mb-1 block text-xs font-medium text-frost-muted">
                Reg. Deadline
              </label>
              <input
                id="evt-regdate"
                type="date"
                value={registrationDate}
                onChange={(e) => setRegistrationDate(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3 py-2 text-sm text-frost-white outline-none focus:border-champagne-400/50"
              />
            </div>
            <div>
              <label htmlFor="evt-date" className="mb-1 block text-xs font-medium text-frost-muted">
                Event Date
              </label>
              <input
                id="evt-date"
                type="date"
                value={exchangeDate}
                onChange={(e) => setExchangeDate(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3 py-2 text-sm text-frost-white outline-none focus:border-champagne-400/50"
              />
            </div>
            <div>
              <label htmlFor="evt-reg" className="mb-1 block text-xs font-medium text-frost-muted">
                Location
              </label>
              <input
                id="evt-reg"
                type="text"
                value={regionLabel}
                onChange={(e) => setRegionLabel(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3 py-2 text-sm text-frost-white outline-none focus:border-champagne-400/50"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="rounded-xl border border-white/10 px-4 py-2 text-xs text-frost-muted hover:text-frost-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-champagne-400 to-champagne-500 px-5 py-2 text-xs font-semibold text-midnight-950"
            >
              {editingEvent ? 'Save Changes' : 'Create Event'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
