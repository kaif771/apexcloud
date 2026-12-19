import React from 'react';
import {
  Cloud,
  Cpu,
  Database,
  Globe,
  RefreshCw,
  Server,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ChristmasCard } from '@/components/common/ChristmasCard';
import { FestiveButton } from '@/components/common/FestiveButton';
import { PageHeader } from '@/components/common/PageHeader';
import { WinterPanel } from '@/components/common/WinterPanel';
import { API_BASE_URL, IS_LIVE_AWS } from '@/services/exchangeClient';

export const AwsArchitecturePage: React.FC = () => {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        badge={
          IS_LIVE_AWS ? `Connected: ${API_BASE_URL}` : 'Local Demo Mode (VITE_API_URL unset)'
        }
        title="Serverless AWS Architecture"
        subtitle="Secret Santa, Sorted runs a zero-idle serverless stack defined in template.yaml and amplify.yml. Every draw and zero-spoil dropout repair executes deterministically inside AWS Lambda and persists sealed assignments in DynamoDB."
        icon={Cloud}
        decoration="snowflake"
        actions={
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              IS_LIVE_AWS
                ? 'border-[#2E7261]/55 bg-[#21453B]/55 text-[#9DE0CC]'
                : 'border-[#A9C9DB]/25 bg-[#111B2A] text-[#F4E9D7]'
            }`}
          >
            <Cloud className="h-3.5 w-3.5" />
            Build for Winter, Run It on AWS
          </span>
        }
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <WinterPanel title="AWS Amplify / Amazon S3" icon={Globe} decoration="tree">
          <p className="text-xs leading-relaxed text-[#AAB5C3]">
            Hosts the React + Vite static SPA globally over HTTPS with instant shareable links
            like{' '}
            <code className="font-mono text-[#F4E9D7]">/reveal?code=WINTER-24&amp;token=...</code>.
          </p>
        </WinterPanel>

        <WinterPanel title="Amazon API Gateway (HTTP API)" icon={Server} decoration="ornament">
          <p className="text-xs leading-relaxed text-[#AAB5C3]">
            Exposes low-latency REST routes for group setup (
            <code className="font-mono text-[#F4E9D7]">/groups</code>), sealed draws (
            <code className="font-mono text-[#F4E9D7]">/draw</code>), dropout repair, and
            token-scoped match reveals (<code className="font-mono text-[#F4E9D7]">/reveal</code>).
          </p>
        </WinterPanel>

        <WinterPanel title="AWS Lambda (Node.js 20.x)" icon={Cpu} decoration="candy">
          <p className="text-xs leading-relaxed text-[#AAB5C3]">
            Runs the MRV backtracking constraint solver, Kuhn bipartite feasibility check, and the
            Zero-Spoil Dropout Repair engine, strictly stripping assignment edges from organizer
            responses.
          </p>
        </WinterPanel>

        <WinterPanel title="Amazon DynamoDB" icon={Database} decoration="gift">
          <p className="text-xs leading-relaxed text-[#AAB5C3]">
            Stores exchange groups, city wishlists, off-limits rules, sealed draw edges, and
            zero-spoil repair audit logs with on-demand (
            <code className="font-mono text-[#F4E9D7]">PAY_PER_REQUEST</code>) scaling.
          </p>
        </WinterPanel>
      </div>

      <WinterPanel
        title="How Zero-Spoil Dropout Repair Works"
        icon={ShieldCheck}
        decoration="snowflake"
        headerSize="default"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <ChristmasCard frostCap className="p-5">
            <p className="font-mono text-xs font-semibold uppercase tracking-wide text-[#9DE0CC]">
              1. Direct Bridge (1 Envelope Updated)
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#AAB5C3]">
              If participant <strong className="text-[#F3F5F7]">X</strong> drops out between{' '}
              <code className="text-[#F4E9D7]">G → X → R</code> and{' '}
              <code className="text-[#F4E9D7]">G → R</code> is allowed under off-limits rules,
              Lambda bridges <code className="text-[#F4E9D7]">G → R</code> directly. Every other
              match stays 100% untouched.
            </p>
          </ChristmasCard>

          <ChristmasCard frostCap className="p-5">
            <p className="font-mono text-xs font-semibold uppercase tracking-wide text-[#A9C9DB]">
              2. Minimal-Perturbation Swap
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#AAB5C3]">
              If <code className="text-[#F4E9D7]">G → R</code> is blocked (e.g., partners), Lambda
              searches for an unrevealed helper <code className="text-[#F4E9D7]">H → T</code> such
              that <code className="text-[#F4E9D7]">G → T</code> and{' '}
              <code className="text-[#F4E9D7]">H → R</code> are both valid — preserving
              already-revealed envelopes and exposing zero assignments.
            </p>
          </ChristmasCard>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <Link to="/admin/live-draw">
            <FestiveButton type="button" variant="crimson">
              <RefreshCw className="h-3.5 w-3.5" />
              Try It in Organizer Workspace
            </FestiveButton>
          </Link>
          <Link to="/reveal?code=WINTER-24&token=ELF-MAYA">
            <FestiveButton type="button" variant="snow">
              Open Sample Envelope
            </FestiveButton>
          </Link>
        </div>
      </WinterPanel>
    </div>
  );
};
