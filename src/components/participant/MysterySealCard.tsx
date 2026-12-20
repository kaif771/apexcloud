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
    <div className="flex items-center gap-4 rounded-xl border-2 border-[#C49027] bg-[#FFF8E4] p-4 shadow-[3px_3px_0_#D9A73E]">
      <img src={santaCrest} alt="Secret Santa Crest" className="h-12 w-12 shrink-0" />
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6B4700]">
          <ShieldCheck className="h-4 w-4" />
          Sealed Vault · {theme}
        </p>
        <p className="truncate text-lg font-bold text-[#0F2937]">Codename: {codename}</p>
        <p className="text-sm font-medium text-[#36525E]">
          {cluesUnlocked} of {totalClues} clues revealed
        </p>
      </div>
    </div>
  );
};
