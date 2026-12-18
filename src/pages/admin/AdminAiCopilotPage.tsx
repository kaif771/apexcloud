import React, { useState } from 'react';
import { BarChart3, Bot, Send, Sparkles } from 'lucide-react';
import { useExchangeState } from '@/hooks/useExchangeState';
import { aiService } from '@/services/aiService';

interface CopilotMessage {
  id: string;
  sender: 'admin' | 'copilot';
  text: string;
}

const SUGGESTED_QUESTIONS = [
  'Who has pending wishlists right now?',
  'Is our matching draw ready with zero conflicts?',
  'Summarize budget & deadline pacing across events.',
];

export const AdminAiCopilotPage: React.FC = () => {
  const { events, participants } = useExchangeState();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<CopilotMessage[]>([
    {
      id: 'cp-init',
      sender: 'copilot',
      text: 'Welcome to North Pole AI Copilot! (Frontend prototype using mock AI insights; no live LLM service is connected yet.) Ask about wishlist readiness, matching constraints, or deadline pacing.',
    },
  ]);

  const askQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed) return;

    setMessages((prev) => [
      ...prev,
      { id: `adm-${Date.now()}`, sender: 'admin', text: trimmed },
    ]);
    setInput('');
    setLoading(true);

    try {
      await new Promise((r) => window.setTimeout(r, 420));
      const reply = await aiService.askAdminCopilot(trimmed, { events, participants });
      setMessages((prev) => [
        ...prev,
        { id: `cp-${Date.now()}`, sender: 'copilot', text: reply },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const pendingCount = participants.filter((p) => p.wishlistCompletion < 60).length;
  const avgWishlist = Math.round(
    participants.reduce((s, p) => s + p.wishlistCompletion, 0) / Math.max(1, participants.length),
  );

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <aside className="space-y-4 lg:col-span-4">
        <div className="command-panel rounded-3xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-champagne-300">
            <BarChart3 className="h-4 w-4" />
            <span>Event Statistics Context</span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl border border-white/10 bg-midnight-950/65 p-3">
              <p className="text-[11px] text-frost-muted">Events</p>
              <p className="mt-0.5 font-mono text-lg font-semibold text-frost-white">
                {events.length}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-midnight-950/65 p-3">
              <p className="text-[11px] text-frost-muted">Mean Wishlist</p>
              <p className="mt-0.5 font-mono text-lg font-semibold text-champagne-200">
                {avgWishlist}%
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-champagne-300">
            <Sparkles className="h-4 w-4" />
            <span>Mock AI Insights</span>
          </div>
          <div className="mt-2.5 space-y-2.5 text-xs">
            <div className="rounded-xl border border-white/10 bg-midnight-950/65 p-3">
              <p className="font-semibold text-frost-white">Wishlist Nudge Opportunity</p>
              <p className="mt-1 text-frost-muted">
                {pendingCount} mock participant(s) sit below 60% wishlist completion before Dec 20.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-midnight-950/65 p-3">
              <p className="font-semibold text-frost-white">Derangement Readiness</p>
              <p className="mt-1 text-frost-muted">
                All {events.length} demo events pass simulated rule checks.
              </p>
            </div>
          </div>

          <div className="mt-5 border-t border-white/10 pt-4">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-frost-muted">
              Suggested Prompts
            </p>
            <div className="space-y-2">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => askQuestion(q)}
                  className="w-full rounded-xl border border-white/10 bg-midnight-900/70 px-3 py-2 text-left text-xs text-frost-muted transition hover:border-champagne-400/40 hover:text-frost-white"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>

      <section className="command-panel flex min-h-[540px] flex-col rounded-3xl lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-400/35 bg-festive-red/20 text-rose-200">
              <Bot className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-frost-white">
                North Pole AI Copilot
              </h2>
              <p className="text-[11px] text-frost-muted">
                Prototype UI · Mock insights only until real AI service integration
              </p>
            </div>
          </div>
          <span className="rounded-full border border-champagne-400/35 bg-champagne-400/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-champagne-200">
            Prototype · Mock AI
          </span>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'admin' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.sender === 'admin'
                    ? 'border border-rose-400/35 bg-festive-red/15 text-frost-white'
                    : 'border border-white/10 bg-midnight-900/80 text-frost-white'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="inline-flex items-center gap-2 rounded-xl border border-champagne-400/20 bg-midnight-900/70 px-3.5 py-2 text-xs text-champagne-200">
              <span className="h-2 w-2 animate-ping rounded-full bg-champagne-400" />
              <span>Copilot is compiling simulated event insights...</span>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            askQuestion(input);
          }}
          className="flex items-center gap-2 border-t border-white/10 p-4"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about pending wishlists, deadlines, or event health..."
            className="flex-1 rounded-xl border border-white/10 bg-midnight-950/80 px-4 py-2.5 text-sm text-frost-white outline-none focus:border-champagne-400/50"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-champagne-400 to-champagne-500 px-4 py-2.5 text-xs font-semibold text-midnight-950 transition hover:brightness-110 disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            <span>Send</span>
          </button>
        </form>
      </section>
    </div>
  );
};
