import React, { useState } from 'react';
import {
  ArrowRight,
  Lock,
  MailOpen,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { IS_LIVE_AWS } from '@/services/exchangeClient';

const SAMPLE_PARTICIPANTS = [
  { label: 'Maya · Seattle', code: 'WINTER-24', token: 'ELF-MAYA' },
  { label: 'Priya · Toronto', code: 'WINTER-24', token: 'ELF-PRIYA' },
  { label: 'Noah · Brooklyn', code: 'WINTER-24', token: 'ELF-NOAH' },
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [groupCode, setGroupCode] = useState('');
  const [secretToken, setSecretToken] = useState('');

  const handleRevealSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (groupCode.trim()) params.set('code', groupCode.trim().toUpperCase());
    if (secretToken.trim()) params.set('token', secretToken.trim().toUpperCase());
    const query = params.toString();
    navigate(query ? `/reveal?${query}` : '/reveal');
  };

  const applySample = (code: string, token: string) => {
    setGroupCode(code);
    setSecretToken(token);
  };

  return (
    <div className="mx-auto max-w-4xl">
      {/* Hero Section */}
      <section className="text-center">
        <h1 className="text-4xl font-extrabold tracking-tight text-[#0F172A] sm:text-5xl">
          Secret Santa, Sorted.
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#475569] sm:text-lg">
          Set budgets, block pairs, reveal matches privately, and handle last-minute dropouts
          without spoiling anyone&apos;s draw.
        </p>
      </section>

      {/* Two Action Cards */}
      <section
        aria-label="Choose your role"
        className="mt-10 grid grid-cols-1 gap-6 md:mt-12 md:grid-cols-2"
      >
        {/* Card 1: Organizer */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm transition-shadow hover:shadow-md sm:p-8">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-[#DC2626]">
                Organizer
              </span>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-[#DC2626]">
                <Users className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>

            <h2 className="mt-5 text-xl font-bold tracking-tight text-[#0F172A]">
              Create a Group
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              Set a budget, add off-limits pairs, run a valid draw, and repair dropouts with zero
              spoilers.
            </p>
          </div>

          <div className="mt-8 space-y-3">
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#B91C1C] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] focus-visible:ring-offset-2"
            >
              <span>Start Organizing</span>
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
            {!IS_LIVE_AWS && (
              <p className="text-center text-xs text-[#64748B]">
                Pre-loaded with sample group <span className="font-semibold text-[#0F172A]">WINTER-24</span> across 6 cities
              </p>
            )}
          </div>
        </div>

        {/* Card 2: Participant */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm transition-shadow hover:shadow-md sm:p-8">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#059669]">
                Participant
              </span>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#059669]">
                <MailOpen className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>

            <h2 className="mt-5 text-xl font-bold tracking-tight text-[#0F172A]">
              Reveal My Match
            </h2>
          </div>

          <form onSubmit={handleRevealSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="group-code"
                className="block text-xs font-semibold uppercase tracking-wide text-[#475569]"
              >
                Group Code
              </label>
              <input
                id="group-code"
                name="groupCode"
                type="text"
                value={groupCode}
                onChange={(e) => setGroupCode(e.target.value)}
                placeholder="e.g. WINTER-24"
                autoComplete="off"
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#059669] focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#059669]/20"
              />
            </div>

            <div>
              <label
                htmlFor="secret-token"
                className="block text-xs font-semibold uppercase tracking-wide text-[#475569]"
              >
                Secret Token
              </label>
              <input
                id="secret-token"
                name="secretToken"
                type="text"
                value={secretToken}
                onChange={(e) => setSecretToken(e.target.value)}
                placeholder="e.g. ELF-MAYA"
                autoComplete="off"
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#059669] focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#059669]/20"
              />
            </div>

            {!IS_LIVE_AWS && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-xs text-[#64748B]">Try sample:</span>
                {SAMPLE_PARTICIPANTS.map((sample) => (
                  <button
                    key={sample.token}
                    type="button"
                    onClick={() => applySample(sample.code, sample.token)}
                    className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-xs font-medium text-[#475569] transition-colors hover:border-[#059669] hover:text-[#059669]"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            )}

            <button
              type="submit"
              className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#059669] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#047857] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
            >
              <span>Open Envelope</span>
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          </form>
        </div>
      </section>

      {/* Core Guarantees Strip */}
      <section className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />
            <h3 className="text-sm font-bold text-[#0F172A]">Constraint-Valid Draws</h3>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
            Blocks couples, roommates, and repeat matches with instant feasibility checks before
            drawing.
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5">
          <div className="flex items-center gap-2.5">
            <RefreshCw className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
            <h3 className="text-sm font-bold text-[#0F172A]">Zero-Spoil Dropout Repair</h3>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
            Bridges or swaps late dropouts cleanly while preserving revealed envelopes and hiding
            assignments.
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5">
          <div className="flex items-center gap-2.5">
            <Lock className="h-4 w-4 text-[#059669]" aria-hidden="true" />
            <h3 className="text-sm font-bold text-[#0F172A]">Private City Wishlists</h3>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
            Each person uses a secret token to view only their recipient&apos;s city, shipping note,
            and wishlist.
          </p>
        </div>
      </section>
    </div>
  );
};
