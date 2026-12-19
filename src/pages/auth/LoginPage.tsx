import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, KeyRound, Shield, Snowflake, Sparkles } from 'lucide-react';
import winterVillageHero from '@/assets/winter-village-hero.jpg';
import { FestiveButton } from '@/components/common/FestiveButton';
import { SnowfallBackground } from '@/components/common/SnowfallBackground';
import { WinterPanel } from '@/components/common/WinterPanel';
import { useAuth } from '@/hooks/useAuth';
import { UserRole } from '@/types';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('elena.demo@secretsantasorted.example');
  const [password, setPassword] = useState('winter-demo-pass');
  const [selectedRole, setSelectedRole] = useState<UserRole>(
    fromPath?.startsWith('/admin') ? 'admin' : 'participant',
  );
  const [submitting, setSubmitting] = useState(false);

  const resolveDestination = (role: UserRole) => {
    if (role === 'admin' && fromPath?.startsWith('/admin')) return fromPath;
    if (role === 'participant' && fromPath?.startsWith('/app')) return fromPath;
    return role === 'admin' ? '/admin' : '/app';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login({ email, password, role: selectedRole });
      navigate(resolveDestination(selectedRole));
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
      navigate(resolveDestination(role));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#080F1C] bg-winter-radial px-4 py-10">
      <SnowfallBackground density="normal" showDecorations />

      <div className="relative z-10 grid w-full max-w-5xl items-center gap-8 lg:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5 lg:col-span-6"
        >
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#AAB5C3] transition hover:text-[#F4E9D7]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Winter Village
          </Link>

          <div className="overflow-hidden rounded-2xl border border-[#A9C9DB]/20 bg-[#101D30] shadow-winter">
            <img
              src={winterVillageHero}
              alt="Winter Wonderland Village"
              className="h-44 w-full object-cover object-center sm:h-52"
            />
            <div className="space-y-2 p-5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A9C9DB]/25 bg-[#172638] px-3 py-1 text-[11px] font-medium text-[#F4E9D7]">
                <Snowflake className="h-3 w-3 text-[#A9C9DB]" />
                Demo Session · Cognito Not Connected
              </span>
              <h1 className="font-display text-3xl font-semibold text-[#F3F5F7]">
                Secret Santa, Sorted
              </h1>
              <p className="text-xs leading-relaxed text-[#AAB5C3]">
                Pick a demo portal role below to explore the cozy Participant Portal or Organizer
                Dashboard with the 3D World Globe.
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => void handleQuickDemo('participant')}
              className="rounded-2xl border border-[#A9C9DB]/25 bg-[#172638] p-4 text-left transition hover:border-[#F4E9D7]/45"
            >
              <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A9C9DB]">
                <Sparkles className="h-4 w-4" />
                Participant Portal
              </span>
              <span className="mt-1 block text-xs text-[#AAB5C3]">
                Countdown, Mystery Missions, Wishlist &amp; Gift Genie.
              </span>
            </button>

            <button
              type="button"
              onClick={() => void handleQuickDemo('admin')}
              className="rounded-2xl border border-[#BD454B]/35 bg-[#172638] p-4 text-left transition hover:border-[#BD454B]/65"
            >
              <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#E58A8F]">
                <Shield className="h-4 w-4" />
                Admin Dashboard
              </span>
              <span className="mt-1 block text-xs text-[#AAB5C3]">
                3D Globe, Events, Matching &amp; Live AWS Draw.
              </span>
            </button>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="lg:col-span-6"
        >
          <WinterPanel
            title="Sign in to the Exchange"
            subtitle="Demo authentication for UI preview — not a secure production login."
            icon={KeyRound}
            decoration="ornament"
            headerSize="hero"
            bodyClassName="p-6 sm:p-7"
          >
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#AAB5C3]">
                  Portal Role (Demo Selector)
                </label>
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#A9C9DB]/15 bg-[#111B2A] p-1">
                  {(['participant', 'admin'] as UserRole[]).map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setSelectedRole(role)}
                      className={`rounded-lg py-2 text-xs font-semibold transition ${
                        selectedRole === role
                          ? role === 'admin'
                            ? 'bg-[#BD454B] text-[#F3F5F7]'
                            : 'bg-[#F4E9D7] text-[#080F1C]'
                          : 'text-[#AAB5C3] hover:text-[#F3F5F7]'
                      }`}
                    >
                      {role === 'participant' ? 'Participant Portal' : 'Admin Dashboard'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block text-xs font-medium text-[#AAB5C3]"
                >
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="snow-input"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-xs font-medium text-[#AAB5C3]"
                >
                  Demo Passphrase
                </label>
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="snow-input"
                />
              </div>

              <FestiveButton
                type="submit"
                variant="crimson"
                size="lg"
                disabled={submitting}
                className="w-full"
              >
                <KeyRound className="h-4 w-4" />
                <span>{submitting ? 'Entering...' : 'Continue to Portal'}</span>
                <ArrowRight className="h-4 w-4" />
              </FestiveButton>
            </form>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#A9C9DB]/10 pt-4 text-xs text-[#AAB5C3]">
              <Link to="/register" className="text-[#A9C9DB] hover:underline">
                Create demo account
              </Link>
              <Link to="/join/AURORA-26" className="text-[#F4E9D7] hover:underline">
                Join AURORA-26
              </Link>
              <Link to="/reveal" className="text-[#9DE0CC] hover:underline">
                Have a Secret Token?
              </Link>
            </div>
          </WinterPanel>
        </motion.div>
      </div>
    </div>
  );
};
