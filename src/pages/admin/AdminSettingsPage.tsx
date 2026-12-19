import React, { useState } from 'react';
import { BellRing, Palette, RotateCcw, Save, Settings2, Shield, UserCog } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useAuth } from '@/hooks/useAuth';
import { useExchangeState } from '@/hooks/useExchangeState';
import { useToast } from '@/hooks/useToast';
import { AdminSettingsState } from '@/types';

export const AdminSettingsPage: React.FC = () => {
  const { user, logout } = useAuth();
  const { adminSettings, updateAdminSettings, resetDemoWorkspace } = useExchangeState();
  const { showToast } = useToast();
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateAdminSettings({ ...adminSettings });
    showToast('Command settings saved', 'Preferences updated in local storage.');
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Organizer Profile */}
        <section className="command-panel space-y-4 rounded-3xl p-6 lg:col-span-6">
          <div className="flex items-center gap-2 text-champagne-300">
            <UserCog className="h-4 w-4" />
            <h2 className="font-display text-lg font-semibold text-frost-white">
              Organizer Profile
            </h2>
          </div>

          <div>
            <label htmlFor="org-name" className="mb-1 block text-xs font-medium text-frost-muted">
              Organizer Name
            </label>
            <input
              id="org-name"
              type="text"
              value={adminSettings.organizerName}
              onChange={(e) => updateAdminSettings({ organizerName: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-midnight-950/80 px-3.5 py-2.5 text-sm text-frost-white outline-none focus:border-champagne-400/50"
            />
          </div>

          <div>
            <label htmlFor="org-title" className="mb-1 block text-xs font-medium text-frost-muted">
              Command Role Title
            </label>
            <input
              id="org-title"
              type="text"
              value={adminSettings.organizerTitle}
              onChange={(e) => updateAdminSettings({ organizerTitle: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-midnight-950/80 px-3.5 py-2.5 text-sm text-frost-white outline-none focus:border-champagne-400/50"
            />
          </div>

          <div>
            <label htmlFor="org-email" className="mb-1 block text-xs font-medium text-frost-muted">
              Contact Email
            </label>
            <input
              id="org-email"
              type="email"
              value={adminSettings.organizerEmail}
              onChange={(e) => updateAdminSettings({ organizerEmail: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-midnight-950/80 px-3.5 py-2.5 text-sm text-frost-white outline-none focus:border-champagne-400/50"
            />
          </div>
        </section>

        {/* Event Defaults */}
        <section className="command-panel space-y-4 rounded-3xl p-6 lg:col-span-6">
          <div className="flex items-center gap-2 text-champagne-300">
            <Settings2 className="h-4 w-4" />
            <h2 className="font-display text-lg font-semibold text-frost-white">
              Event Defaults
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="set-curr" className="mb-1 block text-xs font-medium text-frost-muted">
                Default Currency
              </label>
              <select
                id="set-curr"
                value={adminSettings.defaultCurrency}
                onChange={(e) => updateAdminSettings({ defaultCurrency: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-midnight-950/80 px-3.5 py-2.5 text-sm text-frost-white outline-none focus:border-champagne-400/50"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>

            <div>
              <label htmlFor="set-cap" className="mb-1 block text-xs font-medium text-frost-muted">
                Default Budget Cap
              </label>
              <input
                id="set-cap"
                type="number"
                value={adminSettings.defaultBudgetCap}
                onChange={(e) =>
                  updateAdminSettings({ defaultBudgetCap: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-white/10 bg-midnight-950/80 px-3.5 py-2.5 text-sm text-frost-white outline-none focus:border-champagne-400/50"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-midnight-950/60 p-3.5">
            <div>
              <p className="text-sm font-medium text-frost-white">Enable Mystery Envelope Clues</p>
              <p className="text-xs text-frost-muted">
                Unlock progressive recipient clues via participant missions.
              </p>
            </div>
            <input
              type="checkbox"
              checked={adminSettings.enableMysteryClues}
              onChange={(e) => updateAdminSettings({ enableMysteryClues: e.target.checked })}
              className="h-4 w-4 accent-[#D8B76A]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-midnight-950/60 p-3.5">
            <div>
              <p className="text-sm font-medium text-frost-white">Enable Anonymous Whisper Chat</p>
              <p className="text-xs text-frost-muted">
                Allow masked messaging between Secret Santa and recipient.
              </p>
            </div>
            <input
              type="checkbox"
              checked={adminSettings.enableAnonymousChat}
              onChange={(e) => updateAdminSettings({ enableAnonymousChat: e.target.checked })}
              className="h-4 w-4 accent-[#D8B76A]"
            />
          </label>
        </section>
      </div>

      {/* Theme Preferences + Account Settings */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="command-panel space-y-4 rounded-3xl p-6 lg:col-span-6">
          <div className="flex items-center gap-2 text-champagne-300">
            <Palette className="h-4 w-4" />
            <h2 className="font-display text-lg font-semibold text-frost-white">
              Theme Preferences
            </h2>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-frost-muted">
              Snow Particle Density
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['subtle', 'normal', 'off'] as AdminSettingsState['snowDensity'][]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => updateAdminSettings({ snowDensity: mode })}
                  className={`rounded-xl border py-2 text-xs font-medium capitalize transition ${
                    adminSettings.snowDensity === mode
                      ? 'border-champagne-400/50 bg-champagne-400/15 text-champagne-100'
                      : 'border-white/10 bg-midnight-950/60 text-frost-muted hover:text-frost-white'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-frost-muted">
              Seasonal Accent Preset
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['champagne', 'crimson', 'aurora'] as AdminSettingsState['themeAccent'][]).map(
                (accent) => (
                  <button
                    key={accent}
                    type="button"
                    onClick={() => updateAdminSettings({ themeAccent: accent })}
                    className={`rounded-xl border py-2 text-xs font-medium capitalize transition ${
                      adminSettings.themeAccent === accent
                        ? 'border-champagne-400/50 bg-champagne-400/15 text-champagne-100'
                        : 'border-white/10 bg-midnight-950/60 text-frost-muted hover:text-frost-white'
                    }`}
                  >
                    {accent}
                  </button>
                ),
              )}
            </div>
          </div>
        </section>

        <section className="command-panel flex flex-col justify-between space-y-4 rounded-3xl p-6 lg:col-span-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-rose-300">
              <Shield className="h-4 w-4" />
              <h2 className="font-display text-lg font-semibold text-frost-white">
                Account Settings
              </h2>
            </div>

            <div className="rounded-xl border border-white/10 bg-midnight-950/60 p-3.5 text-xs">
              <p className="text-frost-muted">
                Active Session:{' '}
                <strong className="text-frost-white">{user?.email ?? 'Demo Admin'}</strong>
              </p>
              <p className="mt-1 text-[11px] text-frost-slate">
                Auth Provider: Mock Demo Session (Cognito integration planned for future phase).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-champagne-400/35 bg-champagne-400/10 px-4 py-2 text-xs font-semibold text-champagne-200 hover:bg-champagne-400/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo Data
            </button>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/35 bg-festive-red/15 px-4 py-2 text-xs font-semibold text-rose-200 hover:bg-festive-red/25"
            >
              Sign Out Demo Session
            </button>
          </div>
        </section>
      </div>

      {/* Notification Preferences */}
      <section className="command-panel rounded-3xl p-6">
        <div className="mb-4 flex items-center gap-2 text-rose-300">
          <BellRing className="h-4 w-4" />
          <h2 className="font-display text-lg font-semibold text-frost-white">
            Notification Preferences
          </h2>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {[
            {
              key: 'notifyOnWishlistMilestone' as const,
              title: 'Wishlist Milestones',
              desc: 'Alert when events cross 75% and 90% readiness.',
            },
            {
              key: 'notifyOnDeadlineAlert' as const,
              title: 'Deadline Reminders',
              desc: 'Send 48-hour warning before wishlist lock & exchange.',
            },
            {
              key: 'notifyDailyDigest' as const,
              title: 'Daily North Pole Digest',
              desc: 'Receive morning summary of organizer metrics.',
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-start justify-between gap-3 rounded-2xl border border-white/10 bg-midnight-950/60 p-4"
            >
              <div>
                <p className="text-sm font-medium text-frost-white">{item.title}</p>
                <p className="mt-1 text-xs text-frost-muted">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={adminSettings[item.key]}
                onChange={(e) => updateAdminSettings({ [item.key]: e.target.checked })}
                className="mt-1 h-4 w-4 accent-[#D8B76A]"
              />
            </label>
          ))}
        </div>

        <div className="mt-5 flex justify-end border-t border-white/10 pt-4">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-champagne-400 to-champagne-500 px-5 py-2.5 text-xs font-semibold text-midnight-950 transition hover:brightness-110"
          >
            <Save className="h-4 w-4" />
            Save Command Settings
          </button>
        </div>
      </section>

      <ConfirmDialog
        isOpen={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          resetDemoWorkspace();
          showToast('Demo workspace reset', 'All local prototype data restored to defaults.', 'info');
        }}
        title="Reset Prototype Data?"
        message="Restore all wishlists, missions, events, participants, and settings back to the initial Phase 2 demo defaults?"
        confirmLabel="Reset Demo Data"
        destructive={false}
      />
    </form>
  );
};
