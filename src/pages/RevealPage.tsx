import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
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
import { ChristmasCard } from '@/components/common/ChristmasCard';
import { EmptyState } from '@/components/common/EmptyState';
import { FestiveButton } from '@/components/common/FestiveButton';
import { LoadingState } from '@/components/common/LoadingState';
import { PageHeader } from '@/components/common/PageHeader';
import { WinterPanel } from '@/components/common/WinterPanel';
import type {
  GiftStatus,
  ParticipantRevealView,
  WishlistItem,
  WishlistPriority,
} from '@/core/types';
import { exchangeClient, IS_LIVE_AWS } from '@/services/exchangeClient';
import {
  clearActiveParticipantSession,
  setActiveParticipantSession,
} from '@/services/giftGenieClient';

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
  const [activeToken, setActiveToken] = useState(initialToken);
  const [view, setView] = useState<ParticipantRevealView | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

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
        setActiveToken(token.trim().toUpperCase());
        setActiveParticipantSession({
          eventCode: res.group.code,
          token: res.me.token ?? token.trim().toUpperCase(),
        });
        setCityInput(res.me.city);
        setShippingNoteInput(res.me.shippingNote ?? '');
      } catch (err) {
        setView(null);
        clearActiveParticipantSession();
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
    setSearchParams(cleanCode && cleanToken ? { code: cleanCode, token: cleanToken } : {});
    void loadReveal(cleanCode, cleanToken, false);
  };

  const handleOpenEnvelope = async () => {
    if (!view || !activeToken) return;
    setBusy(true);
    setError(null);
    try {
      const res = await exchangeClient.fetchRevealView(view.group.code, activeToken, true);
      setView(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to open envelope.');
    } finally {
      setBusy(false);
    }
  };

  const handleGiftStatusChange = async (status: GiftStatus) => {
    if (!view || !activeToken) return;
    setBusy(true);
    setError(null);
    try {
      const res = await exchangeClient.updateMyGiftStatus(
        view.group.code,
        activeToken,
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
    if (!view || !activeToken) return;
    setBusy(true);
    setError(null);
    setSavedNotice(null);
    try {
      const res = await exchangeClient.updateMyWishlist(
        view.group.code,
        activeToken,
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

  if (loading && !view) {
    return (
      <div className="mx-auto max-w-lg py-10">
        <LoadingState label="Unsealing your private Secret Santa envelope..." />
      </div>
    );
  }

  if (!view) {
    return (
      <div className="mx-auto max-w-lg py-4">
        <WinterPanel
          title="Reveal My Match"
          subtitle="Enter your Group Code and personal Secret Token to unlock your assigned recipient."
          badge="Participant Envelope"
          icon={MailOpen}
          decoration="gift"
          headerSize="hero"
          bodyClassName="space-y-5 p-6"
        >
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[#BD454B]/45 bg-[#BD454B]/20 px-3.5 py-2.5 text-xs text-[#F4E9D7]"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E58A8F]" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLookupSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="reveal-code"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#AAB5C3]"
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
                className="snow-input uppercase placeholder:normal-case"
              />
            </div>

            <div>
              <label
                htmlFor="reveal-token"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#AAB5C3]"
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
                className="snow-input uppercase placeholder:normal-case"
              />
            </div>

            <FestiveButton
              type="submit"
              variant="crimson"
              size="lg"
              disabled={loading}
              className="w-full"
            >
              <span>{loading ? 'Unlocking...' : 'Open Secret Envelope'}</span>
              <ArrowRight className="h-4 w-4" />
            </FestiveButton>
          </form>

          {!IS_LIVE_AWS && (
            <ChristmasCard className="p-4">
              <p className="text-xs font-semibold text-[#AAB5C3]">
                Demo Mode quick switch (Group: WINTER-24):
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {SAMPLE_TOKENS.map((s) => (
                  <button
                    key={s.token}
                    type="button"
                    onClick={() => handlePickSample(s.token)}
                    className="rounded-lg border border-[#A9C9DB]/20 bg-[#172638] px-2.5 py-1 text-xs font-medium text-[#F3F5F7] transition hover:border-[#F4E9D7]/45 hover:text-[#F4E9D7]"
                  >
                    {s.name} ({s.city})
                  </button>
                ))}
              </div>
            </ChristmasCard>
          )}
        </WinterPanel>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        badge={`${view.group.code} · ${view.group.name}`}
        title={`Greetings, ${view.me.name}`}
        subtitle={`Location: ${view.me.city || 'City unset'} · Budget ${view.group.budgetMin}–${view.group.budgetMax} ${view.group.currency} · Ship by ${view.group.exchangeDate}`}
        icon={Gift}
        decoration="ornament"
        actions={
          <FestiveButton
            type="button"
            variant="ice"
            size="sm"
            onClick={() => {
              setView(null);
              setSearchParams({});
            }}
          >
            Switch Token
          </FestiveButton>
        }
      />

      {view.me.status === 'dropped' && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#BD454B]/45 bg-[#BD454B]/20 px-4 py-3 text-sm text-[#F4E9D7]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E58A8F]" />
          <span>
            You are currently marked as dropped out of this exchange. Contact the organizer if this
            was a mistake.
          </span>
        </div>
      )}

      {view.me.status === 'active' && view.me.matchUpdatedByDropout && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#D9B66E]/40 bg-[#D9B66E]/10 px-4 py-3 text-sm text-[#F4E9D7]">
          <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-[#D9B66E]" />
          <span>
            <strong>Match updated safely:</strong> Someone dropped out of the group, so your
            recipient was updated automatically without spoiling anyone else&apos;s draw.
          </span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[#BD454B]/45 bg-[#BD454B]/20 px-4 py-3 text-sm text-[#F4E9D7]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E58A8F]" />
          <span>{error}</span>
        </div>
      )}

      {savedNotice && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-[#2E7261]/55 bg-[#21453B]/45 px-4 py-3 text-sm text-[#E4F7F1]"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7AD0B8]" />
          <span>{savedNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <WinterPanel
          title="Your Secret Match"
          icon={Lock}
          decoration="tree"
          className="lg:col-span-6"
          headerAction={
            <span className="inline-flex items-center gap-1 rounded-full border border-[#2E7261]/55 bg-[#21453B]/50 px-2.5 py-0.5 text-[10px] font-semibold text-[#9DE0CC]">
              Private to token
            </span>
          }
        >
          {view.me.status === 'dropped' ? (
            <EmptyState
              icon={AlertTriangle}
              title="Envelope Closed"
              description="Your match slot was closed when you dropped out of this exchange."
            />
          ) : view.group.status === 'setup' || !view.recipient ? (
            <EmptyState
              icon={Gift}
              title="Waiting for the Organizer Draw"
              description="Add your favorite wishlist items on the right so your Secret Santa receives great ideas as soon as the draw is sealed."
            />
          ) : !view.me.revealedAt ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-2xl border border-[#F4E9D7]/20 bg-[#111B2A] p-8 text-center"
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#F4E9D7]/30 bg-[#BD454B] text-[#F4E9D7] shadow-crimson">
                <Gift className="h-8 w-8" />
              </div>
              <h3 className="mt-5 font-display text-2xl font-semibold text-[#F3F5F7]">
                Your Envelope Is Sealed
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#AAB5C3]">
                Only you can break this seal. Opening logs that you&apos;ve viewed your recipient
                without exposing them to anyone else.
              </p>
              <FestiveButton
                type="button"
                variant="crimson"
                size="lg"
                onClick={() => void handleOpenEnvelope()}
                disabled={busy}
                className="mt-6"
              >
                <MailOpen className="h-4 w-4" />
                Tap to Reveal Your Match
              </FestiveButton>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-5"
            >
              <ChristmasCard frostCap className="p-5">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#9DE0CC]">
                  You Are Buying For
                </p>
                <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-2xl font-semibold text-[#F3F5F7]">
                    {view.recipient.name}
                  </h3>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#A9C9DB]/25 bg-[#172638] px-3 py-1 text-xs font-semibold text-[#A9C9DB]">
                    <MapPin className="h-3.5 w-3.5" />
                    {view.recipient.city || 'City not set'}
                  </span>
                </div>
                {view.recipient.shippingNote && (
                  <p className="mt-3 rounded-xl border border-[#A9C9DB]/15 bg-[#172638] px-3.5 py-2.5 text-xs text-[#AAB5C3]">
                    <strong className="text-[#F3F5F7]">Shipping note:</strong>{' '}
                    {view.recipient.shippingNote}
                  </p>
                )}
              </ChristmasCard>

              <div>
                <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#A9C9DB]">
                  {view.recipient.name}&apos;s Private Wishlist
                </h4>
                {view.recipient.wishlist.length === 0 ? (
                  <p className="mt-2.5 rounded-xl border border-dashed border-[#A9C9DB]/20 bg-[#111B2A] p-4 text-xs text-[#AAB5C3]">
                    {view.recipient.name} hasn&apos;t added wishlist items yet. Check back soon!
                  </p>
                ) : (
                  <ul className="mt-2.5 space-y-2.5">
                    {view.recipient.wishlist.map((item) => (
                      <li
                        key={item.id}
                        className="rounded-xl border border-[#A9C9DB]/15 bg-[#111B2A] p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-[#F3F5F7]">{item.title}</p>
                            {item.note && (
                              <p className="mt-0.5 text-xs text-[#AAB5C3]">{item.note}</p>
                            )}
                          </div>
                          <span className="shrink-0 rounded-lg border border-[#F4E9D7]/20 bg-[#172638] px-2 py-0.5 font-mono text-xs font-semibold text-[#F4E9D7]">
                            ~{item.estimatedPrice} {view.group.currency}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center gap-2">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                              item.priority === 'must-have'
                                ? 'border-[#BD454B]/40 bg-[#BD454B]/20 text-[#F4E9D7]'
                                : 'border-[#A9C9DB]/20 bg-[#172638] text-[#AAB5C3]'
                            }`}
                          >
                            {item.priority === 'must-have' ? 'Top Pick' : 'Nice to have'}
                          </span>
                          {item.url && (
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#A9C9DB] hover:underline"
                            >
                              View link
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="border-t border-[#A9C9DB]/10 pt-4">
                <div className="flex items-center justify-between text-xs text-[#AAB5C3]">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#A9C9DB]">
                    My Gift Progress
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    Due {view.group.exchangeDate}
                  </span>
                </div>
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
                        className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          active
                            ? 'border-[#2E7261]/60 bg-[#21453B]/60 text-[#9DE0CC]'
                            : 'border-[#A9C9DB]/15 bg-[#111B2A] text-[#AAB5C3] hover:text-[#F3F5F7]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </WinterPanel>

        <div className="space-y-6 lg:col-span-6">
          <WinterPanel
            title="My City & Delivery Note"
            subtitle="Only your assigned Secret Santa can view this note."
            icon={MapPin}
            decoration="candy"
          >
            <form onSubmit={handleSaveShippingDetails} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#AAB5C3]">My City</label>
                  <input
                    type="text"
                    value={cityInput}
                    onChange={(e) => setCityInput(e.target.value)}
                    className="snow-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#AAB5C3]">
                    Shipping / Allergy Note
                  </label>
                  <input
                    type="text"
                    value={shippingNoteInput}
                    onChange={(e) => setShippingNoteInput(e.target.value)}
                    placeholder="e.g. Leave with concierge"
                    className="snow-input"
                  />
                </div>
              </div>
              <FestiveButton type="submit" variant="ice" size="sm" disabled={busy}>
                Save Note
              </FestiveButton>
            </form>
          </WinterPanel>

          <WinterPanel
            title="My Private Wishlist"
            subtitle={`Keep ideas near ${view.group.budgetMin}–${view.group.budgetMax} ${view.group.currency}.`}
            icon={Gift}
            decoration="gift"
          >
            <form onSubmit={handleAddWishlistItem} className="space-y-2.5">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={itemTitle}
                  onChange={(e) => setItemTitle(e.target.value)}
                  placeholder="Gift idea (e.g. Ceramic mug)"
                  className="snow-input sm:col-span-2"
                />
                <input
                  type="number"
                  min={1}
                  value={itemPrice}
                  onChange={(e) => setItemPrice(e.target.value)}
                  placeholder="Est. price"
                  className="snow-input"
                />
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  value={itemNote}
                  onChange={(e) => setItemNote(e.target.value)}
                  placeholder="Size, color, or note"
                  className="snow-input text-xs"
                />
                <input
                  type="url"
                  value={itemUrl}
                  onChange={(e) => setItemUrl(e.target.value)}
                  placeholder="Optional product URL"
                  className="snow-input text-xs"
                />
                <select
                  value={itemPriority}
                  onChange={(e) => setItemPriority(e.target.value as WishlistPriority)}
                  className="snow-input text-xs"
                >
                  <option value="must-have">Top Pick</option>
                  <option value="nice-to-have">Nice to have</option>
                </select>
              </div>

              <FestiveButton
                type="submit"
                variant="snow"
                size="sm"
                disabled={busy || !itemTitle.trim()}
                className="w-full"
              >
                <Plus className="h-3.5 w-3.5" />
                Add to My Wishlist
              </FestiveButton>
            </form>

            <ul className="mt-5 space-y-2.5">
              {view.me.wishlist.length === 0 ? (
                <li className="rounded-xl border border-dashed border-[#A9C9DB]/20 bg-[#111B2A] p-5 text-center text-xs text-[#AAB5C3]">
                  No wishlist items yet. Add 2–3 ideas above!
                </li>
              ) : (
                view.me.wishlist.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-[#A9C9DB]/15 bg-[#111B2A] p-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#F3F5F7]">{item.title}</span>
                        <span className="rounded border border-[#F4E9D7]/20 bg-[#172638] px-1.5 py-0.5 font-mono text-xs font-semibold text-[#F4E9D7]">
                          ~{item.estimatedPrice} {view.group.currency}
                        </span>
                      </div>
                      {item.note && (
                        <p className="mt-0.5 text-xs text-[#AAB5C3]">{item.note}</p>
                      )}
                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#A9C9DB] hover:underline"
                        >
                          Product link
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRemoveWishlistItem(item.id)}
                      aria-label={`Remove ${item.title}`}
                      className="rounded-lg p-1.5 text-[#AAB5C3] hover:bg-[#BD454B]/20 hover:text-[#F4E9D7]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))
              )}
            </ul>
          </WinterPanel>
        </div>
      </div>
    </div>
  );
};
