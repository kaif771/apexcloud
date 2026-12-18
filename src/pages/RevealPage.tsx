import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Gift,
  Lock,
  MailOpen,
  MapPin,
  PackageCheck,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import type {
  GiftStatus,
  ParticipantRevealView,
  WishlistItem,
  WishlistPriority,
} from '@/core/types';
import { exchangeClient, IS_LIVE_AWS } from '@/services/exchangeClient';

const SAMPLE_TOKENS = [
  { name: 'Maya', city: 'Seattle', token: 'ELF-MAYA' },
  { name: 'Liam', city: 'Austin', token: 'ELF-LIAM' },
  { name: 'Priya', city: 'Toronto', token: 'ELF-PRIYA' },
  { name: 'Noah', city: 'Brooklyn', token: 'ELF-NOAH' },
  { name: 'Sofia', city: 'Chicago', token: 'ELF-SOFIA' },
  { name: 'Ethan', city: 'Denver', token: 'ELF-ETHAN' },
];

export const RevealPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCode = searchParams.get('code') ?? '';
  const initialToken = searchParams.get('token') ?? '';

  const [codeInput, setCodeInput] = useState(initialCode);
  const [tokenInput, setTokenInput] = useState(initialToken);
  const [view, setView] = useState<ParticipantRevealView | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Wishlist editor state
  const [cityInput, setCityInput] = useState('');
  const [shippingNoteInput, setShippingNoteInput] = useState('');
  const [itemTitle, setItemTitle] = useState('');
  const [itemPrice, setItemPrice] = useState('30');
  const [itemUrl, setItemUrl] = useState('');
  const [itemNote, setItemNote] = useState('');
  const [itemPriority, setItemPriority] = useState<WishlistPriority>('must-have');

  const loadReveal = useCallback(
    async (code: string, token: string, markRevealed = false) => {
      if (!code.trim() || !token.trim()) return;
      setLoading(true);
      setError(null);
      try {
        const res = await exchangeClient.fetchRevealView(code, token, markRevealed);
        setView(res);
        setCityInput(res.me.city);
        setShippingNoteInput(res.me.shippingNote ?? '');
      } catch (err) {
        setView(null);
        setError(err instanceof Error ? err.message : 'Unable to open reveal.');
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (initialCode && initialToken) {
      setCodeInput(initialCode);
      setTokenInput(initialToken);
      void loadReveal(initialCode, initialToken, false);
    }
  }, [initialCode, initialToken, loadReveal]);

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = codeInput.trim().toUpperCase();
    const cleanToken = tokenInput.trim().toUpperCase();
    setSearchParams(
      cleanCode && cleanToken ? { code: cleanCode, token: cleanToken } : {},
    );
    void loadReveal(cleanCode, cleanToken, false);
  };

  const handleOpenEnvelope = async () => {
    if (!view) return;
    setBusy(true);
    setError(null);
    try {
      const res = await exchangeClient.fetchRevealView(
        view.group.code,
        view.me.token,
        true,
      );
      setView(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to open envelope.');
    } finally {
      setBusy(false);
    }
  };

  const handleGiftStatusChange = async (status: GiftStatus) => {
    if (!view) return;
    setBusy(true);
    setError(null);
    try {
      const res = await exchangeClient.updateMyGiftStatus(
        view.group.code,
        view.me.token,
        status,
      );
      setView(res);
      setSavedNotice('Gift progress updated (your recipient stays secret!).');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update gift status.');
    } finally {
      setBusy(false);
    }
  };

  const saveWishlistAndShipping = async (
    nextWishlist: WishlistItem[],
    message: string,
  ) => {
    if (!view) return;
    setBusy(true);
    setError(null);
    setSavedNotice(null);
    try {
      const res = await exchangeClient.updateMyWishlist(
        view.group.code,
        view.me.token,
        nextWishlist,
        shippingNoteInput,
        cityInput,
      );
      setView(res);
      setSavedNotice(message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save wishlist.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddWishlistItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!view || !itemTitle.trim()) return;
    const newItem: WishlistItem = {
      id: `w-${Date.now().toString(36)}`,
      title: itemTitle.trim(),
      estimatedPrice: Number(itemPrice) || 0,
      url: itemUrl.trim() || undefined,
      note: itemNote.trim() || undefined,
      priority: itemPriority,
    };
    setItemTitle('');
    setItemPrice('30');
    setItemUrl('');
    setItemNote('');
    await saveWishlistAndShipping(
      [...view.me.wishlist, newItem],
      'Added to your private wishlist.',
    );
  };

  const handleRemoveWishlistItem = async (id: string) => {
    if (!view) return;
    await saveWishlistAndShipping(
      view.me.wishlist.filter((w) => w.id !== id),
      'Wishlist item removed.',
    );
  };

  const handleSaveShippingDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!view) return;
    await saveWishlistAndShipping(view.me.wishlist, 'City and shipping notes saved.');
  };

  const handlePickSample = (token: string) => {
    setCodeInput('WINTER-24');
    setTokenInput(token);
    setSearchParams({ code: 'WINTER-24', token });
    void loadReveal('WINTER-24', token, false);
  };

  if (!view) {
    return (
      <div className="mx-auto max-w-lg">
        <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm sm:p-8">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#059669]">
              Participant Envelope
            </span>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#059669]">
              <MailOpen className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>

          <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-[#0F172A]">
            Reveal My Match
          </h1>
          <p className="mt-1.5 text-sm text-[#475569]">
            Enter the Group Code and your personal Secret Token to unlock your recipient and manage
            your private wishlist.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#B91C1C]"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLookupSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="reveal-code"
                className="block text-xs font-semibold uppercase tracking-wide text-[#475569]"
              >
                Group Code
              </label>
              <input
                id="reveal-code"
                type="text"
                required
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="e.g. WINTER-24"
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm uppercase text-[#0F172A] focus:border-[#059669] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="reveal-token"
                className="block text-xs font-semibold uppercase tracking-wide text-[#475569]"
              >
                Secret Token
              </label>
              <input
                id="reveal-token"
                type="text"
                required
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="e.g. ELF-MAYA"
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm uppercase text-[#0F172A] focus:border-[#059669] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#059669] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#047857] disabled:opacity-50"
            >
              <span>{loading ? 'Unlocking...' : 'Open Envelope'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          {!IS_LIVE_AWS && (
            <div className="mt-6 border-t border-[#E2E8F0] pt-4">
              <p className="text-xs font-semibold text-[#64748B]">
                Demo Mode quick switch (Group: WINTER-24):
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SAMPLE_TOKENS.map((s) => (
                  <button
                    key={s.token}
                    type="button"
                    onClick={() => handlePickSample(s.token)}
                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#475569] hover:border-[#059669] hover:text-[#059669]"
                  >
                    {s.name} ({s.city})
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-[#059669]">
              {view.group.code}
            </span>
            <h1 className="text-xl font-extrabold tracking-tight text-[#0F172A] sm:text-2xl">
              Hi, {view.me.name}
            </h1>
            <span className="inline-flex items-center gap-1 text-xs text-[#64748B]">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {view.me.city || 'City unset'}
            </span>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[#475569]">
            <span className="font-semibold text-[#0F172A]">{view.group.name}</span>
            <span>·</span>
            <span>
              Budget:{' '}
              <strong className="text-[#0F172A]">
                {view.group.budgetMin}–{view.group.budgetMax} {view.group.currency}
              </strong>
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
              Ship by {view.group.exchangeDate}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setView(null);
            setSearchParams({});
          }}
          className="self-start rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#475569] hover:text-[#0F172A] sm:self-auto"
        >
          Switch Token
        </button>
      </div>

      {/* Notices */}
      {view.me.status === 'dropped' && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#B91C1C]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            You are currently marked as dropped out of this exchange. Contact the organizer if this
            was a mistake.
          </span>
        </div>
      )}

      {view.me.status === 'active' && view.me.matchUpdatedByDropout && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-[#92400E]">
          <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" aria-hidden="true" />
          <span>
            <strong>Match updated safely:</strong> Someone dropped out of the group, so your
            recipient was updated automatically without spoiling anyone else&apos;s draw.
          </span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#B91C1C]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {savedNotice && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-[#047857]"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* Main 2-Column Participant Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Secret Match Envelope */}
        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0F172A]">Your Secret Match</h2>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B]">
                <Lock className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                Private to your token
              </span>
            </div>

            {view.me.status === 'dropped' ? (
              <p className="mt-4 text-sm text-[#475569]">
                Your match slot was closed when you dropped out.
              </p>
            ) : view.group.status === 'setup' || !view.recipient ? (
              <div className="mt-6 rounded-xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center">
                <Gift className="mx-auto h-8 w-8 text-[#D97706]" aria-hidden="true" />
                <p className="mt-3 text-sm font-bold text-[#0F172A]">
                  Waiting for the organizer to run the draw
                </p>
                <p className="mt-1 text-xs text-[#475569]">
                  Fill out your wishlist on the right so your Secret Santa has great ideas ready!
                </p>
              </div>
            ) : !view.me.revealedAt ? (
              <div className="mt-6 rounded-2xl border border-red-200 bg-gradient-to-b from-red-50/70 to-[#FFFFFF] p-8 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#DC2626] text-white shadow-sm">
                  <Gift className="h-7 w-7" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-lg font-extrabold text-[#0F172A]">
                  Your Envelope Is Sealed
                </h3>
                <p className="mt-1.5 text-xs text-[#475569]">
                  Only you can open this. Clicking below logs that you&apos;ve viewed your match.
                </p>
                <button
                  type="button"
                  onClick={() => void handleOpenEnvelope()}
                  disabled={busy}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#DC2626] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#B91C1C] disabled:opacity-50"
                >
                  <MailOpen className="h-4 w-4" aria-hidden="true" />
                  Tap to Reveal Your Match
                </button>
              </div>
            ) : (
              <div className="mt-5 space-y-5">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#059669]">
                    You Are Buying For
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-2xl font-extrabold text-[#0F172A]">
                      {view.recipient.name}
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-[#FFFFFF] px-3 py-1 text-xs font-semibold text-[#0F172A]">
                      <MapPin className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                      {view.recipient.city || 'City not set'}
                    </span>
                  </div>
                  {view.recipient.shippingNote && (
                    <p className="mt-2.5 rounded-xl border border-emerald-200/80 bg-[#FFFFFF] px-3 py-2 text-xs text-[#475569]">
                      <strong className="text-[#0F172A]">Shipping note:</strong>{' '}
                      {view.recipient.shippingNote}
                    </p>
                  )}
                </div>

                {/* Recipient's Wishlist */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wide text-[#475569]">
                    {view.recipient.name}&apos;s Private Wishlist
                  </h4>
                  {view.recipient.wishlist.length === 0 ? (
                    <p className="mt-2 rounded-xl border border-dashed border-[#E2E8F0] p-4 text-xs text-[#64748B]">
                      {view.recipient.name} hasn&apos;t added wishlist items yet. Check back soon!
                    </p>
                  ) : (
                    <ul className="mt-2.5 space-y-2.5">
                      {view.recipient.wishlist.map((item) => (
                        <li
                          key={item.id}
                          className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-bold text-[#0F172A]">{item.title}</p>
                              {item.note && (
                                <p className="mt-0.5 text-xs text-[#475569]">{item.note}</p>
                              )}
                            </div>
                            <span className="shrink-0 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-2 py-0.5 text-xs font-bold text-[#0F172A]">
                              ~{item.estimatedPrice} {view.group.currency}
                            </span>
                          </div>
                          <div className="mt-2 flex items-center gap-2">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                item.priority === 'must-have'
                                  ? 'bg-red-50 text-[#DC2626]'
                                  : 'bg-slate-200/70 text-[#475569]'
                              }`}
                            >
                              {item.priority === 'must-have' ? 'Top Pick' : 'Nice to have'}
                            </span>
                            {item.url && (
                              <a
                                href={item.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669] hover:underline"
                              >
                                View link
                                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                              </a>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Gift Readiness Toggle */}
                <div className="border-t border-[#E2E8F0] pt-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#475569]">
                    My Gift Progress (Anonymous to Group)
                  </p>
                  <div className="mt-2.5 grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'pending', label: 'Planning', icon: Gift },
                        { id: 'purchased', label: 'Purchased', icon: ShoppingBag },
                        { id: 'shipped', label: 'Shipped', icon: PackageCheck },
                      ] as const
                    ).map((opt) => {
                      const Icon = opt.icon;
                      const active = view.me.giftStatus === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={busy}
                          onClick={() => void handleGiftStatusChange(opt.id)}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                            active
                              ? 'border-[#059669] bg-emerald-50 text-[#059669]'
                              : 'border-[#E2E8F0] bg-[#FFFFFF] text-[#475569] hover:bg-[#F8FAFC]'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: My Private Wishlist & Shipping Info */}
        <div className="lg:col-span-6 space-y-6">
          {/* City & Shipping Note */}
          <form
            onSubmit={handleSaveShippingDetails}
            className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0F172A]">
                My City &amp; Delivery Note
              </h2>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
              >
                Save Note
              </button>
            </div>
            <p className="text-xs text-[#475569]">
              Only your assigned Secret Santa can see your delivery note.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#475569]">My City</label>
                <input
                  type="text"
                  value={cityInput}
                  onChange={(e) => setCityInput(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569]">
                  Shipping / Allergy Note
                </label>
                <input
                  type="text"
                  value={shippingNoteInput}
                  onChange={(e) => setShippingNoteInput(e.target.value)}
                  placeholder="e.g. Leave with concierge, no nuts"
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A]"
                />
              </div>
            </div>
          </form>

          {/* My Wishlist Items */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm">
            <h2 className="text-base font-bold text-[#0F172A]">My Private Wishlist</h2>
            <p className="mt-1 text-xs text-[#475569]">
              Keep items near the {view.group.budgetMin}–{view.group.budgetMax}{' '}
              {view.group.currency} group budget.
            </p>

            <form onSubmit={handleAddWishlistItem} className="mt-4 space-y-2.5">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={itemTitle}
                  onChange={(e) => setItemTitle(e.target.value)}
                  placeholder="Gift idea (e.g. Ceramic mug)"
                  className="sm:col-span-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A]"
                />
                <input
                  type="number"
                  min={1}
                  value={itemPrice}
                  onChange={(e) => setItemPrice(e.target.value)}
                  placeholder="Est. price"
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A]"
                />
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  value={itemNote}
                  onChange={(e) => setItemNote(e.target.value)}
                  placeholder="Size, color, or note"
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A]"
                />
                <input
                  type="url"
                  value={itemUrl}
                  onChange={(e) => setItemUrl(e.target.value)}
                  placeholder="Optional product URL"
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A]"
                />
                <select
                  value={itemPriority}
                  onChange={(e) => setItemPriority(e.target.value as WishlistPriority)}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-xs font-medium text-[#0F172A]"
                >
                  <option value="must-have">Top Pick</option>
                  <option value="nice-to-have">Nice to have</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={busy || !itemTitle.trim()}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1E293B] disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add to My Wishlist
              </button>
            </form>

            <ul className="mt-5 space-y-2.5">
              {view.me.wishlist.length === 0 ? (
                <li className="rounded-xl border border-dashed border-[#E2E8F0] p-4 text-center text-xs text-[#64748B]">
                  No wishlist items yet. Add 2–3 ideas above!
                </li>
              ) : (
                view.me.wishlist.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#0F172A]">{item.title}</span>
                        <span className="rounded bg-[#FFFFFF] px-1.5 py-0.5 text-xs font-semibold text-[#475569] border border-[#E2E8F0]">
                          ~{item.estimatedPrice} {view.group.currency}
                        </span>
                      </div>
                      {item.note && (
                        <p className="mt-0.5 text-xs text-[#475569]">{item.note}</p>
                      )}
                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#059669] hover:underline"
                        >
                          Product link
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRemoveWishlistItem(item.id)}
                      aria-label={`Remove ${item.title}`}
                      className="rounded-lg p-1.5 text-[#64748B] hover:bg-red-50 hover:text-[#DC2626]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
