import React, { useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Gift, Plus, Sparkles } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { Modal } from '@/components/common/Modal';
import { WishlistCard } from '@/components/common/WishlistCard';
import { useExchangeState } from '@/hooks/useExchangeState';
import { useToast } from '@/hooks/useToast';
import { WishlistCategory, WishlistItem } from '@/types';

const CATEGORIES: Array<WishlistCategory | 'All'> = [
  'All',
  'Cozy & Warm',
  'Books & Culture',
  'Tech & Desk',
  'Artisan Food',
  'Wellness',
  'Experiences',
];

export const WishlistPage: React.FC = () => {
  const { wishlist, addWishlistItem, updateWishlistItem, removeWishlistItem } = useExchangeState();
  const { showToast } = useToast();

  const [selectedCategory, setSelectedCategory] = useState<WishlistCategory | 'All'>('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<WishlistItem | null>(null);
  const [itemToDelete, setItemToDelete] = useState<WishlistItem | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [productUrl, setProductUrl] = useState('');
  const [estimatedPrice, setEstimatedPrice] = useState('45');
  const [category, setCategory] = useState<WishlistCategory>('Cozy & Warm');
  const [priority, setPriority] = useState<WishlistItem['priority']>('high');
  const [notes, setNotes] = useState('');

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'All') return wishlist;
    return wishlist.filter((item) => item.category === selectedCategory);
  }, [wishlist, selectedCategory]);

  const progressPct = Math.min(100, Math.round((wishlist.length / 5) * 100));

  const openAddModal = () => {
    setEditingItem(null);
    setTitle('');
    setDescription('');
    setProductUrl('');
    setEstimatedPrice('45');
    setCategory('Cozy & Warm');
    setPriority('high');
    setNotes('');
    setIsModalOpen(true);
  };

  const openEditModal = (item: WishlistItem) => {
    setEditingItem(item);
    setTitle(item.title);
    setDescription(item.description);
    setProductUrl(item.productUrl ?? '');
    setEstimatedPrice(String(item.estimatedPrice));
    setCategory(item.category);
    setPriority(item.priority);
    setNotes(item.notes ?? '');
    setIsModalOpen(true);
  };

  const handleSaveGift = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const payload = {
      title,
      description: description || 'Thoughtful holiday wish item.',
      productUrl,
      estimatedPrice: Number(estimatedPrice) || 35,
      category,
      priority,
      notes,
    };

    if (editingItem) {
      updateWishlistItem(editingItem.id, payload);
      showToast('Wishlist updated', `Saved changes to "${title.trim()}".`);
    } else {
      addWishlistItem(payload);
      showToast('Gift added to wishlist', `"${title.trim()}" is now visible to your Santa.`);
    }
    setIsModalOpen(false);
  };

  const handleConfirmDelete = () => {
    if (!itemToDelete) return;
    removeWishlistItem(itemToDelete.id);
    showToast('Gift removed', `"${itemToDelete.title}" deleted from wishlist.`, 'warning');
    setItemToDelete(null);
  };

  return (
    <div className="space-y-6">
      <section className="glass-panel-elevated flex flex-col justify-between gap-5 rounded-3xl p-6 sm:flex-row sm:items-center">
        <div className="flex-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-champagne-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Signal Your Preferences</span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-semibold text-frost-white">
            Your Winter Wishlist ({wishlist.length} Items)
          </h2>
          <div className="mt-3 max-w-md">
            <div className="mb-1 flex items-center justify-between text-xs text-frost-muted">
              <span>Wishlist completion (5 recommended)</span>
              <span className="font-mono font-semibold text-champagne-200">{progressPct}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-midnight-900">
              <div
                className="h-full rounded-full bg-gradient-to-r from-champagne-500 to-champagne-200 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-champagne-400 to-champagne-500 px-5 py-3 text-sm font-semibold text-midnight-950 transition hover:brightness-110"
        >
          <Plus className="h-4 w-4" />
          Add Gift Wish
        </button>
      </section>

      <section className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
              selectedCategory === cat
                ? 'border-champagne-400/50 bg-champagne-400/15 text-champagne-100'
                : 'border-white/10 bg-midnight-900/60 text-frost-muted hover:text-frost-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </section>

      {filteredItems.length === 0 ? (
        <EmptyState
          icon={Gift}
          title="No wishes in this category yet"
          description="Add a thoughtful gift idea or switch categories to view your saved wishlist."
          action={
            <button
              type="button"
              onClick={openAddModal}
              className="rounded-xl bg-champagne-400 px-4 py-2 text-xs font-semibold text-midnight-950"
            >
              Add Gift Wish
            </button>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence>
            {filteredItems.map((item) => (
              <WishlistCard
                key={item.id}
                item={item}
                onEdit={openEditModal}
                onRemove={(target) => setItemToDelete(target)}
              />
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Add / Edit Gift Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? 'Edit Gift Wish' : 'Add a Gift to Your Wishlist'}
        subtitle="Persisted locally in your browser during the Phase 2 prototype."
      >
        <form onSubmit={handleSaveGift} className="space-y-4">
          <div>
            <label htmlFor="wish-title" className="mb-1 block text-xs font-medium text-frost-muted">
              Gift Title
            </label>
            <input
              id="wish-title"
              type="text"
              required
              placeholder="e.g. Merino Wool Cable-Knit Throw"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3.5 py-2.5 text-sm text-frost-white outline-none focus:border-champagne-400/50"
            />
          </div>

          <div>
            <label htmlFor="wish-desc" className="mb-1 block text-xs font-medium text-frost-muted">
              Description
            </label>
            <textarea
              id="wish-desc"
              rows={2}
              placeholder="Color, edition, or craft details for your Secret Santa..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3.5 py-2 text-sm text-frost-white outline-none focus:border-champagne-400/50"
            />
          </div>

          <div>
            <label htmlFor="wish-url" className="mb-1 block text-xs font-medium text-frost-muted">
              Product URL (Optional)
            </label>
            <input
              id="wish-url"
              type="url"
              placeholder="https://example.com/product"
              value={productUrl}
              onChange={(e) => setProductUrl(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3.5 py-2 text-sm text-frost-white outline-none focus:border-champagne-400/50"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="wish-price" className="mb-1 block text-xs font-medium text-frost-muted">
                Estimated Price (USD)
              </label>
              <input
                id="wish-price"
                type="number"
                min={5}
                max={500}
                value={estimatedPrice}
                onChange={(e) => setEstimatedPrice(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3.5 py-2 text-sm text-frost-white outline-none focus:border-champagne-400/50"
              />
            </div>

            <div>
              <label htmlFor="wish-cat" className="mb-1 block text-xs font-medium text-frost-muted">
                Category
              </label>
              <select
                id="wish-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as WishlistCategory)}
                className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3 py-2 text-sm text-frost-white outline-none focus:border-champagne-400/50"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="wish-priority"
                className="mb-1 block text-xs font-medium text-frost-muted"
              >
                Priority
              </label>
              <select
                id="wish-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as WishlistItem['priority'])}
                className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3 py-2 text-sm text-frost-white outline-none focus:border-champagne-400/50"
              >
                <option value="high">Top Wish</option>
                <option value="medium">Preferred</option>
                <option value="nice-to-have">Bonus Idea</option>
              </select>
            </div>

            <div>
              <label htmlFor="wish-notes" className="mb-1 block text-xs font-medium text-frost-muted">
                Optional Note
              </label>
              <input
                id="wish-notes"
                type="text"
                placeholder="Size or scent note"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3.5 py-2 text-sm text-frost-white outline-none focus:border-champagne-400/50"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="rounded-xl border border-white/10 px-4 py-2 text-xs font-medium text-frost-muted hover:text-frost-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-champagne-400 to-champagne-500 px-5 py-2 text-xs font-semibold text-midnight-950"
            >
              {editingItem ? 'Save Changes' : 'Save Gift Wish'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(itemToDelete)}
        onClose={() => setItemToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Gift Wish?"
        message={`Remove "${itemToDelete?.title ?? ''}" from your wishlist? You can always add it again later.`}
        confirmLabel="Delete Gift"
      />
    </div>
  );
};
