import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, KeyRound, Shield, Snowflake, Sparkles } from 'lucide-react';
import { SnowParticles } from '@/components/common/SnowParticles';
import { useAuth } from '@/hooks/useAuth';
import { UserRole } from '@/types';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('elena.demo@secretsantasorted.example');
  const [password, setPassword] = useState('winter-demo-pass');
  const [selectedRole, setSelectedRole] = useState<UserRole>('participant');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login({ email, password, role: selectedRole });
      navigate(selectedRole === 'admin' ? '/admin' : '/app');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = async (role: UserRole) => {
    setSubmitting(true);
    try {
      await login({
        email:
          role === 'admin'
            ? 'clara.admin@secretsantasorted.example'
            : 'elena.demo@secretsantasorted.example',
        password: 'demo',
        role,
      });
      navigate(role === 'admin' ? '/admin' : '/app');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#060B19] bg-winter-radial px-4 py-10">
      <SnowParticles density="normal" />

      <div className="relative z-10 grid w-full max-w-5xl items-center gap-8 lg:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6 lg:col-span-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-champagne-400/30 bg-champagne-400/10 px-3.5 py-1.5 text-xs font-medium text-champagne-200">
            <Snowflake className="h-3.5 w-3.5" />
            <span>Phase 1 Preview · Cognito-Ready Architecture</span>
          </div>

          <div>
            <h1 className="font-display text-4xl font-semibold leading-tight text-frost-white sm:text-5xl">
              Secret Santa, <span className="text-gold-gradient">Sorted.</span>
            </h1>
            <p className="mt-3 text-lg font-medium text-champagne-200/90">
              A Christmas Mystery Powered by AI.
            </p>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-frost-muted">
              An atmospheric winter gift-exchange atelier pairing encrypted mystery missions,
              curated wishlists, and North Pole organizer intelligence.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => handleQuickDemo('participant')}
              className="glass-panel-elevated group flex flex-col items-start rounded-2xl p-4 text-left transition hover:border-champagne-300/60"
            >
              <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-champagne-300">
                <Sparkles className="h-4 w-4" />
                Enter as Participant
              </span>
              <span className="mt-1.5 text-xs text-frost-muted">
                Explore Mystery Envelope, Wishlist, Gift Genie & Whispers.
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleQuickDemo('admin')}
              className="glass-panel group flex flex-col items-start rounded-2xl border-rose-400/25 p-4 text-left transition hover:border-rose-400/50"
            >
              <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-300">
                <Shield className="h-4 w-4" />
                Enter Command Center
              </span>
              <span className="mt-1.5 text-xs text-frost-muted">
                Inspect World Map, Events, Matching Rules & AI Copilot.
              </span>
            </button>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="glass-panel-elevated rounded-3xl p-6 sm:p-8 lg:col-span-6"
        >
          <div className="mb-6">
            <h2 className="font-display text-2xl font-semibold text-frost-white">
              Sign in to the Exchange
            </h2>
            <p className="mt-1 text-xs text-frost-muted">
              Mock authentication for Phase 1 UI validation. Not a secure production login.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-frost-muted">
                Portal Role (Mock Selector)
              </label>
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-midnight-950/70 p-1">
                {(['participant', 'admin'] as UserRole[]).map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setSelectedRole(role)}
                    className={`rounded-lg py-2 text-xs font-semibold transition ${
                      selectedRole === role
                        ? role === 'admin'
                          ? 'bg-festive-red text-white shadow-crimson'
                          : 'bg-champagne-400 text-midnight-950'
                        : 'text-frost-muted hover:text-frost-white'
                    }`}
                  >
                    {role === 'participant' ? 'Participant Portal' : 'Admin Command'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="login-email" className="mb-1.5 block text-xs font-medium text-frost-muted">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3.5 py-2.5 text-sm text-frost-white outline-none transition focus:border-champagne-400/50"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="mb-1.5 block text-xs font-medium text-frost-muted">
                Demo Passphrase
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3.5 py-2.5 text-sm text-frost-white outline-none transition focus:border-champagne-400/50"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-champagne-400 to-champagne-500 py-3 text-sm font-semibold text-midnight-950 transition hover:brightness-110 disabled:opacity-60"
            >
              <KeyRound className="h-4 w-4" />
              <span>{submitting ? 'Entering...' : 'Continue to Portal'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-xs text-frost-muted">
            <Link to="/register" className="text-champagne-300 hover:underline">
              Create demo account
            </Link>
            <Link to="/join/AURORA-26" className="text-champagne-300 hover:underline">
              Have an invite code? Join AURORA-26
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
