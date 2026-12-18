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
  high: 'border-champagne-400/40 bg-champagne-400/15 text-champagne-200',
  medium: 'border-sky-400/30 bg-sky-400/10 text-sky-200',
  'nice-to-have': 'border-white/15 bg-white/5 text-frost-muted',
};

export const WishlistCard: React.FC<WishlistCardProps> = ({ item, onEdit, onRemove }) => {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="glass-panel group flex flex-col overflow-hidden rounded-2xl transition hover:border-champagne-400/40"
    >
      <div className="relative h-40 w-full overflow-hidden border-b border-white/10 bg-midnight-900">
        <img
          src={item.imageUrl}
          alt={item.title}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <span
          className={`absolute left-3 top-3 rounded-full border px-2.5 py-0.5 text-[11px] font-medium backdrop-blur-md ${PRIORITY_STYLE[item.priority]}`}
        >
          {item.priority === 'high'
            ? 'Top Wish'
            : item.priority === 'medium'
              ? 'Preferred'
              : 'Bonus Idea'}
        </span>
        <span className="absolute right-3 top-3 rounded-full border border-champagne-400/35 bg-midnight-950/85 px-2.5 py-0.5 font-mono text-xs font-semibold text-champagne-200 backdrop-blur-md">
          {formatCurrency(item.estimatedPrice, item.currency)}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-champagne-300">
            <span className="flex items-center gap-1.5">
              <Tag className="h-3 w-3" />
              <span>{item.category}</span>
            </span>
            {item.productUrl && (
              <a
                href={item.productUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-champagne-200 hover:underline"
              >
                <span>Product link</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
          <h3 className="mt-1.5 font-display text-base font-semibold text-frost-white">
            {item.title}
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-frost-muted">{item.description}</p>
          {item.notes && (
            <p className="mt-2 rounded-lg border border-white/5 bg-midnight-900/50 px-2.5 py-1.5 text-[11px] italic text-frost-muted">
              “{item.notes}”
            </p>
          )}
        </div>

        {(onEdit || onRemove) && (
          <div className="mt-4 flex items-center justify-end gap-2 border-t border-white/5 pt-3">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(item)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-champagne-400/25 bg-champagne-400/10 px-2.5 py-1 text-xs font-medium text-champagne-200 transition hover:bg-champagne-400/20"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </button>
            )}
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(item)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-festive-red/30 bg-festive-red/15 px-2.5 py-1 text-xs font-medium text-rose-200 transition hover:bg-festive-red/25"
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
