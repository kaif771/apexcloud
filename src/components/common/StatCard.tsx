import React from 'react';
import { motion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  accent?: 'gold' | 'crimson' | 'emerald' | 'slate';
  trend?: string;
}

const ACCENT_MAP = {
  gold: 'border-champagne-400/25 text-champagne-300 bg-champagne-400/10',
  crimson: 'border-festive-red/30 text-rose-300 bg-festive-red/15',
  emerald: 'border-emerald-400/25 text-emerald-300 bg-emerald-400/10',
  slate: 'border-slate-400/20 text-frost-white bg-white/5',
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'gold',
  trend,
}) => {
  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18 }}
      className="glass-panel rounded-2xl p-5 transition-colors hover:border-champagne-400/30"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-frost-muted">{title}</p>
          <p className="mt-2 font-display text-2xl font-semibold text-frost-white sm:text-3xl">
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
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/5 pt-3 text-xs">
          <span className="text-frost-muted">{subtitle}</span>
          {trend && <span className="font-medium text-champagne-300">{trend}</span>}
        </div>
      )}
    </motion.div>
  );
};
