import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Globe2,
  Info,
  MapPin,
  Maximize2,
  Minimize2,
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
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { useExchangeState } from '@/hooks/useExchangeState';
import { buildGlobeNetworkDataset } from '@/services/globeDataAdapter';
import { ParticipantRegistrationStatus } from '@/types';
import { buildCityClusters, buildEventArcs, CityCluster } from '@/utils/earthTexture';

const LazyChristmasGlobe = React.lazy(() =>
  import('@/components/admin/ChristmasGlobe').then((m) => ({ default: m.ChristmasGlobe })),
);

const STATUS_BADGE: Record<ParticipantRegistrationStatus, { label: string; style: string }> = {
  verified: {
    label: 'Verified',
    style: 'border-[#2E7261]/50 bg-[#21453B]/60 text-[#7AD0B8]',
  },
  wishlist_pending: {
    label: 'Wishlist Pending',
    style: 'border-[#D9B66E]/40 bg-[#D9B66E]/15 text-[#F4E9D7]',
  },
  invited: {
    label: 'Invited',
    style: 'border-[#BD454B]/45 bg-[#BD454B]/20 text-[#F1A3A7]',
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
  const { participants: rawParticipants, events: rawEvents } = useExchangeState();
  const globeRef = useRef<ChristmasGlobeHandle | null>(null);
  const globeStageRef = useRef<HTMLElement | null>(null);

  const dataset = useMemo(
    () => buildGlobeNetworkDataset(rawEvents, rawParticipants),
    [rawEvents, rawParticipants],
  );
  const { events, participants } = dataset;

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
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [webglFailed, setWebglFailed] = useState<boolean>(false);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === globeStageRef.current);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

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

  const filteredCountriesCount = useMemo(
    () => new Set(clusters.map((c) => c.country)).size,
    [clusters],
  );

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    eventFilter !== 'all' ||
    countryFilter !== 'all' ||
    statusFilter !== 'all';

  const handleResetFilters = () => {
    setSearchQuery('');
    setEventFilter('all');
    setCountryFilter('all');
    setStatusFilter('all');
  };

  const handleSelectCluster = (cluster: CityCluster) => {
    setSelectedClusterKey(cluster.key);
    globeRef.current?.flyTo(cluster.lat, cluster.lng, 1.55);
  };

  const handleToggleFullscreen = async () => {
    const el = globeStageRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement === el) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      }
    } catch {
      // Ignore fullscreen denial in restricted environments
    }
  };

  const fallbackView = (
    <div className="flex h-full min-h-[440px] flex-col items-center justify-center p-6 text-center">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D9B66E]/35 bg-[#D9B66E]/10 text-[#D9B66E]">
        <Globe2 className="h-7 w-7" />
      </div>
      <h3 className="font-display text-lg font-semibold text-[#F4E9D7]">
        3D Globe Fallback Directory
      </h3>
      <p className="mt-1 max-w-md text-xs text-[#AAB5C3]">
        WebGL is unavailable in this browser context. Select any sample hub below to inspect its
        mock participant cluster.
      </p>
      <div className="mt-5 grid w-full max-w-2xl gap-2 sm:grid-cols-2">
        {clusters.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => handleSelectCluster(c)}
            className="flex items-center justify-between rounded-xl border border-[#A9C9DB]/20 bg-[#111B2A] px-3.5 py-2.5 text-left text-xs transition hover:border-[#D9B66E]/45"
          >
            <div>
              <p className="font-semibold text-[#F4E9D7]">
                {c.city}, {c.country}
              </p>
              <p className="text-[11px] text-[#AAB5C3]">{c.eventNames[0]}</p>
            </div>
            <span className="rounded-full border border-[#D9B66E]/35 bg-[#D9B66E]/15 px-2.5 py-0.5 font-mono text-[11px] text-[#F4E9D7]">
              {c.participants.length}
            </span>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        badge="North Pole Command"
        title="Santa's Global Network"
        subtitle="Explore participating cities, gift-exchange connections, and city-level wishlist readiness across your winter network."
        icon={Globe2}
        decoration="ornament"
        actions={
          <span
            title={dataset.disclaimer}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D9B66E]/35 bg-[#111B2A]/90 px-3 py-1.5 text-[11px] font-medium text-[#F4E9D7]"
          >
            <Info className="h-3.5 w-3.5 text-[#D9B66E]" />
            {dataset.dataSourceLabel}
          </span>
        }
      />

      {/* Compact Network Summary Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          title="Participating Cities"
          value={clusters.length}
          subtitle="Grouped city hubs"
          icon={MapPin}
          accent="gold"
        />
        <StatCard
          title="Participants Shown"
          value={filteredParticipants.length}
          subtitle={hasActiveFilters ? 'Filtered view' : 'Consented city-level sample'}
          icon={Users}
          accent="crimson"
        />
        <StatCard
          title="Countries Reached"
          value={filteredCountriesCount}
          subtitle={`${arcs.length} active holiday arc(s)`}
          icon={Globe2}
          accent="ice"
        />
      </div>

      {/* Main 3D Globe Stage */}
      <section
        ref={globeStageRef}
        className={`relative flex flex-col overflow-hidden rounded-3xl border border-[#A9C9DB]/25 bg-[#080F1C] shadow-winter ${
          isFullscreen
            ? 'h-screen w-screen rounded-none border-0'
            : 'min-h-[600px] lg:h-[calc(100vh-290px)] lg:min-h-[580px]'
        }`}
      >
        {/* Top Floating Search & Filter Controls */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-2.5 border-b border-[#A9C9DB]/15 bg-[#101D30]/90 px-4 py-3 backdrop-blur-xl">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#AAB5C3]" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search city, country, or member..."
                aria-label="Search city or country"
                className="w-full rounded-xl border border-[#A9C9DB]/20 bg-[#111B2A] py-2 pl-9 pr-3 text-xs text-[#F3F5F7] placeholder:text-[#AAB5C3]/70 focus:border-[#D9B66E]/55 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by event"
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value)}
              className="rounded-xl border border-[#A9C9DB]/20 bg-[#111B2A] px-3 py-2 text-xs text-[#F3F5F7] focus:border-[#D9B66E]/55 focus:outline-none"
            >
              <option value="all">All Events</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by country"
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="rounded-xl border border-[#A9C9DB]/20 bg-[#111B2A] px-3 py-2 text-xs text-[#F3F5F7] focus:border-[#D9B66E]/55 focus:outline-none"
            >
              <option value="all">All Countries</option>
              {countries.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as ParticipantRegistrationStatus | 'all')
              }
              className="rounded-xl border border-[#A9C9DB]/20 bg-[#111B2A] px-3 py-2 text-xs text-[#F3F5F7] focus:border-[#D9B66E]/55 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="verified">Verified</option>
              <option value="wishlist_pending">Wishlist Pending</option>
              <option value="invited">Invited</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 rounded-xl border border-[#BD454B]/40 bg-[#BD454B]/15 px-3 py-2 text-xs font-medium text-[#F4E9D7] transition hover:bg-[#BD454B]/25"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset filters
              </button>
            )}
          </div>

          <div className="hidden items-center gap-2 text-[11px] text-[#AAB5C3] xl:flex">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D9B66E]/30 bg-[#111B2A] px-2.5 py-1 text-[#F4E9D7]">
              <span className="h-2 w-2 rounded-full bg-[#D9B66E]" /> Verified
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A9C9DB]/30 bg-[#111B2A] px-2.5 py-1 text-[#F4E9D7]">
              <span className="h-2 w-2 rounded-full bg-[#A9C9DB]" /> Pending
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BD454B]/35 bg-[#111B2A] px-2.5 py-1 text-[#F4E9D7]">
              <span className="h-2 w-2 rounded-full bg-[#BD454B]" /> Invited
            </span>
          </div>
        </div>

        {/* 3D Interactive Earth Canvas */}
        <div className="relative flex-1 bg-[radial-gradient(circle_at_center,rgba(169,201,219,0.08),rgba(8,15,28,0.98)_72%)]">
          {webglFailed ? (
            fallbackView
          ) : (
            <GlobeErrorBoundary fallback={fallbackView}>
              <Suspense
                fallback={
                  <div className="flex h-full min-h-[440px] items-center justify-center p-6">
                    <LoadingState label="Initializing 3D Christmas World Globe..." />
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
                className="pointer-events-none absolute left-4 top-3 z-20 hidden rounded-xl border border-[#D9B66E]/40 bg-[#101D30]/95 px-3.5 py-2 text-xs shadow-winter backdrop-blur-md sm:block"
              >
                <p className="font-semibold text-[#F4E9D7]">
                  {hoveredCluster.city}, {hoveredCluster.country}
                </p>
                <p className="text-[11px] text-[#AAB5C3]">
                  {hoveredCluster.participants.length} participant(s) ·{' '}
                  {hoveredCluster.eventNames[0]}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom-Left Floating Globe Controls & Quick City Jump */}
          <div className="absolute bottom-4 left-4 z-20 flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-[#A9C9DB]/25 bg-[#101D30]/90 p-1.5 shadow-winter backdrop-blur-xl">
              <button
                type="button"
                onClick={() => setAutoRotate((r) => !r)}
                title={autoRotate ? 'Pause auto-rotation' : 'Resume auto-rotation'}
                className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[#F3F5F7] transition hover:bg-[#172638]"
              >
                {autoRotate ? (
                  <>
                    <Pause className="h-3.5 w-3.5 text-[#D9B66E]" />
                    <span className="hidden sm:inline">Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 text-[#7AD0B8]" />
                    <span className="hidden sm:inline">Rotate</span>
                  </>
                )}
              </button>

              <button
                type="button"
                aria-label="Zoom in globe"
                title="Zoom in"
                onClick={() => globeRef.current?.zoomIn()}
                className="rounded-xl p-1.5 text-[#F3F5F7] transition hover:bg-[#172638]"
              >
                <Plus className="h-4 w-4" />
              </button>

              <button
                type="button"
                aria-label="Zoom out globe"
                title="Zoom out"
                onClick={() => globeRef.current?.zoomOut()}
                className="rounded-xl p-1.5 text-[#F3F5F7] transition hover:bg-[#172638]"
              >
                <Minus className="h-4 w-4" />
              </button>

              <button
                type="button"
                aria-label="Reset globe camera"
                title="Reset camera"
                onClick={() => globeRef.current?.resetView()}
                className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[#F4E9D7] transition hover:bg-[#172638]"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#D9B66E]" />
                <span className="hidden sm:inline">Reset</span>
              </button>

              <button
                type="button"
                onClick={() => setShowArcs((a) => !a)}
                title="Toggle connection arcs"
                className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium transition ${
                  showArcs
                    ? 'bg-[#D9B66E]/20 text-[#F4E9D7]'
                    : 'text-[#AAB5C3] hover:bg-[#172638]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 text-[#D9B66E]" />
                <span className="hidden sm:inline">Arcs</span>
              </button>

              <button
                type="button"
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen globe'}
                onClick={handleToggleFullscreen}
                className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[#A9C9DB] transition hover:bg-[#172638]"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline">
                  {isFullscreen ? 'Exit' : 'Fullscreen'}
                </span>
              </button>
            </div>

            {clusters.length > 0 && (
              <div className="hidden max-w-md flex-wrap gap-1.5 md:flex">
                {clusters.slice(0, 6).map((cluster) => (
                  <button
                    key={cluster.key}
                    type="button"
                    onClick={() => handleSelectCluster(cluster)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium backdrop-blur-md transition ${
                      selectedCluster?.key === cluster.key
                        ? 'border-[#D9B66E]/60 bg-[#D9B66E]/20 text-[#F4E9D7]'
                        : 'border-[#A9C9DB]/20 bg-[#101D30]/85 text-[#AAB5C3] hover:text-[#F3F5F7]'
                    }`}
                  >
                    {cluster.city} ({cluster.participants.length})
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Empty Filter State Overlay */}
          {clusters.length === 0 && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-4">
              <div className="pointer-events-auto rounded-2xl border border-[#A9C9DB]/25 bg-[#101D30]/95 p-5 text-center shadow-winter backdrop-blur-xl">
                <p className="font-display text-base font-semibold text-[#F4E9D7]">
                  No cities match your filters
                </p>
                <p className="mt-1 text-xs text-[#AAB5C3]">
                  Try clearing your search or selecting another event or country.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#BD454B] px-3.5 py-2 text-xs font-semibold text-[#F3F5F7] transition hover:bg-[#A5383E]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Filters
                </button>
              </div>
            </div>
          )}

          {/* Desktop Collapsible Right-Side City Information Panel */}
          <AnimatePresence>
            {selectedCluster && (
              <motion.aside
                initial={{ opacity: 0, x: 28 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 28 }}
                transition={{ duration: 0.22 }}
                className="absolute bottom-4 right-4 top-4 z-20 hidden w-80 flex-col overflow-hidden rounded-2xl border border-[#A9C9DB]/25 bg-[#172638]/95 p-4 shadow-winter backdrop-blur-xl lg:flex"
              >
                <CityPanelBody
                  cluster={selectedCluster}
                  onClose={() => setSelectedClusterKey(null)}
                />
              </motion.aside>
            )}
          </AnimatePresence>

          {/* Mobile Bottom Sheet for Selected City */}
          <AnimatePresence>
            {selectedCluster && (
              <motion.div
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 40 }}
                transition={{ duration: 0.22 }}
                className="fixed inset-x-3 bottom-16 z-30 max-h-[58vh] overflow-y-auto rounded-2xl border border-[#A9C9DB]/25 bg-[#172638]/95 p-4 shadow-winter backdrop-blur-xl lg:hidden"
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
    </div>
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
        <div className="flex items-start justify-between gap-2 border-b border-[#A9C9DB]/15 pb-3">
          <div>
            <span className="rounded-full border border-[#D9B66E]/35 bg-[#D9B66E]/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#F4E9D7]">
              Demo Hub · {cluster.participants.length} Participant(s)
            </span>
            <h3 className="mt-1.5 font-display text-lg font-semibold text-[#F4E9D7]">
              {cluster.city}, {cluster.country}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close city panel"
            onClick={onClose}
            className="rounded-lg border border-[#A9C9DB]/20 bg-[#111B2A] p-1.5 text-[#AAB5C3] transition hover:text-[#F3F5F7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#D9B66E]">
            Associated Events
          </p>
          <div className="flex flex-wrap gap-1.5">
            {cluster.eventNames.map((name) => (
              <span
                key={name}
                className="rounded-lg border border-[#A9C9DB]/15 bg-[#111B2A] px-2.5 py-1 text-[11px] text-[#F3F5F7]"
              >
                {name}
              </span>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D9B66E]">
            City Participants (Sample)
          </p>
          {cluster.participants.map((p) => {
            const badge = STATUS_BADGE[p.registrationStatus];
            return (
              <div
                key={p.id}
                className="rounded-xl border border-[#A9C9DB]/15 bg-[#111B2A] p-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#F3F5F7]">{p.name}</p>
                    <p className="text-[11px] text-[#AAB5C3]">Codename: {p.codename}</p>
                  </div>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${badge.style}`}
                  >
                    {badge.label}
                  </span>
                </div>

                <div className="mt-2.5 space-y-1.5 text-[11px]">
                  <div className="flex justify-between text-[#AAB5C3]">
                    <span>Wishlist Completion</span>
                    <span className="font-mono text-[#F4E9D7]">{p.wishlistCompletion}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[#080F1C]">
                    <div
                      className="h-full rounded-full bg-[#D9B66E]"
                      style={{ width: `${p.wishlistCompletion}%` }}
                    />
                  </div>
                  <div className="flex justify-between pt-0.5 text-[#AAB5C3]">
                    <span>Mission Progress</span>
                    <span className="font-mono text-[#7AD0B8]">{p.missionProgress}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[#080F1C]">
                    <div
                      className="h-full rounded-full bg-[#2E7261]"
                      style={{ width: `${p.missionProgress}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[#A9C9DB]/15 pt-3 text-[11px] text-[#AAB5C3]">
        <span className="inline-flex items-center gap-1">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#7AD0B8]" />
          Avg Wishlist {cluster.avgWishlist}%
        </span>
        <span className="font-mono text-[#F4E9D7]">Missions {cluster.avgMission}%</span>
      </div>
    </div>
  );
};
