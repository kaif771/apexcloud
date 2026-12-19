import React from 'react';
import { motion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  accent?: 'gold' | 'crimson' | 'emerald' | 'ice' | 'slate';
  trend?: string;
}

const ACCENT_MAP = {
  gold: 'border-[#D9B66E]/30 text-[#D9B66E] bg-[#D9B66E]/10',
  crimson: 'border-[#BD454B]/35 text-[#E58A8F] bg-[#BD454B]/15',
  emerald: 'border-[#2E7261]/50 text-[#7AD0B8] bg-[#21453B]/45',
  ice: 'border-[#A9C9DB]/30 text-[#A9C9DB] bg-[#A9C9DB]/10',
  slate: 'border-[#A9C9DB]/20 text-[#F4E9D7] bg-[#101D30]',
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'ice',
  trend,
}) => {
  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18 }}
      className="relative overflow-hidden rounded-2xl border border-[#A9C9DB]/15 bg-[#172638] shadow-winter transition-colors hover:border-[#A9C9DB]/35"
    >
      {/* Subtle frosted snow rim */}
      <div
        aria-hidden="true"
        className="h-[4px] w-full bg-gradient-to-r from-[#F4E9D7]/75 via-[#A9C9DB]/45 to-[#F4E9D7]/75"
      />
      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#AAB5C3]">
              {title}
            </p>
            <p className="mt-1.5 font-display text-2xl font-semibold text-[#F3F5F7] sm:text-3xl">
              {value}
            </p>
          </div>
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${ACCENT_MAP[accent]}`}
          >
            <Icon className="h-5 w-5" />
          </div>
        </div>

        {(subtitle || trend) && (
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#A9C9DB]/10 pt-2.5 text-xs">
            <span className="truncate text-[#AAB5C3]">{subtitle}</span>
            {trend && <span className="shrink-0 font-medium text-[#A9C9DB]">{trend}</span>}
          </div>
        )}
      </div>
    </motion.div>
  );
};
