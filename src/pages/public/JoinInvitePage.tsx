import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  Gift,
  MapPin,
  Sparkles,
  Users,
} from 'lucide-react';
import { FestiveButton } from '@/components/common/FestiveButton';
import { SnowfallBackground } from '@/components/common/SnowfallBackground';
import { WinterPanel } from '@/components/common/WinterPanel';
import type { JoinGroupResponse, PublicExchangeGroup } from '@/core/types';
import { useAuth } from '@/hooks/useAuth';
import { useExchangeState } from '@/hooks/useExchangeState';
import { exchangeClient, IS_LIVE_AWS } from '@/services/exchangeClient';
import { formatCurrency } from '@/utils/formatters';

export const JoinInvitePage: React.FC = () => {
  const { inviteCode = 'WINTER-24' } = useParams();
  const { joinByInvite } = useAuth();
  const { events } = useExchangeState();
  const navigate = useNavigate();

  const normalizedCode = inviteCode.trim().toUpperCase();
  const matchedEvent =
    events.find((evt) => evt.code.toUpperCase() === normalizedCode) ?? events[0];

  const [publicGroup, setPublicGroup] = useState<PublicExchangeGroup | null>(null);
  const [loadingGroup, setLoadingGroup] = useState<boolean>(IS_LIVE_AWS);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [email, setEmail] = useState('');
  const [shippingNote, setShippingNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [joined, setJoined] = useState<JoinGroupResponse | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!IS_LIVE_AWS) {
      setLoadingGroup(false);
      return;
    }
    let active = true;
    setLoadingGroup(true);
    setLoadError(null);
    exchangeClient
      .getPublicGroup(normalizedCode)
      .then((g) => {
        if (active) setPublicGroup(g);
      })
      .catch((err) => {
        if (active) setLoadError(err instanceof Error ? err.message : 'Invite not found.');
      })
      .finally(() => {
        if (active) setLoadingGroup(false);
      });
    return () => {
      active = false;
    };
  }, [normalizedCode]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);

    try {
      if (IS_LIVE_AWS) {
        const res = await exchangeClient.joinGroup(normalizedCode, {
          name,
          city,
          email: email.trim() || undefined,
          shippingNote: shippingNote.trim() || undefined,
        });
        setJoined(res);
      } else {
        await joinByInvite(normalizedCode, name, email);
        navigate('/app');
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not join exchange.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyToken = async () => {
    if (!joined) return;
    const url = `${window.location.origin}${joined.revealPath}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const displayName = publicGroup?.name ?? matchedEvent.name;
  const displayMin = publicGroup?.budgetMin ?? matchedEvent.giftBudget.min;
  const displayMax = publicGroup?.budgetMax ?? matchedEvent.giftBudget.max;
  const displayCurrency = publicGroup?.currency ?? matchedEvent.giftBudget.currency ?? 'USD';
  const displayCount = publicGroup?.participantCount ?? matchedEvent.participantCount;
  const displayDate = publicGroup?.exchangeDate ?? 'Dec 24';
  const joinClosed = IS_LIVE_AWS && publicGroup !== null && !publicGroup.joinOpen;

  return (
    <div className="sky-grid-bg relative flex min-h-screen items-center justify-center px-4 py-10 text-[#18384A]">
      <SnowfallBackground density="normal" />

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 w-full max-w-xl"
      >
        <WinterPanel
          title={joined ? `You're In, ${joined.participant.name}!` : `You're Invited to ${displayName}`}
          subtitle={
            joined
              ? 'Save your private reveal token — shown once and never visible to the organizer.'
              : IS_LIVE_AWS
                ? 'Join securely and receive your own private reveal token.'
                : matchedEvent.tagline
          }
          badge={`INVITE · ${normalizedCode}`}
          icon={Sparkles}
          decoration="gift"
          headerSize="hero"
          headerAction={
            <Link
              to="/reveal"
              className="rounded-md border-2 border-[#355F63] bg-[#FFFDF2] px-2.5 py-1 text-[11px] font-bold text-[#18384A] hover:bg-[#C8EFED]"
            >
              Already joined?
            </Link>
          }
          bodyClassName="space-y-5 p-6 sm:p-7"
        >
          {loadingGroup ? (
            <p className="text-sm font-medium text-[#55717A]">Loading exchange invite details...</p>
          ) : loadError ? (
            <div className="space-y-4">
              <div className="flex items-start gap-2 rounded-lg border-2 border-[#D98287] bg-[#FDECEE] p-3.5 text-sm font-medium text-[#9E2D33]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{loadError}</span>
              </div>
              <Link
                to="/"
                className="inline-flex items-center gap-2 text-xs font-bold text-[#355F63] hover:text-[#D94B4B] hover:underline"
              >
                Return home
              </Link>
            </div>
          ) : joined ? (
            <div className="space-y-5">
              <div className="flex items-start gap-3 rounded-lg border-2 border-[#73B8A3] bg-[#E4F6F0] p-4">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#1E5C4B]" />
                <div>
                  <p className="text-sm font-bold text-[#1E5C4B]">Registration Complete</p>
                  <p className="mt-1 text-xs font-medium text-[#18384A]">
                    Keep this token safe — you will need it to add your wishlist and open your match
                    envelope after the draw.
                  </p>
                </div>
              </div>

              <div className="rounded-lg border-2 border-[#355F63] bg-[#EFFBFC] p-4 shadow-[3px_3px_0_#8BC5CA]">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#55717A]">
                  Your Private Reveal Token
                </p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <code className="font-mono text-lg font-black text-[#18384A]">
                    {joined.token}
                  </code>
                  <FestiveButton type="button" variant="snow" size="sm" onClick={() => void handleCopyToken()}>
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#1E5C4B]" />
                        Copied Link
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Reveal Link
                      </>
                    )}
                  </FestiveButton>
                </div>
              </div>

              <Link to={joined.revealPath} className="block">
                <FestiveButton type="button" variant="crimson" size="lg" className="w-full">
                  <Gift className="h-4 w-4" />
                  Go to My Wishlist &amp; Reveal Envelope
                </FestiveButton>
              </Link>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2.5 text-xs">
                <div className="rounded-lg border-2 border-[#9FD1CE] bg-[#EFFBFC] p-3">
                  <Users className="h-4 w-4 text-[#355F63]" />
                  <p className="mt-1.5 font-bold text-[#18384A]">{displayCount} Guests</p>
                  <p className="text-[11px] font-medium text-[#55717A]">
                    {IS_LIVE_AWS ? 'Joined So Far' : 'Mock Circle'}
                  </p>
                </div>
                <div className="rounded-lg border-2 border-[#9FD1CE] bg-[#EFFBFC] p-3">
                  <Coins className="h-4 w-4 text-[#7A5710]" />
                  <p className="mt-1.5 font-bold text-[#18384A]">
                    {formatCurrency(displayMin, displayCurrency)}–
                    {formatCurrency(displayMax, displayCurrency)}
                  </p>
                  <p className="text-[11px] font-medium text-[#55717A]">Gift Budget</p>
                </div>
                <div className="rounded-lg border-2 border-[#9FD1CE] bg-[#EFFBFC] p-3">
                  <Calendar className="h-4 w-4 text-[#B83A45]" />
                  <p className="mt-1.5 font-bold text-[#18384A]">{displayDate}</p>
                  <p className="text-[11px] font-medium text-[#55717A]">Exchange Date</p>
                </div>
              </div>

              {joinClosed ? (
                <div className="rounded-lg border-2 border-[#D9B66E] bg-[#FFF6DC] p-4 text-sm font-semibold text-[#7A5710]">
                  Joining is currently closed for this exchange (matching may already be complete).
                </div>
              ) : (
                <form onSubmit={handleJoin} className="space-y-4 border-t-2 border-[#9FD1CE] pt-5">
                  {submitError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-lg border-2 border-[#D98287] bg-[#FDECEE] p-3 text-xs font-semibold text-[#9E2D33]"
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="join-name" className="mb-1.5 block text-xs font-bold text-[#355F63]">
                        Your Name
                      </label>
                      <input
                        id="join-name"
                        type="text"
                        required
                        placeholder="Aarav Mehta"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="snow-input"
                      />
                    </div>
                    <div>
                      <label htmlFor="join-city" className="mb-1.5 block text-xs font-bold text-[#355F63]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" /> City
                        </span>
                      </label>
                      <input
                        id="join-city"
                        type="text"
                        placeholder="Mumbai, Maharashtra"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="snow-input"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="join-email" className="mb-1.5 block text-xs font-bold text-[#355F63]">
                      Email Address {IS_LIVE_AWS ? '(optional — stored hashed, never shown)' : ''}
                    </label>
                    <input
                      id="join-email"
                      type="email"
                      required={!IS_LIVE_AWS}
                      placeholder="aarav@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="snow-input"
                    />
                  </div>

                  {IS_LIVE_AWS && (
                    <div>
                      <label htmlFor="join-note" className="mb-1.5 block text-xs font-bold text-[#355F63]">
                        Shipping / Delivery Note (private — shown only to your Santa)
                      </label>
                      <input
                        id="join-note"
                        type="text"
                        placeholder="Leave at security desk"
                        value={shippingNote}
                        onChange={(e) => setShippingNote(e.target.value)}
                        className="snow-input"
                      />
                    </div>
                  )}

                  <FestiveButton
                    type="submit"
                    variant="crimson"
                    size="lg"
                    disabled={submitting}
                    className="w-full"
                  >
                    <Gift className="h-4 w-4" />
                    {submitting
                      ? 'Joining Exchange...'
                      : IS_LIVE_AWS
                        ? 'Accept Invitation & Get Secret Token'
                        : 'Accept Invitation & Enter Portal (Demo)'}
                  </FestiveButton>
                </form>
              )}
            </>
          )}
        </WinterPanel>
      </motion.div>
    </div>
  );
};
