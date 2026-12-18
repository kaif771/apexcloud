import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Sparkles, UserPlus } from 'lucide-react';
import { SnowParticles } from '@/components/common/SnowParticles';
import { useAuth } from '@/hooks/useAuth';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [inviteCode, setInviteCode] = useState('AURORA-26');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await register({ name, email, location, inviteCode });
    navigate('/app');
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#060B19] bg-winter-radial px-4 py-10">
      <SnowParticles density="subtle" />

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel-elevated relative z-10 w-full max-w-md rounded-3xl p-6 sm:p-8"
      >
        <Link
          to="/login"
          className="mb-5 inline-flex items-center gap-1.5 text-xs text-frost-muted hover:text-champagne-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Sign In
        </Link>

        <div className="mb-6">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-champagne-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Secret Santa, Sorted</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-semibold text-frost-white">
            Join the Winter Mystery
          </h1>
          <p className="mt-1 text-xs text-frost-muted">
            Demo registration creates a local preview profile ready for Phase 2 Cognito sync.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="mb-1 block text-xs font-medium text-frost-muted">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              placeholder="e.g. Julian Frost"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3.5 py-2.5 text-sm text-frost-white outline-none focus:border-champagne-400/50"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="mb-1 block text-xs font-medium text-frost-muted">
              Email
            </label>
            <input
              id="reg-email"
              type="email"
              required
              placeholder="julian@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3.5 py-2.5 text-sm text-frost-white outline-none focus:border-champagne-400/50"
            />
          </div>

          <div>
            <label htmlFor="reg-location" className="mb-1 block text-xs font-medium text-frost-muted">
              City & Country
            </label>
            <input
              id="reg-location"
              type="text"
              required
              placeholder="e.g. Vienna, Austria"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3.5 py-2.5 text-sm text-frost-white outline-none focus:border-champagne-400/50"
            />
          </div>

          <div>
            <label htmlFor="reg-code" className="mb-1 block text-xs font-medium text-frost-muted">
              Exchange Invite Code (Optional)
            </label>
            <input
              id="reg-code"
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3.5 py-2.5 font-mono text-sm text-champagne-200 outline-none focus:border-champagne-400/50"
            />
          </div>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-champagne-400 to-champagne-500 py-3 text-sm font-semibold text-midnight-950 transition hover:brightness-110"
          >
            <UserPlus className="h-4 w-4" />
            Create Demo Profile & Enter
          </button>
        </form>
      </motion.div>
    </div>
  );
};
