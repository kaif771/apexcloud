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
    <div className="sky-grid-bg relative flex min-h-screen items-center justify-center px-4 py-10 text-[#18384A]">
      <SnowfallBackground density="normal" showDecorations />

      <div className="relative z-10 grid w-full max-w-5xl items-center gap-8 lg:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5 lg:col-span-6"
        >
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#355F63] bg-[#FFFDF2] px-3.5 py-1.5 text-xs font-bold text-[#18384A] shadow-[3px_3px_0_#8BC5CA] transition hover:-translate-y-0.5 hover:bg-[#C8EFED]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Winter Village
          </Link>

          <div className="overflow-hidden rounded-lg border-2 border-[#355F63] bg-[#FFFDF2] shadow-[5px_5px_0_#8BC5CA]">
            <img
              src={winterVillageHero}
              alt="Winter Wonderland Village"
              className="h-44 w-full border-b-2 border-[#355F63] object-cover object-center sm:h-52"
            />
            <div className="space-y-2 p-5">
              <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#355F63] bg-[#EFFBFC] px-3 py-1 text-[11px] font-bold text-[#18384A]">
                <Snowflake className="h-3 w-3 text-[#355F63]" />
                Demo Session · Cognito Not Connected
              </span>
              <h1 className="font-display text-3xl font-black text-[#18384A]">
                Secret Santa, Sorted
              </h1>
              <p className="text-xs font-medium leading-relaxed text-[#55717A]">
                Pick a demo portal role below to explore the cozy Participant Portal or Organizer
                Dashboard with the 3D India Network and Live Draw Console.
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => void handleQuickDemo('participant')}
              className="rounded-lg border-2 border-[#355F63] bg-[#FFFDF2] p-4 text-left shadow-[4px_4px_0_#8BC5CA] transition hover:-translate-y-0.5 hover:bg-[#E4F6F0]"
            >
              <span className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#1E5C4B]">
                <Sparkles className="h-4 w-4" />
                Participant Portal
              </span>
              <span className="mt-1 block text-xs font-medium text-[#55717A]">
                Countdown, Mystery Missions, Wishlist &amp; Gift Genie.
              </span>
            </button>

            <button
              type="button"
              onClick={() => void handleQuickDemo('admin')}
              className="rounded-lg border-2 border-[#355F63] bg-[#FFFDF2] p-4 text-left shadow-[4px_4px_0_#8BC5CA] transition hover:-translate-y-0.5 hover:bg-[#FDECEE]"
            >
              <span className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#9E2D33]">
                <Shield className="h-4 w-4" />
                Admin Dashboard
              </span>
              <span className="mt-1 block text-xs font-medium text-[#55717A]">
                3D India Map, Events, Matching &amp; Live Draw.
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
            subtitle="Demo authentication for UI preview — real API access uses hashed keys & tokens."
            icon={KeyRound}
            decoration="ornament"
            headerSize="hero"
            bodyClassName="p-6 sm:p-7"
          >
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#355F63]">
                  Portal Role (Demo Selector)
                </label>
                <div className="grid grid-cols-2 gap-2 rounded-lg border-2 border-[#9FD1CE] bg-[#EFFBFC] p-1">
                  {(['participant', 'admin'] as UserRole[]).map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setSelectedRole(role)}
                      className={`rounded-md py-2 text-xs font-bold transition ${
                        selectedRole === role
                          ? role === 'admin'
                            ? 'border-2 border-[#7E3033] bg-[#D94B4B] text-[#FFFDF2] shadow-[2px_2px_0_#7E3033]'
                            : 'border-2 border-[#355F63] bg-[#C8EFED] text-[#18384A] shadow-[2px_2px_0_#355F63]'
                          : 'border-2 border-transparent text-[#55717A] hover:text-[#18384A]'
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
                  className="mb-1.5 block text-xs font-bold text-[#355F63]"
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
                  className="mb-1.5 block text-xs font-bold text-[#355F63]"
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

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#9FD1CE] pt-4 text-xs font-bold">
              <Link to="/register" className="text-[#355F63] hover:text-[#D94B4B] hover:underline">
                Create demo account
              </Link>
              <Link
                to="/join/WINTER-24"
                className="text-[#6B4700] hover:text-[#C8353B] hover:underline"
              >
                Join WINTER-24
              </Link>
              <Link to="/reveal" className="text-[#1E5C4B] hover:text-[#D94B4B] hover:underline">
                Have a Secret Token?
              </Link>
            </div>
          </WinterPanel>
        </motion.div>
      </div>
    </div>
  );
};
