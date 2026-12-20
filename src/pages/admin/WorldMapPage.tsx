import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  CheckCircle2,
  Database,
  Globe2,
  Info,
  MapPin,
  Minus,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type { IndiaNetwork3DHandle } from '@/components/admin/IndiaChristmasNetwork3D';
import { LoadingState } from '@/components/common/LoadingState';
import { PageHeader } from '@/components/common/PageHeader';
import { INDIA_GEO_ATTRIBUTION } from '@/data/indiaCities';
import {
  fetchIndiaNetworkSnapshot,
  IndiaNetworkCityNode,
  IndiaNetworkSnapshot,
} from '@/services/indiaNetworkService';

const LazyIndiaNetwork3D = React.lazy(() =>
  import('@/components/admin/IndiaChristmasNetwork3D').then((m) => ({
    default: m.IndiaChristmasNetwork3D,
  })),
);

class IndiaMapErrorBoundary extends Component<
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
  const mapRef = useRef<IndiaNetwork3DHandle | null>(null);

  const [snapshot, setSnapshot] = useState<IndiaNetworkSnapshot | null>(null);
  const [loadingData, setLoadingData] = useState<boolean>(true);
  const [dataError, setDataError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCityName, setSelectedCityName] = useState<string | null>(null);
  const [animateScene, setAnimateScene] = useState<boolean>(true);
  const [webglFailed, setWebglFailed] = useState<boolean>(false);

  const loadSnapshot = async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const next = await fetchIndiaNetworkSnapshot();
      setSnapshot(next);

      // Highlight Mumbai or Pune first if they have actual registered participants
      const mumbai = next.cities.find((c) => c.city === 'Mumbai' && c.hasActivity);
      const pune = next.cities.find((c) => c.city === 'Pune' && c.hasActivity);
      const firstActive = next.cities.find((c) => c.hasActivity);
      const defaultSelected = mumbai?.city ?? pune?.city ?? firstActive?.city ?? null;
      if (defaultSelected) {
        setSelectedCityName((prev) => prev ?? defaultSelected);
      }
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to load city analytics.');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    void loadSnapshot();
  }, []);

  const allCities = snapshot?.cities ?? [];

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return allCities
      .filter(
        (c) =>
          c.city.toLowerCase().includes(q) ||
          c.state.toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [allCities, searchQuery]);

  const selectedCity: IndiaNetworkCityNode | null = useMemo(
    () =>
      allCities.find(
        (c) => c.city.toLowerCase() === (selectedCityName || '').toLowerCase(),
      ) ?? null,
    [allCities, selectedCityName],
  );

  const activeCities = useMemo(() => allCities.filter((c) => c.hasActivity), [allCities]);

  const handleSelectCity = (cityName: string) => {
    setSelectedCityName(cityName);
    setSearchQuery('');
    mapRef.current?.focusCity(cityName);
  };

  const fallbackView = (
    <div className="flex h-full min-h-[480px] flex-col items-center justify-center p-6 text-center">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D9B66E]/35 bg-[#D9B66E]/10 text-[#D9B66E]">
        <Globe2 className="h-7 w-7" />
      </div>
      <h3 className="font-display text-lg font-semibold text-[#F4E9D7]">
        India City Directory (WebGL Fallback)
      </h3>
      <p className="mt-1 max-w-md text-xs text-[#AAB5C3]">
        WebGL is unavailable in this browser context. Select any Indian city below to inspect
        aggregated exchange data.
      </p>
      <div className="mt-5 grid w-full max-w-2xl gap-2 sm:grid-cols-3">
        {allCities.slice(0, 9).map((c) => (
          <button
            key={c.city}
            type="button"
            onClick={() => handleSelectCity(c.city)}
            className="flex items-center justify-between rounded-xl border border-[#A9C9DB]/20 bg-[#111B2A] px-3 py-2 text-left text-xs transition hover:border-[#D9B66E]/50"
          >
            <div>
              <p className="font-semibold text-[#F4E9D7]">{c.city}</p>
              <p className="text-[10px] text-[#AAB5C3]">{c.state}</p>
            </div>
            <span className="rounded-full border border-[#A9C9DB]/25 bg-[#172638] px-2 py-0.5 font-mono text-[11px] text-[#D9B66E]">
              {c.participantCount}
            </span>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <PageHeader
        badge="Geographical India Visualization"
        title="3D India Christmas Network"
        subtitle="Real-time server-aggregated exchange activity across verified Indian cities and state boundaries."
        icon={MapPin}
        decoration="ornament"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <span
              title={INDIA_GEO_ATTRIBUTION}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#A9C9DB]/30 bg-[#111B2A]/90 px-3 py-1.5 text-[11px] font-medium text-[#F4E9D7]"
            >
              <Database className="h-3.5 w-3.5 text-[#D9B66E]" />
              {snapshot?.source === 'aws-dynamodb-aggregated'
                ? 'AWS DynamoDB Aggregated'
                : 'Local Exchange Store'}
            </span>
            <button
              type="button"
              onClick={() => void loadSnapshot()}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D9B66E]/35 bg-[#101D30] px-3 py-1.5 text-[11px] font-medium text-[#F4E9D7] transition hover:border-[#D9B66E]/60"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-[#D9B66E] ${loadingData ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        }
      />

      {/* Main 3D India Map Stage */}
      <section className="relative flex min-h-[600px] flex-col overflow-hidden rounded-3xl border border-[#A9C9DB]/25 bg-[#080F1C] shadow-winter lg:h-[calc(100vh-225px)] lg:min-h-[580px]">
        {/* Top Floating Search & Status Bar */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[#A9C9DB]/15 bg-[#101D30]/90 px-4 py-3 backdrop-blur-xl">
          <div className="relative min-w-[230px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#AAB5C3]" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Indian city or state..."
              aria-label="Search Indian cities"
              className="w-full rounded-xl border border-[#A9C9DB]/20 bg-[#111B2A] py-2 pl-9 pr-3 text-xs text-[#F3F5F7] placeholder:text-[#AAB5C3]/70 focus:border-[#D9B66E]/55 focus:outline-none"
            />
            {searchMatches.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border border-[#A9C9DB]/25 bg-[#101D30] shadow-winter">
                {searchMatches.map((city) => (
                  <button
                    key={city.city}
                    type="button"
                    onClick={() => handleSelectCity(city.city)}
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-xs text-[#F3F5F7] transition hover:bg-[#172638]"
                  >
                    <span>
                      <strong className="text-[#F4E9D7]">{city.city}</strong>{' '}
                      <span className="text-[#AAB5C3]">· {city.state}</span>
                    </span>
                    <span className="font-mono text-[11px] text-[#D9B66E]">
                      {city.participantCount}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Active City Quick-Select (Mumbai & Pune prioritized when active) */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            {activeCities.length > 0 ? (
              activeCities.slice(0, 5).map((city) => (
                <button
                  key={city.city}
                  type="button"
                  onClick={() => handleSelectCity(city.city)}
                  className={`rounded-full border px-2.5 py-1 font-medium transition ${
                    selectedCity?.city === city.city
                      ? 'border-[#D9B66E] bg-[#BD454B]/85 text-[#F4E9D7]'
                      : 'border-[#D9B66E]/35 bg-[#111B2A] text-[#F4E9D7] hover:border-[#D9B66E]'
                  }`}
                >
                  {city.city} ({city.participantCount})
                </button>
              ))
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A9C9DB]/20 bg-[#111B2A] px-3 py-1 text-[#AAB5C3]">
                <Info className="h-3.5 w-3.5 text-[#A9C9DB]" />
                No registered participants with Indian city locations yet
              </span>
            )}
          </div>
        </div>

        <div className="webgl-stage relative flex-1">
          {webglFailed ? (
            fallbackView
          ) : (
            <IndiaMapErrorBoundary fallback={fallbackView}>
              <Suspense
                fallback={
                  <div className="flex h-full min-h-[480px] items-center justify-center p-6">
                    <LoadingState label="Rendering 3D India Geographical Terrain..." />
                  </div>
                }
              >
                <LazyIndiaNetwork3D
                  ref={mapRef}
                  cities={allCities}
                  selectedCityName={selectedCityName}
                  animateScene={animateScene}
                  onSelectCity={handleSelectCity}
                  onWebGLUnavailable={() => setWebglFailed(true)}
                />
              </Suspense>
            </IndiaMapErrorBoundary>
          )}

          {/* Error or Empty-Data Notice */}
          {dataError && (
            <div className="absolute left-4 top-4 z-20 rounded-xl border border-[#BD454B]/55 bg-[#101D30]/95 px-3.5 py-2 text-xs text-[#F1A3A7]">
              {dataError}
            </div>
          )}

          {/* Bottom-Left Controls & Decorative Connection Notice */}
          <div className="absolute bottom-4 left-4 z-20 flex flex-col items-start gap-2">
            <div className="inline-flex w-fit flex-wrap items-center gap-1 rounded-xl border-2 border-[#7FB7BC] bg-white/95 p-1.5 shadow-[3px_3px_0_#1E4652] backdrop-blur-md">
              <button
                type="button"
                onClick={() => setAnimateScene((a) => !a)}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold text-[#0F2937] transition hover:bg-[#E6F4F9]"
              >
                {animateScene ? (
                  <>
                    <Pause className="h-3.5 w-3.5 text-[#7D5408]" />
                    <span className="hidden sm:inline">Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 text-[#135341]" />
                    <span className="hidden sm:inline">Play</span>
                  </>
                )}
              </button>
              <button
                type="button"
                aria-label="Zoom in map"
                onClick={() => mapRef.current?.zoomIn()}
                className="rounded-lg p-1.5 text-[#0F2937] transition hover:bg-[#E6F4F9]"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Zoom out map"
                onClick={() => mapRef.current?.zoomOut()}
                className="rounded-lg p-1.5 text-[#0F2937] transition hover:bg-[#E6F4F9]"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Reset camera"
                onClick={() => mapRef.current?.resetView()}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-[#1E4652] transition hover:bg-[#E6F4F9]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            </div>

            <div className="hidden max-w-md items-center gap-1.5 rounded-xl border border-[#A9C9DB]/15 bg-[#101D30]/85 px-3 py-1.5 text-[10px] text-[#AAB5C3] backdrop-blur-md sm:inline-flex">
              <Sparkles className="h-3 w-3 shrink-0 text-[#D9B66E]" />
              <span>
                Arcs are decorative event-network connections between active cities, not road
                routes. {INDIA_GEO_ATTRIBUTION}
              </span>
            </div>
          </div>

          {/* Desktop City Information Side Panel */}
          <AnimatePresence>
            {selectedCity && (
              <motion.aside
                key={selectedCity.city}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 24 }}
                transition={{ duration: 0.2 }}
                className="absolute bottom-4 right-4 top-4 z-20 hidden w-80 flex-col overflow-hidden rounded-2xl border border-[#A9C9DB]/25 bg-[#101D30]/95 p-4 shadow-winter backdrop-blur-xl lg:flex"
              >
                <CityInfoPanel
                  city={selectedCity}
                  snapshot={snapshot}
                  onClose={() => setSelectedCityName(null)}
                />
              </motion.aside>
            )}
          </AnimatePresence>

          {/* Mobile Bottom Sheet */}
          <AnimatePresence>
            {selectedCity && (
              <motion.div
                key={`mobile-${selectedCity.city}`}
                initial={{ opacity: 0, y: 36 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 36 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-x-3 bottom-16 z-30 max-h-[55vh] overflow-y-auto rounded-2xl border border-[#A9C9DB]/25 bg-[#101D30]/95 p-4 shadow-winter backdrop-blur-xl lg:hidden"
              >
                <CityInfoPanel
                  city={selectedCity}
                  snapshot={snapshot}
                  onClose={() => setSelectedCityName(null)}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>
    </div>
  );
};

interface CityInfoPanelProps {
  city: IndiaNetworkCityNode;
  snapshot: IndiaNetworkSnapshot | null;
  onClose: () => void;
}

const CityInfoPanel: React.FC<CityInfoPanelProps> = ({ city, snapshot, onClose }) => {
  return (
    <div className="flex h-full flex-col justify-between gap-4 overflow-y-auto">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-2 border-b border-[#A9C9DB]/15 pb-3">
          <div>
            <span className="rounded-full border border-[#D9B66E]/35 bg-[#D9B66E]/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#F4E9D7]">
              {city.hasActivity ? 'Active Exchange Hub' : 'Reference City'}
            </span>
            <h3 className="mt-1.5 font-display text-lg font-semibold text-[#F4E9D7]">
              {city.city}
            </h3>
            <p className="text-[11px] text-[#AAB5C3]">
              {city.state} · {city.lat.toFixed(2)}°N, {city.lng.toFixed(2)}°E
            </p>
          </div>
          <button
            type="button"
            aria-label="Close city panel"
            onClick={onClose}
            className="rounded-lg border border-[#A9C9DB]/20 bg-[#172638] p-1.5 text-[#AAB5C3] transition hover:text-[#F3F5F7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Aggregated Participant & Event Counts */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-[#A9C9DB]/15 bg-[#172638] p-3">
            <p className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-[#AAB5C3]">
              <Users className="h-3 w-3 text-[#D9B66E]" />
              Participants
            </p>
            <p className="mt-1 font-mono text-lg font-bold text-[#F4E9D7]">
              {city.participantCount}
            </p>
          </div>
          <div className="rounded-xl border border-[#A9C9DB]/15 bg-[#172638] p-3">
            <p className="text-[10px] uppercase tracking-wider text-[#AAB5C3]">
              Active Exchanges
            </p>
            <p className="mt-1 font-mono text-lg font-bold text-[#A9C9DB]">
              {city.activeEventCount}
            </p>
          </div>
        </div>

        {/* Wishlist Completion */}
        <div className="rounded-xl border border-[#A9C9DB]/15 bg-[#172638] p-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[#AAB5C3]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#7AD0B8]" />
              Wishlist Completion
            </span>
            <span className="font-mono font-semibold text-[#F4E9D7]">
              {city.wishlistCompletionRate !== null ? `${city.wishlistCompletionRate}%` : 'N/A'}
            </span>
          </div>
          {city.wishlistCompletionRate !== null && (
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#080F1C]">
              <div
                className="h-full rounded-full bg-[#D9B66E]"
                style={{ width: `${city.wishlistCompletionRate}%` }}
              />
            </div>
          )}
        </div>

        {/* Aggregated Exchange Distribution */}
        {city.eventNames.length > 0 && (
          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#D9B66E]">
              Exchanges Present
            </p>
            <div className="flex flex-wrap gap-1.5">
              {city.eventNames.map((name) => (
                <span
                  key={name}
                  className="rounded-lg border border-[#A9C9DB]/15 bg-[#172638] px-2.5 py-1 text-[11px] text-[#F3F5F7]"
                >
                  {name}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Aggregated Event Activity or Honest Empty State */}
        <div className="space-y-2">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#A9C9DB]">
            <Activity className="h-3.5 w-3.5" />
            City Event Activity
          </p>
          {city.recentActivity.length === 0 ? (
            <p className="rounded-xl border border-[#A9C9DB]/15 bg-[#172638] p-3 text-xs text-[#AAB5C3]">
              No registered exchange activity in {city.city} yet.
            </p>
          ) : (
            city.recentActivity.map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[#A9C9DB]/15 bg-[#172638] p-2.5 text-xs text-[#F3F5F7]"
              >
                {item}
              </div>
            ))
          )}
        </div>
      </div>

      {snapshot && snapshot.unmappedParticipantsCount > 0 && (
        <p className="border-t border-[#A9C9DB]/15 pt-3 text-[11px] text-[#AAB5C3]">
          {snapshot.unmappedParticipantsCount} participant(s) in the database have missing or
          non-Indian city fields and are excluded from city markers.
        </p>
      )}
    </div>
  );
};
