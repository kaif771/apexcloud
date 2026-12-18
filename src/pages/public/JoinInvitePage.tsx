import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, Coins, Gift, Sparkles, Users } from 'lucide-react';
import { SnowParticles } from '@/components/common/SnowParticles';
import { useAuth } from '@/hooks/useAuth';
import { useExchangeState } from '@/hooks/useExchangeState';
import { formatCurrency } from '@/utils/formatters';

export const JoinInvitePage: React.FC = () => {
  const { inviteCode = 'AURORA-26' } = useParams();
  const { joinByInvite } = useAuth();
  const { events } = useExchangeState();
  const navigate = useNavigate();

  const normalizedCode = inviteCode.toUpperCase();
  const matchedEvent =
    events.find((evt) => evt.code.toUpperCase() === normalizedCode) ?? events[0];

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    await joinByInvite(normalizedCode, name, email);
    navigate('/app');
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#060B19] bg-winter-radial px-4 py-10">
      <SnowParticles density="normal" />

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel-elevated relative z-10 w-full max-w-xl rounded-3xl p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-champagne-400/35 bg-champagne-400/10 px-3 py-1 font-mono text-xs text-champagne-200">
            <Sparkles className="h-3.5 w-3.5" />
            INVITE · {normalizedCode}
          </span>
          <Link to="/login" className="text-xs text-frost-muted hover:text-champagne-200">
            Already joined? Sign in
          </Link>
        </div>

        <h1 className="mt-4 font-display text-3xl font-semibold text-frost-white">
          You’re Invited to {matchedEvent.name}
        </h1>
        <p className="mt-2 text-sm text-frost-muted">{matchedEvent.tagline}</p>

        <div className="mt-5 grid grid-cols-3 gap-2.5 text-xs">
          <div className="rounded-xl border border-white/10 bg-midnight-900/70 p-3">
            <Users className="h-4 w-4 text-champagne-300" />
            <p className="mt-1.5 font-semibold text-frost-white">
              {matchedEvent.participantCount} Guests
            </p>
            <p className="text-[11px] text-frost-muted">Mock Circle</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-midnight-900/70 p-3">
            <Coins className="h-4 w-4 text-champagne-300" />
            <p className="mt-1.5 font-semibold text-frost-white">
              {formatCurrency(matchedEvent.giftBudget.min)}–
              {formatCurrency(matchedEvent.giftBudget.max)}
            </p>
            <p className="text-[11px] text-frost-muted">Gift Budget</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-midnight-900/70 p-3">
            <Calendar className="h-4 w-4 text-champagne-300" />
            <p className="mt-1.5 font-semibold text-frost-white">Dec 24</p>
            <p className="text-[11px] text-frost-muted">Exchange Reveal</p>
          </div>
        </div>

        <form onSubmit={handleJoin} className="mt-6 space-y-4 border-t border-white/10 pt-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="join-name" className="mb-1 block text-xs font-medium text-frost-muted">
                Your Name
              </label>
              <input
                id="join-name"
                type="text"
                required
                placeholder="Clara Frost"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3.5 py-2.5 text-sm text-frost-white outline-none focus:border-champagne-400/50"
              />
            </div>
            <div>
              <label htmlFor="join-email" className="mb-1 block text-xs font-medium text-frost-muted">
                Email Address
              </label>
              <input
                id="join-email"
                type="email"
                required
                placeholder="clara@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3.5 py-2.5 text-sm text-frost-white outline-none focus:border-champagne-400/50"
              />
            </div>
          </div>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-champagne-400 to-champagne-500 py-3 text-sm font-semibold text-midnight-950 transition hover:brightness-110"
          >
            <Gift className="h-4 w-4" />
            Accept Invitation & Enter Portal (Demo)
          </button>
        </form>
      </motion.div>
    </div>
  );
};
