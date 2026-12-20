import React from 'react';
import { motion } from 'framer-motion';
import { ExternalLink, Pencil, Tag, Trash2 } from 'lucide-react';
import { WishlistItem } from '@/types';
import { formatCurrency } from '@/utils/formatters';

interface WishlistCardProps {
  item: WishlistItem;
  onEdit?: (item: WishlistItem) => void;
  onRemove?: (item: WishlistItem) => void;
}

const PRIORITY_STYLE: Record<WishlistItem['priority'], string> = {
  high: 'border-[#C49027] bg-[#FFF4D4] text-[#6B4700]',
  medium: 'border-[#5B9CC4] bg-[#E3F2FC] text-[#174C70]',
  'nice-to-have': 'border-[#7FB7BC] bg-[#F0F8FA] text-[#36525E]',
};

export const WishlistCard: React.FC<WishlistCardProps> = ({ item, onEdit, onRemove }) => {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="winter-card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-[5px_5px_0_#8ABEC2]"
    >
      <div className="relative h-40 w-full overflow-hidden border-b-2 border-[#7FB7BC] bg-[#EFF7FA]">
        <img
          src={item.imageUrl}
          alt={item.title}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <span
          className={`absolute left-3 top-3 rounded-full border-2 px-2.5 py-0.5 text-xs font-bold ${PRIORITY_STYLE[item.priority]}`}
        >
          {item.priority === 'high'
            ? 'Top Wish'
            : item.priority === 'medium'
              ? 'Preferred'
              : 'Bonus Idea'}
        </span>
        <span className="absolute right-3 top-3 rounded-full border-2 border-[#1E4652] bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-[#0F2937] shadow-[2px_2px_0_#8ABEC2]">
          {formatCurrency(item.estimatedPrice, item.currency)}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#1B434E]">
            <span className="flex items-center gap-1.5">
              <Tag className="h-3.5 w-3.5 text-[#1F6A56]" />
              <span>{item.category}</span>
            </span>
            {item.productUrl && (
              <a
                href={item.productUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[#C8353B] hover:underline"
              >
                <span>Product link</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
          <h3 className="mt-1.5 text-base font-bold text-[#0F2937]">{item.title}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#36525E]">{item.description}</p>
          {item.notes && (
            <p className="mt-2.5 rounded-lg border border-[#8ABEC2] bg-[#F2F8FA] px-3 py-2 text-xs italic text-[#27414D]">
              “{item.notes}”
            </p>
          )}
        </div>

        {(onEdit || onRemove) && (
          <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#CBECE9] pt-3">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(item)}
                className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#C49027] bg-[#FFF4D4] px-3 py-1.5 text-xs font-bold text-[#6B4700] transition hover:bg-[#FCE8AE]"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </button>
            )}
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(item)}
                className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#D6767C] bg-[#FDEBED] px-3 py-1.5 text-xs font-bold text-[#982228] transition hover:bg-[#FAD6DB]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
};
