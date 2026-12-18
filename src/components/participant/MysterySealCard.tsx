import React from 'react';
import { ShieldCheck } from 'lucide-react';
import santaCrest from '@/assets/santa-crest.svg';

interface MysterySealCardProps {
  codename: string;
  theme: string;
  cluesUnlocked: number;
  totalClues: number;
}

export const MysterySealCard: React.FC<MysterySealCardProps> = ({
  codename,
  theme,
  cluesUnlocked,
  totalClues,
}) => {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-champagne-400/25 bg-midnight-950/65 p-4">
      <img src={santaCrest} alt="Secret Santa Crest" className="h-12 w-12 shrink-0" />
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-champagne-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          Sealed Vault · {theme}
        </p>
        <p className="truncate font-display text-base font-semibold text-frost-white">
          Codename: {codename}
        </p>
        <p className="text-xs text-frost-muted">
          {cluesUnlocked} of {totalClues} clues revealed
        </p>
      </div>
    </div>
  );
};
