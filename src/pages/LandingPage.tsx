import React from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Cloud,
  Gift,
  Globe2,
  Lock,
  MailOpen,
  RefreshCw,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import winterVillageHero from '@/assets/winter-village-hero.jpg';
import { ChristmasCard } from '@/components/common/ChristmasCard';
import { FestiveButton } from '@/components/common/FestiveButton';
import { WinterPanel } from '@/components/common/WinterPanel';
import { useAuth } from '@/hooks/useAuth';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Gather Your Village',
    desc: 'Set a gift budget, add participants, and block partners or previous-year matches.',
    icon: Users,
  },
  {
    step: '02',
    title: 'Seal & Reveal Privately',
    desc: 'Our serverless solver seals assignments so each friend opens only their own secret match.',
    icon: Lock,
  },
  {
    step: '03',
    title: 'Handle Dropouts Gracefully',
    desc: 'If someone drops out late, zero-spoil repair updates the minimum links without exposing anyone.',
    icon: RefreshCw,
  },
];

const KEY_FEATURES = [
  {
    title: 'Zero-Spoiler Blind Vault',
    desc: 'Organizers can join their own exchange fairly—assignment edges never appear in organizer views.',
    icon: ShieldCheck,
    tint: 'text-[#355F63] border-[#355F63] bg-[#E6F6F6]',
  },
  {
    title: 'Minimal-Swap Dropout Repair',
    desc: 'Late dropouts trigger a direct bridge or unrevealed swap, keeping opened envelopes untouched.',
    icon: RefreshCw,
    tint: 'text-[#1E5C4B] border-[#2E7261] bg-[#E4F6F0]',
  },
  {
    title: '3D Globe & Mystery Quests',
    desc: 'Explore mock city hubs on the 3D globe alongside participant missions and Gift Genie ideas.',
    icon: Globe2,
    tint: 'text-[#9E2D33] border-[#D98287] bg-[#FDECEE]',
  },
  {
    title: 'Serverless AWS Foundation',
    desc: 'Powered by API Gateway, Node.js 20 Lambda, and DynamoDB with instant local Demo Mode.',
    icon: Cloud,
    tint: 'text-[#7A5710] border-[#C49A45] bg-[#FFF6DC]',
  },
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const enterPortal = async (role: 'participant' | 'admin', targetPath: string) => {
    await login({
      email:
        role === 'admin'
          ? 'clara.admin@secretsantasorted.example'
          : 'elena.demo@secretsantasorted.example',
      password: 'demo',
      role,
    });
    navigate(targetPath);
  };

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Main Christmas Hero */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="relative overflow-hidden rounded-lg border-2 border-[#355F63] bg-[#DFF7FF] shadow-[8px_8px_0_#8BC5CA]"
      >
        {/* Organic wavy snow rim */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 26"
          preserveAspectRatio="none"
          className="pointer-events-none absolute left-0 right-0 top-0 z-20 h-[14px] w-full sm:h-[16px]"
        >
          <path
            d="M0,0 L1200,0 L1200,10 C1120,20 1050,5 975,13 C895,21 820,7 740,14 C655,21 575,6 490,14 C405,21 325,8 245,14 C165,20 85,7 0,13 Z"
            fill="#F4E9D7"
          />
        </svg>

        <div className="relative min-h-[420px] w-full sm:min-h-[460px]">
          <img
            src={winterVillageHero}
            alt="Cozy snow-covered Christmas village with illuminated tree, snowman, and wrapped gifts at night"
            className="absolute inset-0 h-full w-full object-cover object-center sm:object-[center_62%]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#DFF7FF]/75 via-[#DFF7FF]/25 to-[#B7E0D4]/75"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#FFFDF2]/95 via-[#FFFDF2]/55 to-transparent"
          />

          <div className="relative z-10 flex min-h-[420px] flex-col justify-between p-6 pt-12 sm:min-h-[460px] sm:p-10 sm:pt-14">
            <div className="max-w-2xl space-y-5">
              <span className="inline-flex items-center gap-2 rounded-full border-2 border-[#355F63] bg-[#FFFDF2] px-3.5 py-1.5 text-xs font-black text-[#355F63] shadow-[3px_3px_0_#355F63] backdrop-blur-sm">
                <Snowflake className="h-3.5 w-3.5 text-[#A9C9DB]" />
                <span>Secret Santa, Sorted</span>
              </span>

              <h1 className="font-display text-4xl font-extrabold leading-[1.12] tracking-tight text-[#0F2937] sm:text-5xl lg:text-[3.5rem]">
                A Christmas Mystery, <span className="text-[#C8353B]">Made Magical.</span>
              </h1>

              <p className="max-w-xl text-base font-medium leading-relaxed text-[#1E4652] sm:text-lg">
                Host effortless holiday gift exchanges with private match envelopes, curated
                wishlists, zero-spoil dropout repair, and festive mystery missions.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <FestiveButton
                  type="button"
                  variant="crimson"
                  size="lg"
                  onClick={() => void enterPortal('admin', '/admin/live-draw')}
                >
                  <Gift className="h-4 w-4" />
                  <span>Create an Exchange</span>
                  <ArrowRight className="h-4 w-4" />
                </FestiveButton>

                <FestiveButton
                  type="button"
                  variant="snow"
                  size="lg"
                  onClick={() => navigate('/reveal')}
                >
                  <MailOpen className="h-4 w-4" />
                  <span>Join an Exchange</span>
                </FestiveButton>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-2.5 text-xs">
              <button
                type="button"
                onClick={() => void enterPortal('participant', '/app')}
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#355F63] bg-[#FFFDF2]/95 px-3.5 py-1.5 font-bold text-[#18384A] shadow-[3px_3px_0_#355F63] backdrop-blur-sm transition hover:-translate-y-0.5 hover:bg-[#C8EFED]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#2E7261]" />
                Participant Portal
              </button>
              <button
                type="button"
                onClick={() => void enterPortal('admin', '/admin')}
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#355F63] bg-[#FFFDF2]/95 px-3.5 py-1.5 font-bold text-[#18384A] shadow-[3px_3px_0_#355F63] backdrop-blur-sm transition hover:-translate-y-0.5 hover:bg-[#FFF6DC]"
              >
                <Globe2 className="h-3.5 w-3.5 text-[#7A5710]" />
                Admin Dashboard
              </button>
            </div>
          </div>
        </div>
      </motion.section>

      {/* How It Works */}
      <WinterPanel
        title="How It Works"
        subtitle="Three simple steps from inviting your circle to unwrapping the surprise."
        icon={Snowflake}
        decoration="tree"
        headerSize="hero"
        bodyClassName="p-5 sm:p-6"
      >
        <div className="grid gap-4 md:grid-cols-3">
          {HOW_IT_WORKS.map((item) => {
            const Icon = item.icon;
            return (
              <ChristmasCard key={item.step} frostCap className="p-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-[#A9C9DB]">
                    STEP {item.step}
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#A9C9DB]/20 bg-[#172638] text-[#F4E9D7]">
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-[#F3F5F7]">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#AAB5C3]">{item.desc}</p>
              </ChristmasCard>
            );
          })}
        </div>
      </WinterPanel>

      {/* Key Features */}
      <WinterPanel
        title="Key Features"
        subtitle="Privacy-first matching safeguards wrapped in an inviting winter wonderland."
        icon={Gift}
        decoration="gift"
        headerSize="hero"
        bodyClassName="p-5 sm:p-6"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {KEY_FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <ChristmasCard key={feat.title} className="p-5">
                <div
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${feat.tint}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-base font-semibold text-[#F3F5F7]">
                  {feat.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#AAB5C3] sm:text-sm">
                  {feat.desc}
                </p>
              </ChristmasCard>
            );
          })}
        </div>
      </WinterPanel>
    </div>
  );
};
