import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Sparkles, UserPlus } from 'lucide-react';
import { FestiveButton } from '@/components/common/FestiveButton';
import { SnowfallBackground } from '@/components/common/SnowfallBackground';
import { WinterPanel } from '@/components/common/WinterPanel';
import { useAuth } from '@/hooks/useAuth';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [inviteCode, setInviteCode] = useState('WINTER-24');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await register({ name, email, location, inviteCode });
    navigate('/app');
  };

  return (
    <div className="sky-grid-bg relative flex min-h-screen items-center justify-center px-4 py-10 text-[#18384A]">
      <SnowfallBackground density="subtle" />

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 w-full max-w-md space-y-4"
      >
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#355F63] bg-[#FFFDF2] px-3.5 py-1.5 text-xs font-bold text-[#18384A] shadow-[3px_3px_0_#8BC5CA] transition hover:-translate-y-0.5 hover:bg-[#C8EFED]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Sign In
        </Link>

        <WinterPanel
          title="Join the Winter Mystery"
          subtitle="Demo registration creates a local preview profile ready for Cognito sync."
          badge="Secret Santa, Sorted"
          icon={Sparkles}
          decoration="gift"
          headerSize="hero"
          bodyClassName="p-6 sm:p-7"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reg-name" className="mb-1.5 block text-xs font-bold text-[#355F63]">
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                required
                placeholder="e.g. Aarav Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="snow-input"
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="mb-1.5 block text-xs font-bold text-[#355F63]">
                Email
              </label>
              <input
                id="reg-email"
                type="email"
                required
                placeholder="aarav@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="snow-input"
              />
            </div>

            <div>
              <label
                htmlFor="reg-location"
                className="mb-1.5 block text-xs font-bold text-[#355F63]"
              >
                City &amp; Country
              </label>
              <input
                id="reg-location"
                type="text"
                required
                placeholder="e.g. Pune, India"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="snow-input"
              />
            </div>

            <div>
              <label htmlFor="reg-code" className="mb-1.5 block text-xs font-bold text-[#355F63]">
                Exchange Invite Code (Optional)
              </label>
              <input
                id="reg-code"
                type="text"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                className="snow-input font-mono font-bold uppercase"
              />
            </div>

            <FestiveButton type="submit" variant="crimson" size="lg" className="w-full">
              <UserPlus className="h-4 w-4" />
              Create Demo Profile &amp; Enter
            </FestiveButton>
          </form>
        </WinterPanel>
      </motion.div>
    </div>
  );
};
