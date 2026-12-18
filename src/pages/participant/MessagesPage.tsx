import React, { useMemo, useState } from 'react';
import { EyeOff, Lock, MessageSquareOff, Send, ShieldCheck, Trash2 } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { useExchangeState } from '@/hooks/useExchangeState';
import { useToast } from '@/hooks/useToast';
import { AnonymousMessage } from '@/types';

export const MessagesPage: React.FC = () => {
  const { messages, mysteryState, sendAnonymousMessage, clearChannelMessages } =
    useExchangeState();
  const { showToast } = useToast();

  const [activeChannel, setActiveChannel] =
    useState<AnonymousMessage['channel']>('to-my-recipient');
  const [draft, setDraft] = useState('');

  const thread = useMemo(
    () => messages.filter((m) => m.channel === activeChannel),
    [messages, activeChannel],
  );

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    sendAnonymousMessage(activeChannel, draft);
    setDraft('');
    showToast('Anonymous whisper sent', 'Your real identity remains hidden.');
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <aside className="space-y-4 lg:col-span-4">
        <div className="glass-panel-elevated rounded-3xl p-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-[11px] font-semibold text-emerald-200">
            <EyeOff className="h-3.5 w-3.5" />
            <span>Sender Identity Masked</span>
          </div>
          <h2 className="mt-3 font-display text-xl font-semibold text-frost-white">
            Anonymous Winter Whispers
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-frost-muted">
            Ask gift questions or send festive notes without ever revealing your real name, email,
            or location.
          </p>

          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              onClick={() => setActiveChannel('to-my-recipient')}
              className={`w-full rounded-2xl border p-3.5 text-left transition ${
                activeChannel === 'to-my-recipient'
                  ? 'border-champagne-400/45 bg-champagne-400/15 text-frost-white'
                  : 'border-white/10 bg-midnight-900/60 text-frost-muted hover:text-frost-white'
              }`}
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-champagne-300">
                Recipient Thread
              </p>
              <p className="mt-1 text-sm font-medium">
                To Codename: {mysteryState.recipientCodename}
              </p>
              <p className="mt-0.5 text-[11px] text-frost-muted">
                Shown as “Your Secret Santa”
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveChannel('to-my-santa')}
              className={`w-full rounded-2xl border p-3.5 text-left transition ${
                activeChannel === 'to-my-santa'
                  ? 'border-champagne-400/45 bg-champagne-400/15 text-frost-white'
                  : 'border-white/10 bg-midnight-900/60 text-frost-muted hover:text-frost-white'
              }`}
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-rose-300">
                Santa Thread
              </p>
              <p className="mt-1 text-sm font-medium">With Your Mystery Santa</p>
              <p className="mt-0.5 text-[11px] text-frost-muted">
                Shown via your seasonal codename
              </p>
            </button>
          </div>
        </div>
      </aside>

      <section className="glass-panel flex min-h-[520px] flex-col rounded-3xl lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Lock className="h-4 w-4 text-champagne-300" />
            <div>
              <h3 className="font-display text-base font-semibold text-frost-white">
                {activeChannel === 'to-my-recipient'
                  ? `Anonymous Thread · ${mysteryState.recipientCodename}`
                  : 'Anonymous Thread · Your Mystery Santa'}
              </h3>
              <p className="text-[11px] text-frost-muted">
                Mock conversation stored locally · Sender identities protected
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-frost-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
              Masked
            </span>
            {thread.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  clearChannelMessages(activeChannel);
                  showToast('Thread cleared', 'Showing empty conversation state.', 'info');
                }}
                title="Clear demo thread"
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-frost-muted hover:text-rose-200"
              >
                <Trash2 className="h-3 w-3" />
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {thread.length === 0 ? (
            <EmptyState
              icon={MessageSquareOff}
              title="No anonymous whispers yet"
              description="Send the first mystery note below. Your identity stays concealed behind your seasonal codename."
            />
          ) : (
            thread.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.isOwnMessage ? 'items-end' : 'items-start'}`}
              >
                <div className="mb-1 flex items-center gap-2 text-[11px] text-frost-muted">
                  <span className="font-medium text-champagne-200">{msg.senderAlias}</span>
                  <span>·</span>
                  <span>{msg.timestamp}</span>
                </div>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.isOwnMessage
                      ? 'rounded-tr-sm border border-champagne-400/35 bg-champagne-400/15 text-frost-white'
                      : 'rounded-tl-sm border border-white/10 bg-midnight-900/85 text-frost-white'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={handleSend}
          className="flex items-center gap-2 border-t border-white/10 p-4"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Write an anonymous seasonal message..."
            className="flex-1 rounded-xl border border-white/10 bg-midnight-900/80 px-4 py-2.5 text-sm text-frost-white outline-none focus:border-champagne-400/50"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-champagne-400 to-champagne-500 px-4 py-2.5 text-xs font-semibold text-midnight-950 transition hover:brightness-110"
          >
            <Send className="h-4 w-4" />
            <span>Send</span>
          </button>
        </form>
      </section>
    </div>
  );
};
