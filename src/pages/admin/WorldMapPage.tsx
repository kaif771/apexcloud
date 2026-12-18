import React, { Component, Suspense, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Globe2,
  Info,
  MapPin,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type { ChristmasGlobeHandle } from '@/components/admin/ChristmasGlobe';
import { LoadingState } from '@/components/common/LoadingState';
import { useExchangeState } from '@/hooks/useExchangeState';
import { ParticipantRegistrationStatus } from '@/types';
import { buildCityClusters, buildEventArcs, CityCluster } from '@/utils/earthTexture';

const LazyChristmasGlobe = React.lazy(() =>
  import('@/components/admin/ChristmasGlobe').then((m) => ({ default: m.ChristmasGlobe })),
);

const STATUS_BADGE: Record<ParticipantRegistrationStatus, { label: string; style: string }> = {
  verified: {
    label: 'Verified',
    style: 'border-emerald-400/35 bg-emerald-400/15 text-emerald-200',
  },
  wishlist_pending: {
    label: 'Wishlist Pending',
    style: 'border-champagne-400/35 bg-champagne-400/15 text-champagne-200',
  },
  invited: {
    label: 'Invited',
    style: 'border-rose-400/35 bg-festive-red/20 text-rose-200',
  },
};

class GlobeErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export const WorldMapPage: React.FC = () => {
  const { participants, events } = useExchangeState();
  const globeRef = useRef<ChristmasGlobeHandle | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [eventFilter, setEventFilter] = useState<string>('all');
  const [countryFilter, setCountryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<ParticipantRegistrationStatus | 'all'>('all');

  const [selectedClusterKey, setSelectedClusterKey] = useState<string | null>(
    'London, United Kingdom',
  );
  const [hoveredCluster, setHoveredCluster] = useState<CityCluster | null>(null);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [showArcs, setShowArcs] = useState<boolean>(true);
  const [webglFailed, setWebglFailed] = useState<boolean>(false);

  const countries = useMemo(
    () => Array.from(new Set(participants.map((p) => p.country))).sort(),
    [participants],
  );

  const filteredParticipants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return participants.filter((p) => {
      const matchesQ =
        !q ||
        p.city.toLowerCase().includes(q) ||
        p.country.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.codename.toLowerCase().includes(q);
      const matchesEvent = eventFilter === 'all' || p.eventId === eventFilter;
      const matchesCountry = countryFilter === 'all' || p.country === countryFilter;
      const matchesStatus = statusFilter === 'all' || p.registrationStatus === statusFilter;
      return matchesQ && matchesEvent && matchesCountry && matchesStatus;
    });
  }, [participants, searchQuery, eventFilter, countryFilter, statusFilter]);

  const clusters = useMemo(
    () => buildCityClusters(filteredParticipants, events),
    [filteredParticipants, events],
  );

  const selectedCluster = useMemo(
    () => clusters.find((c) => c.key === selectedClusterKey) ?? null,
    [clusters, selectedClusterKey],
  );

  const arcs = useMemo(
    () => buildEventArcs(clusters, selectedCluster),
    [clusters, selectedCluster],
  );

  const handleSelectCluster = (cluster: CityCluster) => {
    setSelectedClusterKey(cluster.key);
    globeRef.current?.flyTo(cluster.lat, cluster.lng, 1.55);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (clusters.length > 0) {
      handleSelectCluster(clusters[0]);
    }
  };

  const fallbackView = (
    <div className="flex h-full flex-col items-center justify-center p-6 text-center">
      <Globe2 className="h-10 w-10 text-champagne-300" />
      <h3 className="mt-3 font-display text-lg font-semibold text-frost-white">
        3D Globe Fallback Directory
      </h3>
      <p className="mt-1 max-w-md text-xs text-frost-muted">
        WebGL is unavailable in this browser context. Select any mock city hub below to inspect
        participants.
      </p>
      <div className="mt-5 grid w-full max-w-2xl gap-2.5 sm:grid-cols-2 md:grid-cols-3">
        {clusters.map((cluster) => (
          <button
            key={cluster.key}
            type="button"
            onClick={() => handleSelectCluster(cluster)}
            className="rounded-xl border border-champagne-400/25 bg-midnight-900/80 p-3 text-left text-xs transition hover:border-champagne-300"
          >
            <p className="font-semibold text-frost-white">
              {cluster.city}, {cluster.country}
            </p>
            <p className="mt-1 text-champagne-300">{cluster.participants.length} participant(s)</p>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <section
      className="relative flex min-h-[620px] flex-col overflow-hidden rounded-3xl border border-champagne-400/25 bg-[#050D1C] shadow-glass lg:h-[calc(100vh-10rem)]"
      aria-label="Interactive 3D Global Command Center"
    >
      {/* Subtle Background Radial Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(28,68,125,0.22),transparent_65%)]"
      />

      {/* Top Floating Search, Filters & Live Counters */}
      <div className="relative z-20 m-3 rounded-2xl border border-champagne-400/20 bg-[#071426]/82 p-3 backdrop-blur-xl sm:m-4 sm:p-4">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-champagne-200">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-champagne-400/35 bg-champagne-400/10 px-2.5 py-0.5 font-semibold">
              <Info className="h-3 w-3" />
              Mock Locations Only
            </span>
            <span className="hidden text-frost-muted sm:inline">
              Sample city hubs for prototype visualization — no real user geolocation.
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-midnight-900/80 px-3 py-1 font-mono text-[11px] text-frost-white">
              <Users className="h-3.5 w-3.5 text-champagne-300" />
              {filteredParticipants.length} Participants
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-midnight-900/80 px-3 py-1 font-mono text-[11px] text-champagne-200">
              <MapPin className="h-3.5 w-3.5 text-rose-300" />
              {clusters.length} Cities
            </span>
          </div>
        </div>

        <form onSubmit={handleSearchSubmit} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-frost-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search city, country, or participant..."
              className="w-full rounded-xl border border-white/10 bg-midnight-950/85 py-2 pl-8 pr-3 text-xs text-frost-white outline-none focus:border-champagne-400/50"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              aria-label="Filter by event"
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-midnight-950/85 px-2.5 py-2 text-xs text-frost-white outline-none focus:border-champagne-400/50"
            >
              <option value="all">All Events</option>
              {events.map((evt) => (
                <option key={evt.id} value={evt.id}>
                  {evt.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <select
              aria-label="Filter by country"
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-midnight-950/85 px-2.5 py-2 text-xs text-frost-white outline-none focus:border-champagne-400/50"
            >
              <option value="all">All Countries</option>
              {countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label="Filter by participant status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as ParticipantRegistrationStatus | 'all')
              }
              className="w-full rounded-xl border border-white/10 bg-midnight-950/85 px-2.5 py-2 text-xs text-frost-white outline-none focus:border-champagne-400/50"
            >
              <option value="all">All Statuses</option>
              <option value="verified">Verified</option>
              <option value="wishlist_pending">Wishlist Pending</option>
              <option value="invited">Invited</option>
            </select>
          </div>
        </form>
      </div>

      {/* Main 3D Globe Canvas Area */}
      <div className="relative flex-1">
        {webglFailed ? (
          fallbackView
        ) : (
          <GlobeErrorBoundary fallback={fallbackView}>
            <Suspense
              fallback={
                <div className="flex h-full items-center justify-center p-6">
                  <LoadingState label="Initializing 3D North Pole Globe..." />
                </div>
              }
            >
              <LazyChristmasGlobe
                ref={globeRef}
                clusters={clusters}
                arcs={arcs}
                selectedCluster={selectedCluster}
                autoRotate={autoRotate}
                showArcs={showArcs}
                onSelectCluster={handleSelectCluster}
                onHoverCluster={setHoveredCluster}
                onWebGLUnavailable={() => setWebglFailed(true)}
              />
            </Suspense>
          </GlobeErrorBoundary>
        )}

        {/* Hover Status Pill */}
        <AnimatePresence>
          {hoveredCluster && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="pointer-events-none absolute left-4 top-2 z-20 hidden rounded-xl border border-champagne-400/35 bg-[#071426]/90 px-3.5 py-2 text-xs backdrop-blur-md sm:block"
            >
              <p className="font-semibold text-champagne-200">
                {hoveredCluster.city}, {hoveredCluster.country}
              </p>
              <p className="text-[11px] text-frost-muted">
                {hoveredCluster.participants.length} mock participant(s) ·{' '}
                {hoveredCluster.eventNames[0]}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom-Left Floating Globe Controls & City Jump */}
        <div className="absolute bottom-4 left-4 z-20 flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-champagne-400/25 bg-[#071426]/88 p-1.5 backdrop-blur-xl">
            <button
              type="button"
              onClick={() => setAutoRotate((r) => !r)}
              title={autoRotate ? 'Pause auto-rotation' : 'Resume auto-rotation'}
              className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-frost-white transition hover:bg-white/10"
            >
              {autoRotate ? (
                <>
                  <Pause className="h-3.5 w-3.5 text-champagne-300" />
                  <span className="hidden sm:inline">Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 text-emerald-300" />
                  <span className="hidden sm:inline">Rotate</span>
                </>
              )}
            </button>

            <button
              type="button"
              aria-label="Zoom in globe"
              onClick={() => globeRef.current?.zoomIn()}
              className="rounded-xl p-1.5 text-frost-white transition hover:bg-white/10"
            >
              <Plus className="h-4 w-4" />
            </button>

            <button
              type="button"
              aria-label="Zoom out globe"
              onClick={() => globeRef.current?.zoomOut()}
              className="rounded-xl p-1.5 text-frost-white transition hover:bg-white/10"
            >
              <Minus className="h-4 w-4" />
            </button>

            <button
              type="button"
              aria-label="Reset globe view"
              onClick={() => globeRef.current?.resetView()}
              className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-champagne-200 transition hover:bg-white/10"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>

            <button
              type="button"
              onClick={() => setShowArcs((a) => !a)}
              className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium transition ${
                showArcs
                  ? 'bg-champagne-400/15 text-champagne-200'
                  : 'text-frost-muted hover:bg-white/10'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Arcs</span>
            </button>
          </div>

          <div className="hidden max-w-md flex-wrap gap-1.5 md:flex">
            {clusters.slice(0, 5).map((cluster) => (
              <button
                key={cluster.key}
                type="button"
                onClick={() => handleSelectCluster(cluster)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium backdrop-blur-md transition ${
                  selectedCluster?.key === cluster.key
                    ? 'border-champagne-400/60 bg-champagne-400/20 text-champagne-100'
                    : 'border-white/15 bg-[#071426]/80 text-frost-muted hover:text-frost-white'
                }`}
              >
                {cluster.city} ({cluster.participants.length})
              </button>
            ))}
          </div>
        </div>

        {/* Desktop Collapsible Right-Side Panel */}
        <AnimatePresence>
          {selectedCluster && (
            <motion.aside
              initial={{ opacity: 0, x: 28 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 28 }}
              transition={{ duration: 0.22 }}
              className="absolute bottom-4 right-4 top-2 z-20 hidden w-80 flex-col justify-between overflow-hidden rounded-2xl border border-champagne-400/30 bg-[#071426]/90 p-4 shadow-gold backdrop-blur-xl md:flex"
            >
              <CityPanelBody
                cluster={selectedCluster}
                onClose={() => setSelectedClusterKey(null)}
              />
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Mobile Bottom Sheet */}
        <AnimatePresence>
          {selectedCluster && (
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="fixed bottom-14 left-0 right-0 z-40 max-h-[62vh] overflow-y-auto rounded-t-3xl border-t border-champagne-400/35 bg-[#071426]/96 p-5 shadow-gold backdrop-blur-xl md:hidden"
            >
              <CityPanelBody
                cluster={selectedCluster}
                onClose={() => setSelectedClusterKey(null)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
};

interface CityPanelBodyProps {
  cluster: CityCluster;
  onClose: () => void;
}

const CityPanelBody: React.FC<CityPanelBodyProps> = ({ cluster, onClose }) => {
  return (
    <div className="flex h-full flex-col justify-between gap-4 overflow-y-auto">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-3">
          <div>
            <span className="rounded-full border border-champagne-400/30 bg-champagne-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-champagne-200">
              Mock Hub · {cluster.participants.length} Participant(s)
            </span>
            <h3 className="mt-1.5 font-display text-lg font-semibold text-frost-white">
              {cluster.city}, {cluster.country}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close city panel"
            onClick={onClose}
            className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-frost-muted hover:text-frost-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-champagne-300">
            Associated Events
          </p>
          <div className="flex flex-wrap gap-1.5">
            {cluster.eventNames.map((name) => (
              <span
                key={name}
                className="rounded-lg border border-white/10 bg-midnight-900/75 px-2.5 py-1 text-[11px] text-frost-white"
              >
                {name}
              </span>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-champagne-300">
            Mock Participants
          </p>
          {cluster.participants.map((p) => {
            const badge = STATUS_BADGE[p.registrationStatus];
            return (
              <div
                key={p.id}
                className="rounded-xl border border-white/10 bg-midnight-950/70 p-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-frost-white">{p.name}</p>
                    <p className="text-[11px] text-frost-muted">Codename: {p.codename}</p>
                  </div>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${badge.style}`}
                  >
                    {badge.label}
                  </span>
                </div>

                <div className="mt-2.5 space-y-1.5 text-[11px]">
                  <div className="flex justify-between text-frost-muted">
                    <span>Wishlist Status</span>
                    <span className="font-mono text-champagne-200">{p.wishlistCompletion}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-midnight-900">
                    <div
                      className="h-full rounded-full bg-champagne-400"
                      style={{ width: `${p.wishlistCompletion}%` }}
                    />
                  </div>
                  <div className="flex justify-between pt-0.5 text-frost-muted">
                    <span>Mission Progress</span>
                    <span className="font-mono text-emerald-300">{p.missionProgress}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-midnight-900">
                    <div
                      className="h-full rounded-full bg-emerald-400"
                      style={{ width: `${p.missionProgress}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-white/10 pt-3 text-[11px] text-frost-muted">
        <span className="inline-flex items-center gap-1">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
          Avg Wishlist {cluster.avgWishlist}%
        </span>
        <span className="font-mono text-champagne-200">Missions {cluster.avgMission}%</span>
      </div>
    </div>
  );
};
