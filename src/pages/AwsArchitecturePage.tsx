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
import { API_BASE_URL, IS_LIVE_AWS } from '@/services/exchangeClient';

export const AwsArchitecturePage: React.FC = () => {
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-[#D97706]">
            Build for Winter, Run It on AWS
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              IS_LIVE_AWS
                ? 'border border-emerald-200 bg-emerald-50 text-[#059669]'
                : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]'
            }`}
          >
            <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
            {IS_LIVE_AWS ? `Connected: ${API_BASE_URL}` : 'Local Demo Mode (VITE_API_URL unset)'}
          </span>
        </div>

        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#0F172A]">
          Serverless AWS Architecture
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#475569]">
          Secret Santa, Sorted runs a zero-idle serverless stack defined in{' '}
          <code className="rounded bg-[#F1F5F9] px-1.5 py-0.5 text-xs font-semibold text-[#0F172A]">
            template.yaml
          </code>{' '}
          and{' '}
          <code className="rounded bg-[#F1F5F9] px-1.5 py-0.5 text-xs font-semibold text-[#0F172A]">
            amplify.yml
          </code>
          . Every draw and zero-spoil dropout repair executes deterministically inside AWS Lambda and
          persists sealed assignments in DynamoDB.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
            <div className="flex items-center gap-2.5">
              <Globe className="h-5 w-5 text-[#DC2626]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-[#0F172A]">
                AWS Amplify / Amazon S3
              </h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              Hosts the React + Vite static SPA globally over HTTPS with instant shareable links
              like <code className="font-semibold">/reveal?code=WINTER-24&amp;token=...</code>.
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
            <div className="flex items-center gap-2.5">
              <Server className="h-5 w-5 text-[#D97706]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-[#0F172A]">
                Amazon API Gateway (HTTP API)
              </h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              Exposes low-latency REST routes for group setup (<code className="font-semibold">/groups</code>),
              sealed draws (<code className="font-semibold">/draw</code>), dropout repair, and
              token-scoped match reveals (<code className="font-semibold">/reveal</code>).
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
            <div className="flex items-center gap-2.5">
              <Cpu className="h-5 w-5 text-[#059669]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-[#0F172A]">
                AWS Lambda (Node.js 20.x)
              </h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              Runs the MRV backtracking constraint solver, Kuhn bipartite feasibility check, and the
              Zero-Spoil Dropout Repair engine, strictly stripping assignment edges from organizer
              responses.
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
            <div className="flex items-center gap-2.5">
              <Database className="h-5 w-5 text-[#0F172A]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-[#0F172A]">
                Amazon DynamoDB
              </h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              Stores exchange groups, city wishlists, off-limits rules, sealed draw edges, and
              zero-spoil repair audit logs with on-demand (<code className="font-semibold">PAY_PER_REQUEST</code>) scaling.
            </p>
          </div>
        </div>
      </div>

      {/* Algorithm Deep Dive */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm sm:p-8 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#059669]" aria-hidden="true" />
          <h2 className="text-lg font-bold text-[#0F172A]">
            How Zero-Spoil Dropout Repair Works
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[#E2E8F0] p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-[#059669]">
              1. Direct Bridge (1 Envelope Updated)
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
              If participant <strong>X</strong> drops out between{' '}
              <code>G → X → R</code> and <code>G → R</code> is allowed under off-limits rules, Lambda
              bridges <code>G → R</code> directly. Every other match stays 100% untouched.
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-[#D97706]">
              2. Minimal-Perturbation Swap
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
              If <code>G → R</code> is blocked (e.g., partners), Lambda searches for an unrevealed
              helper <code>H → T</code> such that <code>G → T</code> and <code>H → R</code> are
              both valid — preserving already-revealed envelopes and exposing zero assignments.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            to="/admin"
            className="inline-flex items-center gap-2 rounded-xl bg-[#DC2626] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#B91C1C]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Try It in Organizer Workspace
          </Link>
          <Link
            to="/reveal?code=WINTER-24&token=ELF-MAYA"
            className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
          >
            Open Sample Envelope
          </Link>
        </div>
      </div>
    </div>
  );
};
