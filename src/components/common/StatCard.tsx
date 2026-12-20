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
  gold: 'border-[#C49A45] text-[#7A5710] bg-[#FFF6DC]',
  crimson: 'border-[#D98287] text-[#9E2D33] bg-[#FDECEE]',
  emerald: 'border-[#73B8A3] text-[#1E5C4B] bg-[#E4F6F0]',
  ice: 'border-[#355F63] text-[#355F63] bg-[#E6F6F6]',
  slate: 'border-[#9FD1CE] text-[#18384A] bg-[#EFFBFC]',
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
      className="relative overflow-hidden rounded-lg border-2 border-[#355F63] bg-[#FFFDF2] shadow-[4px_4px_0_#8BC5CA] transition-colors"
    >
      <div
        aria-hidden="true"
        className="h-[5px] w-full bg-gradient-to-r from-[#C8EFED] via-[#EFFBFC] to-[#C8EFED]"
      />
      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#55717A]">
              {title}
            </p>
            <p className="mt-1.5 font-display text-2xl font-black text-[#18384A] sm:text-3xl">
              {value}
            </p>
          </div>
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md border-2 ${ACCENT_MAP[accent]}`}
          >
            <Icon className="h-5 w-5" />
          </div>
        </div>

        {(subtitle || trend) && (
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#9FD1CE] pt-2.5 text-xs">
            <span className="truncate font-medium text-[#55717A]">{subtitle}</span>
            {trend && <span className="shrink-0 font-bold text-[#2E7261]">{trend}</span>}
          </div>
        )}
      </div>
    </motion.div>
  );
};
