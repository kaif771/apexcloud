import React, { useMemo, useState } from 'react';
import { Check, MapPin, Palette, Plus, Save, Sparkles, UserCheck, X } from 'lucide-react';
import { useExchangeState } from '@/hooks/useExchangeState';
import { useToast } from '@/hooks/useToast';
import { WishlistCategory } from '@/types';
import { getInitials } from '@/utils/formatters';

const ALL_CATEGORIES: WishlistCategory[] = [
  'Cozy & Warm',
  'Books & Culture',
  'Tech & Desk',
  'Artisan Food',
  'Wellness',
  'Experiences',
];

const AVATAR_PRESETS = ['Starlight Crest', 'Winter Pine', 'Crimson Wax', 'Midnight Gold'];
const COLOR_OPTIONS = [
  'Midnight Navy',
  'Champagne Gold',
  'Forest Pine',
  'Cranberry Red',
  'Warm Cream',
  'Charcoal Slate',
];

export const ProfilePage: React.FC = () => {
  const { profile, updateProfile } = useExchangeState();
  const { showToast } = useToast();
  const [newInterest, setNewInterest] = useState('');

  const completionPercent = useMemo(() => {
    const checks = [
      Boolean(profile.name.trim()),
      Boolean(profile.email.trim()),
      Boolean(profile.city.trim()) && Boolean(profile.country.trim()),
      profile.interests.length >= 3,
      profile.favoriteColors.length >= 2,
      Boolean(profile.giftStyle.trim()),
      profile.preferredCategories.length >= 2,
      Boolean(profile.quizAnswers.winterDrink),
    ];
    const done = checks.filter(Boolean).length;
    return Math.round((done / checks.length) * 100);
  }, [profile]);

  const handleAddInterest = () => {
    const trimmed = newInterest.trim();
    if (!trimmed || profile.interests.includes(trimmed)) return;
    updateProfile({ interests: [...profile.interests, trimmed] });
    setNewInterest('');
  };

  const handleRemoveInterest = (interest: string) => {
    updateProfile({ interests: profile.interests.filter((i) => i !== interest) });
  };

  const toggleColor = (color: string) => {
    const exists = profile.favoriteColors.includes(color);
    const next = exists
      ? profile.favoriteColors.filter((c) => c !== color)
      : [...profile.favoriteColors, color];
    updateProfile({ favoriteColors: next });
  };

  const toggleCategory = (cat: WishlistCategory) => {
    const exists = profile.preferredCategories.includes(cat);
    const next = exists
      ? profile.preferredCategories.filter((c) => c !== cat)
      : [...profile.preferredCategories, cat];
    updateProfile({ preferredCategories: next });
  };

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({ ...profile });
    showToast('Profile saved', 'Your winter profile & quiz preferences are saved locally.');
  };

  return (
    <div className="space-y-6">
      <section className="glass-panel-elevated rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-champagne-400/40 bg-gradient-to-br from-[#1A355D] to-[#0B1930] font-display text-xl font-semibold text-champagne-200 shadow-gold-sm">
              {getInitials(profile.name)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-semibold text-frost-white">
                  {profile.name}
                </h2>
                <span className="rounded-full border border-champagne-400/35 bg-champagne-400/10 px-2.5 py-0.5 text-[11px] font-medium text-champagne-200">
                  {profile.avatarPreset} · Codename: {profile.codename}
                </span>
              </div>
              <p className="mt-1 text-xs text-frost-muted">{profile.email}</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-frost-muted">
                <MapPin className="h-3.5 w-3.5 text-champagne-300" />
                {profile.city}, {profile.country}
              </p>
            </div>
          </div>

          <div className="w-full max-w-xs">
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1 text-frost-muted">
                <UserCheck className="h-3.5 w-3.5 text-emerald-300" />
                Profile Completion
              </span>
              <span className="font-mono font-semibold text-champagne-200">
                {completionPercent}%
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-midnight-900">
              <div
                className="h-full rounded-full bg-gradient-to-r from-champagne-500 to-emerald-400 transition-all duration-300"
                style={{ width: `${completionPercent}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      <form onSubmit={handleSaveSubmit} className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Identity, Location, Interests */}
          <section className="glass-panel space-y-4 rounded-3xl p-6 lg:col-span-6">
            <h3 className="font-display text-lg font-semibold text-frost-white">
              Identity & Location
            </h3>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-frost-muted">
                Avatar Style
              </label>
              <div className="flex flex-wrap gap-2">
                {AVATAR_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => updateProfile({ avatarPreset: preset })}
                    className={`rounded-lg border px-3 py-1.5 text-xs transition ${
                      profile.avatarPreset === preset
                        ? 'border-champagne-400/55 bg-champagne-400/15 text-champagne-100'
                        : 'border-white/10 bg-midnight-900/60 text-frost-muted hover:text-frost-white'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="prof-name" className="mb-1 block text-xs font-medium text-frost-muted">
                  Full Name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  value={profile.name}
                  onChange={(e) => updateProfile({ name: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3.5 py-2.5 text-sm text-frost-white outline-none focus:border-champagne-400/50"
                />
              </div>

              <div>
                <label htmlFor="prof-email" className="mb-1 block text-xs font-medium text-frost-muted">
                  Email Address
                </label>
                <input
                  id="prof-email"
                  type="email"
                  required
                  value={profile.email}
                  onChange={(e) => updateProfile({ email: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3.5 py-2.5 text-sm text-frost-white outline-none focus:border-champagne-400/50"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="prof-city" className="mb-1 block text-xs font-medium text-frost-muted">
                  City
                </label>
                <input
                  id="prof-city"
                  type="text"
                  value={profile.city}
                  onChange={(e) => updateProfile({ city: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3.5 py-2.5 text-sm text-frost-white outline-none focus:border-champagne-400/50"
                />
              </div>
              <div>
                <label
                  htmlFor="prof-country"
                  className="mb-1 block text-xs font-medium text-frost-muted"
                >
                  Country
                </label>
                <input
                  id="prof-country"
                  type="text"
                  value={profile.country}
                  onChange={(e) => updateProfile({ country: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3.5 py-2.5 text-sm text-frost-white outline-none focus:border-champagne-400/50"
                />
              </div>
            </div>

            <div>
              <label htmlFor="prof-bio" className="mb-1 block text-xs font-medium text-frost-muted">
                Winter Bio
              </label>
              <textarea
                id="prof-bio"
                rows={2}
                value={profile.bio}
                onChange={(e) => updateProfile({ bio: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3.5 py-2 text-sm text-frost-white outline-none focus:border-champagne-400/50"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-frost-muted">
                Interests & Hobbies
              </label>
              <div className="mb-2.5 flex flex-wrap gap-2">
                {profile.interests.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1.5 rounded-full border border-champagne-400/30 bg-champagne-400/10 px-3 py-1 text-xs text-champagne-100"
                  >
                    {item}
                    <button
                      type="button"
                      aria-label={`Remove ${item}`}
                      onClick={() => handleRemoveInterest(item)}
                      className="text-champagne-300 hover:text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newInterest}
                  onChange={(e) => setNewInterest(e.target.value)}
                  placeholder="Add an interest (e.g. Vinyl Jazz)"
                  className="flex-1 rounded-xl border border-white/10 bg-midnight-900/80 px-3 py-2 text-xs text-frost-white outline-none focus:border-champagne-400/50"
                />
                <button
                  type="button"
                  onClick={handleAddInterest}
                  className="inline-flex items-center gap-1 rounded-xl border border-champagne-400/30 bg-champagne-400/15 px-3 py-2 text-xs font-semibold text-champagne-100 hover:bg-champagne-400/25"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
            </div>
          </section>

          {/* Colors, Gift Preferences, Personality Quiz */}
          <section className="glass-panel space-y-5 rounded-3xl p-6 lg:col-span-6">
            <div>
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-champagne-300" />
                <h3 className="font-display text-lg font-semibold text-frost-white">
                  Colors & Gift Preferences
                </h3>
              </div>

              <div className="mt-3">
                <label className="mb-2 block text-xs font-medium text-frost-muted">
                  Favorite Colors
                </label>
                <div className="flex flex-wrap gap-2">
                  {COLOR_OPTIONS.map((color) => {
                    const selected = profile.favoriteColors.includes(color);
                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => toggleColor(color)}
                        className={`rounded-full border px-3 py-1 text-xs transition ${
                          selected
                            ? 'border-champagne-400/55 bg-champagne-400/15 text-champagne-100'
                            : 'border-white/10 bg-midnight-900/60 text-frost-muted hover:text-frost-white'
                        }`}
                      >
                        {color}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="prof-style"
                  className="mb-1 block text-xs font-medium text-frost-muted"
                >
                  Gifting Vibe
                </label>
                <select
                  id="prof-style"
                  value={profile.giftStyle}
                  onChange={(e) => updateProfile({ giftStyle: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3 py-2 text-xs text-frost-white outline-none focus:border-champagne-400/50"
                >
                  <option value="Thoughtful, tactile & understated">
                    Thoughtful, tactile & understated
                  </option>
                  <option value="Playful, festive & surprising">
                    Playful, festive & surprising
                  </option>
                  <option value="Artisanal food & cozy comfort">
                    Artisanal food & cozy comfort
                  </option>
                  <option value="Creative tools & books">Creative tools & books</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="prof-avoid"
                  className="mb-1 block text-xs font-medium text-frost-muted"
                >
                  Allergies / Avoid
                </label>
                <input
                  id="prof-avoid"
                  type="text"
                  value={profile.avoidList}
                  onChange={(e) => updateProfile({ avoidList: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3 py-2 text-xs text-frost-white outline-none focus:border-champagne-400/50"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-frost-muted">
                Preferred Categories
              </label>
              <div className="grid grid-cols-2 gap-2">
                {ALL_CATEGORIES.map((cat) => {
                  const selected = profile.preferredCategories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium transition ${
                        selected
                          ? 'border-champagne-400/45 bg-champagne-400/15 text-champagne-100'
                          : 'border-white/10 bg-midnight-900/50 text-frost-muted hover:text-frost-white'
                      }`}
                    >
                      <span>{cat}</span>
                      {selected && <Check className="h-3.5 w-3.5 text-champagne-300" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Personality Quiz */}
            <div className="space-y-3 border-t border-white/10 pt-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-champagne-300" />
                <h4 className="font-display text-base font-semibold text-frost-white">
                  Winter Personality Quiz
                </h4>
              </div>

              <div>
                <label
                  htmlFor="quiz-drink"
                  className="mb-1 block text-xs font-medium text-frost-muted"
                >
                  1. Go-to winter warm drink?
                </label>
                <input
                  id="quiz-drink"
                  type="text"
                  value={profile.quizAnswers.winterDrink}
                  onChange={(e) =>
                    updateProfile({
                      quizAnswers: { ...profile.quizAnswers, winterDrink: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3 py-2 text-xs text-frost-white outline-none focus:border-champagne-400/50"
                />
              </div>

              <div>
                <label
                  htmlFor="quiz-vibe"
                  className="mb-1 block text-xs font-medium text-frost-muted"
                >
                  2. Ideal snowy evening?
                </label>
                <input
                  id="quiz-vibe"
                  type="text"
                  value={profile.quizAnswers.eveningVibe}
                  onChange={(e) =>
                    updateProfile({
                      quizAnswers: { ...profile.quizAnswers, eveningVibe: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3 py-2 text-xs text-frost-white outline-none focus:border-champagne-400/50"
                />
              </div>

              <div>
                <label
                  htmlFor="quiz-surprise"
                  className="mb-1 block text-xs font-medium text-frost-muted"
                >
                  3. Favorite kind of Christmas surprise?
                </label>
                <input
                  id="quiz-surprise"
                  type="text"
                  value={profile.quizAnswers.surprisePreference}
                  onChange={(e) =>
                    updateProfile({
                      quizAnswers: {
                        ...profile.quizAnswers,
                        surprisePreference: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded-xl border border-white/10 bg-midnight-900/80 px-3 py-2 text-xs text-frost-white outline-none focus:border-champagne-400/50"
                />
              </div>
            </div>
          </section>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-champagne-400 to-champagne-500 px-6 py-3 text-xs font-semibold text-midnight-950 shadow-gold-sm transition hover:brightness-110"
          >
            <Save className="h-4 w-4" />
            Save Profile Preferences
          </button>
        </div>
      </form>
    </div>
  );
};
