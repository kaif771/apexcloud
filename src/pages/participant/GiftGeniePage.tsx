import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Bot, Check, PlusCircle, Send, Sparkles, Wand2 } from 'lucide-react';
import { useExchangeState } from '@/hooks/useExchangeState';
import { useToast } from '@/hooks/useToast';
import { aiService } from '@/services/aiService';
import { GiftGenieMessage, GiftSuggestion, WishlistCategory } from '@/types';
import { formatCurrency } from '@/utils/formatters';

const CATEGORIES: Array<WishlistCategory | 'Any'> = [
  'Any',
  'Cozy & Warm',
  'Books & Culture',
  'Tech & Desk',
  'Artisan Food',
  'Wellness',
  'Experiences',
];

export const GiftGeniePage: React.FC = () => {
  const {
    missions,
    recipientProfile,
    completeMission,
    addWishlistItem,
  } = useExchangeState();
  const { showToast } = useToast();

  const [budget, setBudget] = useState<number>(50);
  const [interests, setInterests] = useState(recipientProfile.interests.join(', '));
  const [category, setCategory] = useState<WishlistCategory | 'Any'>('Any');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [selectedIdeaId, setSelectedIdeaId] = useState<string | null>(null);

  const [conversation, setConversation] = useState<GiftGenieMessage[]>([
    {
      id: 'genie-welcome',
      sender: 'genie',
      timestamp: 'Now',
      isMockAiNotice: true,
      text: `Hello! I’m Gift Genie — your holiday ideation concierge. (Frontend prototype using simulated mock recommendations; no live AI model is connected yet.) I’ve preloaded ${recipientProfile.codename}’s preference summary on the left so you can generate thoughtful gift ideas in seconds.`,
    },
  ]);

  const handleAskGenie = async (e: React.FormEvent) => {
    e.preventDefault();
    const userPrompt =
      prompt.trim() || `Suggest thoughtful gifts around $${budget} for ${interests}`;

    const userMsg: GiftGenieMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: `${userPrompt} (Budget: ~$${budget} · Category: ${category})`,
      timestamp: 'Just now',
    };

    setConversation((prev) => [...prev, userMsg]);
    setPrompt('');
    setLoading(true);

    try {
      const response = await aiService.askGiftGenie({
        prompt: userPrompt,
        budget,
        interests,
        category,
      });

      const genieMsg: GiftGenieMessage = {
        id: `g-${Date.now()}`,
        sender: 'genie',
        text: response.replyText,
        suggestions: response.suggestions,
        timestamp: 'Just now',
        isMockAiNotice: true,
      };
      setConversation((prev) => [...prev, genieMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectIdeaForMission = (sug: GiftSuggestion) => {
    setSelectedIdeaId(sug.id);
    const mission3 = missions.find((m) => m.id === 'msn-03');
    if (mission3 && mission3.status !== 'completed') {
      completeMission('msn-03');
      showToast(
        'Mission 3 Completed!',
        `Selected "${sug.title}" as your surprise gift direction.`,
      );
    } else {
      showToast('Idea Selected', `"${sug.title}" marked as your top surprise candidate.`);
    }
  };

  const handleSaveToWishlist = (sug: GiftSuggestion) => {
    addWishlistItem({
      title: sug.title,
      description: sug.reason,
      estimatedPrice: sug.estimatedPrice,
      category: sug.category,
      priority: 'medium',
      notes: 'Saved from Gift Genie (Mock Prototype)',
    });
    setSavedIds((prev) => ({ ...prev, [sug.id]: true }));
    showToast('Added to Wishlist', `"${sug.title}" saved to your personal wishlist.`);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Recipient Summary & Inputs */}
      <aside className="space-y-4 lg:col-span-4">
        <div className="glass-panel rounded-3xl p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-champagne-300">
              Recipient Preference Summary
            </span>
            <span className="rounded-full border border-champagne-400/25 bg-champagne-400/10 px-2 py-0.5 text-[10px] text-champagne-200">
              {recipientProfile.codename}
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-frost-muted">
            {recipientProfile.personalityNote}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {recipientProfile.favoriteColors.map((col) => (
              <span
                key={col}
                className="rounded-md border border-white/10 bg-midnight-900/70 px-2 py-0.5 text-[11px] text-frost-muted"
              >
                {col}
              </span>
            ))}
          </div>
        </div>

        <div className="glass-panel-elevated rounded-3xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-champagne-300">
            <Wand2 className="h-4 w-4" />
            <span>Genie Parameters</span>
          </div>
          <p className="mt-1 text-[11px] text-frost-muted">
            Frontend prototype · Mock recommendations generated locally.
          </p>

          <div className="mt-4 space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label htmlFor="genie-budget" className="font-medium text-frost-muted">
                  Target Budget
                </label>
                <span className="font-mono font-semibold text-champagne-200">
                  {formatCurrency(budget)}
                </span>
              </div>
              <input
                id="genie-budget"
                type="range"
                min={15}
                max={150}
                step={5}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-full accent-[#D8B76A]"
              />
              <div className="mt-1 flex justify-between text-[10px] text-frost-slate">
                <span>$15</span>
                <span>$75</span>
                <span>$150</span>
              </div>
            </div>

            <div>
              <label
                htmlFor="genie-interests"
                className="mb-1.5 block text-xs font-medium text-frost-muted"
              >
                Recipient Interests & Clues
              </label>
              <textarea
                id="genie-interests"
                rows={3}
                value={interests}
                onChange={(e) => setInterests(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3 py-2 text-xs text-frost-white outline-none focus:border-champagne-400/50"
              />
            </div>

            <div>
              <label
                htmlFor="genie-category"
                className="mb-1.5 block text-xs font-medium text-frost-muted"
              >
                Gift Category
              </label>
              <select
                id="genie-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as WishlistCategory | 'Any')}
                className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3 py-2 text-xs text-frost-white outline-none focus:border-champagne-400/50"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Chat & Recommendations */}
      <section className="glass-panel flex min-h-[560px] flex-col rounded-3xl lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-champagne-400/35 bg-champagne-400/15 text-champagne-200">
              <Bot className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-frost-white">
                Gift Genie Concierge
              </h2>
              <p className="text-[11px] text-frost-muted">
                Frontend Prototype · No live AI model connected yet
              </p>
            </div>
          </div>
          <span className="rounded-full border border-champagne-400/35 bg-champagne-400/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-champagne-200">
            Mock AI Prototype
          </span>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {conversation.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.sender === 'user'
                    ? 'border border-champagne-400/35 bg-champagne-400/15 text-frost-white'
                    : 'border border-white/10 bg-midnight-900/80 text-frost-white'
                }`}
              >
                <p>{msg.text}</p>
              </div>

              {msg.suggestions && msg.suggestions.length > 0 && (
                <div className="mt-3 grid w-full gap-3 sm:grid-cols-3">
                  {msg.suggestions.map((sug) => {
                    const isSaved = Boolean(savedIds[sug.id]);
                    const isSelected = selectedIdeaId === sug.id;
                    return (
                      <div
                        key={sug.id}
                        className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                          isSelected
                            ? 'border-emerald-400/50 bg-emerald-950/20'
                            : 'border-champagne-400/25 bg-midnight-950/75'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded-full bg-champagne-400/15 px-2 py-0.5 text-[10px] font-semibold text-champagne-200">
                              {sug.category}
                            </span>
                            <span className="font-mono text-xs font-semibold text-champagne-300">
                              ~{formatCurrency(sug.estimatedPrice)}
                            </span>
                          </div>
                          <h4 className="mt-2 font-display text-sm font-semibold text-frost-white">
                            {sug.title}
                          </h4>
                          <p className="mt-1.5 text-xs leading-relaxed text-frost-muted">
                            {sug.reason}
                          </p>
                        </div>

                        <div className="mt-3 space-y-2 border-t border-white/10 pt-2.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="inline-flex items-center gap-1 text-emerald-300">
                              <Sparkles className="h-3 w-3" />
                              {sug.matchScore}% clue fit
                            </span>
                            <button
                              type="button"
                              disabled={isSaved}
                              onClick={() => handleSaveToWishlist(sug)}
                              className="inline-flex items-center gap-1 text-champagne-200 hover:underline disabled:opacity-60"
                            >
                              {isSaved ? (
                                <>
                                  <Check className="h-3 w-3" />
                                  Saved
                                </>
                              ) : (
                                <>
                                  <PlusCircle className="h-3 w-3" />
                                  Wishlist
                                </>
                              )}
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleSelectIdeaForMission(sug)}
                            className={`w-full rounded-lg py-1.5 text-[11px] font-semibold transition ${
                              isSelected
                                ? 'bg-emerald-400/20 text-emerald-200'
                                : 'border border-champagne-400/35 bg-champagne-400/15 text-champagne-100 hover:bg-champagne-400/25'
                            }`}
                          >
                            {isSelected ? 'Selected for Surprise ✓' : 'Select Idea (Mission 3)'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          ))}

          {loading && (
            <div className="text-xs italic text-champagne-200">
              Gift Genie is preparing simulated mock suggestions...
            </div>
          )}
        </div>

        <form
          onSubmit={handleAskGenie}
          className="flex items-center gap-2 border-t border-white/10 p-4"
        >
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe a vibe, hobby, or ask for fresh ideas..."
            className="flex-1 rounded-xl border border-white/10 bg-midnight-900/80 px-4 py-2.5 text-sm text-frost-white outline-none focus:border-champagne-400/50"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-champagne-400 to-champagne-500 px-4 py-2.5 text-xs font-semibold text-midnight-950 transition hover:brightness-110 disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            <span>Generate Ideas</span>
          </button>
        </form>
      </section>
    </div>
  );
};
