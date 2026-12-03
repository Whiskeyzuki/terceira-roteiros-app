import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Accessibility,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  CloudRain,
  CloudSun,
  Euro,
  Map,
  MapPin,
  Maximize2,
  Mountain,
  Plus,
  Printer,
  RefreshCw,
  ShoppingBag,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { isPlaceTemporarilyClosed, TERCEIRA_PLACES } from '../data/terceiraPlaces';
import {
  getAccessibilityLabel,
  getLocalizedTerceiraPlace,
  getMobilityLevelLabel,
  getPlaceTypeSingularLabel,
  getSlotLabel,
  getZoneLabel,
} from '../data/terceiraPlacesEn';
import { GeneratedItinerary, ItineraryDay, TerceiraPlace } from '../types/terceira';
import {
  formatBudgetNote,
  formatCurrencyEur,
  formatDayTitle,
  formatDecimalKm,
  formatItineraryTitle,
  UI_TEXT,
} from '../utils/i18n';
import {
  getAvailablePlacesForItinerary,
  getClosedStopsInItinerary,
  getPlaceCompatibility,
  getPlaceRainSuitability,
  sortPlacesByProximityToDay,
} from '../utils/itineraryEngine';
import { AppLanguage, AppTheme } from '../utils/settings';
import {
  addDaysToIsoDate,
  createSimulatedRainyDayForecast,
  fetchTerceiraWeatherClient,
  formatShortForecastDate,
  getTodayAzoresIsoDate,
  TerceiraWeatherPayload,
} from '../utils/weather';
import { DayNearbyGoogleMapsPanel } from './DayNearbyGoogleMapsPanel';
import { FocusedStopRequest, ItineraryCartoMap } from './ItineraryCartoMap';
import {
  DayWeatherControlRow,
  DayWeatherDetailPanel,
  ItineraryWeatherBar,
} from './ItineraryWeatherPanel';
import { PlaceImage } from './PlaceImage';

interface ClosedAddNotice {
  place: TerceiraPlace;
  dayNumber: number;
  nonce: number;
}

interface ItineraryViewProps {
  itinerary: GeneratedItinerary | null;
  activeDayTab: number | 'all';
  isSaved: boolean;
  savedCount: number;
  cartoApiKey: string;
  language: AppLanguage;
  theme: AppTheme;
  syncMapWithTheme: boolean;
  closedAddNotice?: ClosedAddNotice | null;
  planBBackups?: Record<number, ItineraryDay>;
  onDismissClosedAddNotice?: () => void;
  onRemoveClosedStops?: () => void;
  onApplyDayPlanB?: (dayNumber: number, updatedDay: ItineraryDay) => void;
  onApplyBatchPlanB?: (
    updatedDays: ItineraryDay[],
    backups: Record<number, ItineraryDay>
  ) => void;
  onRestoreDayFromPlanB?: (dayNumber: number) => void;
  onRestoreAllPlanB?: () => void;
  onSelectDayTab: (tab: number | 'all') => void;
  onInspectPhoto: (place: TerceiraPlace) => void;
  onRemoveStop: (dayNumber: number, stopId: string) => void;
  onMoveStop: (dayNumber: number, stopId: string, direction: 'up' | 'down') => void;
  onSwapStop: (dayNumber: number, stopId: string, newPlace: TerceiraPlace) => void;
  onAddPlaceToDay: (place: TerceiraPlace, dayNumber: number) => void;
  onSaveItinerary: () => void;
  onEditPreferences: () => void;
  onClearItinerary: () => void;
  onOpenSaved: () => void;
}

export function ItineraryView({
  itinerary,
  activeDayTab,
  isSaved,
  savedCount,
  cartoApiKey,
  language,
  theme,
  syncMapWithTheme,
  closedAddNotice = null,
  planBBackups = {},
  onDismissClosedAddNotice,
  onRemoveClosedStops,
  onApplyDayPlanB,
  onApplyBatchPlanB,
  onRestoreDayFromPlanB,
  onRestoreAllPlanB,
  onSelectDayTab,
  onInspectPhoto,
  onRemoveStop,
  onMoveStop,
  onSwapStop,
  onAddPlaceToDay,
  onSaveItinerary,
  onEditPreferences,
  onClearItinerary,
  onOpenSaved,
}: ItineraryViewProps) {
  const [swappingStopId, setSwappingStopId] = useState<string | null>(null);
  const [addingDayNumber, setAddingDayNumber] = useState<number | null>(null);
  const [focusedStopRequest, setFocusedStopRequest] = useState<FocusedStopRequest | null>(null);
  const [weather, setWeather] = useState<TerceiraWeatherPayload | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState(false);
  const [simulatedRain, setSimulatedRain] = useState(false);
  const [openPlanBDay, setOpenPlanBDay] = useState<number | null>(null);
  const [expandedDays, setExpandedDays] = useState<Record<number, boolean>>({ 1: true });
  const [dayInnerTab, setDayInnerTab] = useState<Record<number, 'stops' | 'weather' | 'nearby'>>({});
  const weatherSeqRef = useRef(0);

  const loadWeather = useCallback(async (forceRefresh = false, signal?: AbortSignal) => {
    const reqId = ++weatherSeqRef.current;
    setWeatherLoading(true);
    setWeatherError(false);
    try {
      const payload = await fetchTerceiraWeatherClient(forceRefresh, signal);
      if (reqId !== weatherSeqRef.current || signal?.aborted) return;
      setWeather(payload);
    } catch (err) {
      if (reqId !== weatherSeqRef.current || signal?.aborted || (err as Error)?.name === 'AbortError') {
        return;
      }
      setWeatherError(true);
    } finally {
      if (reqId === weatherSeqRef.current && !signal?.aborted) {
        setWeatherLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    setOpenPlanBDay(null);
    setExpandedDays({ 1: true });
    setDayInnerTab({});
    setSwappingStopId(null);
    setAddingDayNumber(null);
    setSimulatedRain(false);
    setFocusedStopRequest(null);
    if (!itinerary) return;
    const controller = new AbortController();
    void loadWeather(false, controller.signal);
    return () => controller.abort();
  }, [itinerary?.id, loadWeather]);

  useEffect(() => {
    if (typeof activeDayTab === 'number') {
      setExpandedDays((prev) => ({ ...prev, [activeDayTab]: true }));
    }
  }, [activeDayTab]);

  const toggleDayExpanded = (dayNumber: number) => {
    setExpandedDays((prev) => ({ ...prev, [dayNumber]: !prev[dayNumber] }));
  };

  const setInnerTabForDay = (
    dayNumber: number,
    tab: 'stops' | 'weather' | 'nearby'
  ) => {
    setExpandedDays((prev) => ({ ...prev, [dayNumber]: true }));
    setDayInnerTab((prev) => ({ ...prev, [dayNumber]: tab }));
  };

  const copy = UI_TEXT[language].itinerary;
  const formatEurAmount = (n: number) => (language === 'en' ? `€${n}` : `${n} €`);

  const handleFocusStopOnMap = (dayNumber: number, placeId: string) => {
    setFocusedStopRequest({ dayNumber, placeId, nonce: Date.now() });
    const mapEl = document.getElementById('mapa-roteiro');
    mapEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleJumpToStopCard = (dayNumber: number, placeId: string) => {
    if (activeDayTab !== 'all' && activeDayTab !== dayNumber) {
      onSelectDayTab(dayNumber);
    }
    setExpandedDays((prev) => ({ ...prev, [dayNumber]: true }));
    setDayInnerTab((prev) => ({ ...prev, [dayNumber]: 'stops' }));
    window.requestAnimationFrame(() => {
      const cardEl = document.querySelector(`[data-testid="stop-card-${placeId}"]`);
      cardEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  if (!itinerary) {
    return (
      <section
        id="roteiro-gerado"
        aria-labelledby="itinerary-empty-title"
        className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-16"
      >
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 sm:p-12 text-center max-w-xl mx-auto">
          <Map
            className="w-9 h-9 text-blue-700 dark:text-blue-400 mx-auto mb-3"
            aria-hidden="true"
          />
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400 mb-1">
            {copy.emptyKicker}
          </p>
          <h1
            id="itinerary-empty-title"
            className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50 tracking-tight"
          >
            {copy.emptyTitle}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-2.5 leading-relaxed">
            {copy.emptyBodyBefore}{' '}
            <strong className="font-semibold text-slate-800 dark:text-slate-100">
              {copy.emptyBodyStrong}
            </strong>{' '}
            {copy.emptyBodyAfter}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onEditPreferences}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              <span>{copy.openBuilder}</span>
            </button>
            {savedCount > 0 && (
              <button
                type="button"
                onClick={onOpenSaved}
                className="px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
              >
                {copy.openSaved(savedCount)}
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  const availablePlaces = getAvailablePlacesForItinerary(itinerary);
  const availablePlacesWithClosed = getAvailablePlacesForItinerary(itinerary, TERCEIRA_PLACES, {
    includeClosed: true,
  });
  const closedStops = getClosedStopsInItinerary(itinerary);
  const activeAccessibilityNeeds = itinerary.preferences.accessibilityNeeds ?? [];
  const totalRouteKm = Number(
    itinerary.days
      .reduce((sum, day) => sum + (day.estimatedTravelKm ?? 0), 0)
      .toFixed(1)
  );
  const visibleDays =
    activeDayTab === 'all'
      ? itinerary.days
      : itinerary.days.filter((d) => d.dayNumber === activeDayTab);

  const localizedTitle = formatItineraryTitle(itinerary.days.length, language);
  const localizedBudgetNote = formatBudgetNote(
    itinerary.budgetStatus,
    itinerary.totalEstimatedCostEur,
    itinerary.preferences.maxTotalBudgetEur,
    language
  );
  const localizedClosedNoticePlace = closedAddNotice
    ? getLocalizedTerceiraPlace(closedAddNotice.place, language)
    : null;

  return (
    <section
      id="roteiro-gerado"
      aria-labelledby="itinerary-title"
      className="scroll-mt-20 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-16"
    >
      {/* Immediate Prominent Alert when user just added a closed/under-reconstruction venue */}
      {closedAddNotice && localizedClosedNoticePlace && (
        <div
          key={closedAddNotice.nonce}
          role="alert"
          data-testid="just-added-closed-banner"
          className="mb-5 rounded-2xl border-2 border-amber-500 dark:border-amber-400 bg-amber-100/95 dark:bg-amber-950/90 p-4 sm:p-5 shadow-sm print:hidden"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="p-2 rounded-xl bg-amber-600 text-white shrink-0 mt-0.5">
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-amber-950 dark:text-amber-50 leading-snug">
                  {copy.justAddedClosedTitle(
                    localizedClosedNoticePlace.name,
                    closedAddNotice.dayNumber
                  )}
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-amber-900 dark:text-amber-200 leading-relaxed">
                  {localizedClosedNoticePlace.closureNote ?? copy.justAddedClosedBody}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0 pl-11 md:pl-0">
              <button
                type="button"
                onClick={() =>
                  handleJumpToStopCard(closedAddNotice.dayNumber, closedAddNotice.place.id)
                }
                className="px-3 py-1.5 text-xs font-semibold bg-amber-900 hover:bg-amber-950 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 rounded-lg transition-colors cursor-pointer"
              >
                {copy.jumpToDayBtn(closedAddNotice.dayNumber)}
              </button>
              {onRemoveClosedStops && (
                <button
                  type="button"
                  onClick={onRemoveClosedStops}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-amber-950 dark:text-amber-100 bg-white/85 dark:bg-slate-900/70 hover:bg-white dark:hover:bg-slate-900 border border-amber-400 dark:border-amber-700 rounded-lg transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copy.removeClosedStopCta}</span>
                </button>
              )}
              {onDismissClosedAddNotice && (
                <button
                  type="button"
                  onClick={onDismissClosedAddNotice}
                  aria-label={copy.dismissAlert}
                  className="p-1.5 text-amber-900 dark:text-amber-200 hover:bg-amber-200/70 dark:hover:bg-amber-900/60 rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Itinerary Header & Cost Summary */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div>
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400 mb-1">
              {copy.headerKicker}
            </p>
            <h1
              id="itinerary-title"
              className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-slate-50 tracking-tight"
            >
              {localizedTitle}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
              <span className="font-mono tabular-nums">
                {copy.stopsSelected(itinerary.totalStops)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {copy.estimatedCost} {formatEurAmount(itinerary.totalEstimatedCostEur)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {copy.limit} {formatEurAmount(itinerary.preferences.maxTotalBudgetEur)}
              </span>
              {totalRouteKm > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-blue-700 dark:text-blue-400">
                    {copy.kmBetweenStops(formatDecimalKm(totalRouteKm, language))}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 shrink-0 print:hidden">
            <button
              type="button"
              onClick={onEditPreferences}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              <span>{copy.editPreferences}</span>
            </button>

            <button
              type="button"
              onClick={onSaveItinerary}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isSaved
                  ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              {isSaved ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>{copy.saved}</span>
                </>
              ) : (
                <>
                  <Bookmark className="w-4 h-4" aria-hidden="true" />
                  <span>{copy.save}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>{copy.print}</span>
            </button>

            <button
              type="button"
              onClick={onClearItinerary}
              aria-label={copy.clearActive}
              title={copy.clearActive}
              className="p-2 text-slate-500 dark:text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors shrink-0 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Budget Status Notice (paired text + icon, never hue-only) */}
        <div
          className={`mt-5 flex items-start gap-2.5 text-xs px-4 py-3 rounded-lg border ${
            itinerary.budgetStatus === 'over'
              ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
              : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
          }`}
        >
          {itinerary.budgetStatus === 'over' ? (
            <AlertTriangle
              className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
          ) : (
            <Euro
              className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
          )}
          <span>{localizedBudgetNote}</span>
        </div>

        {activeAccessibilityNeeds.length > 0 && (
          <div
            data-testid="itinerary-accessibility-banner"
            className="mt-3 flex items-start gap-2.5 text-xs px-4 py-3 rounded-lg border bg-blue-50/70 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-slate-800 dark:text-slate-200"
          >
            <Accessibility
              className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <span className="font-semibold text-slate-900 dark:text-slate-50">
                {copy.accessibilityLabel}{' '}
              </span>
              <span>
                {activeAccessibilityNeeds
                  .map((n) => getAccessibilityLabel(n, language))
                  .join(' · ')}
              </span>
              {(itinerary.excludedByAccessibilityCount ?? 0) > 0 && (
                <span className="text-slate-600 dark:text-slate-400">
                  {' '}
                  {copy.excludedPlaces(itinerary.excludedByAccessibilityCount!)}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Prominent Persistent Warning Banner when any stop in the plan is closed / under reconstruction */}
        {closedStops.length > 0 && (
          <div
            role="alert"
            data-testid="itinerary-closed-places-banner"
            className="mt-3 rounded-xl border-2 border-amber-500 dark:border-amber-500/80 bg-amber-50 dark:bg-amber-950/70 p-4 text-xs text-amber-950 dark:text-amber-100"
          >
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-bold text-sm text-amber-950 dark:text-amber-50">
                    {copy.closedPlanningBannerTitle(closedStops.length)}
                  </p>
                  <p className="mt-1 text-amber-900 dark:text-amber-200 leading-relaxed">
                    {copy.closedPlanningBannerBody}
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {closedStops.map(({ dayNumber, stop }) => {
                      const loc = getLocalizedTerceiraPlace(stop.place, language);
                      return (
                        <li
                          key={stop.stopId}
                          className="flex flex-wrap items-center gap-2 font-medium text-amber-950 dark:text-amber-100"
                        >
                          <button
                            type="button"
                            onClick={() => handleJumpToStopCard(dayNumber, stop.place.id)}
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-200/80 dark:bg-amber-900/80 text-amber-950 dark:text-amber-100 hover:underline cursor-pointer"
                          >
                            <span>
                              {UI_TEXT[language].maps.dayLabel(dayNumber)} · {loc.name}
                            </span>
                          </button>
                          {loc.closureNote && (
                            <span className="font-normal text-amber-800 dark:text-amber-200">
                              — {loc.closureNote}
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>

              {onRemoveClosedStops && (
                <button
                  type="button"
                  data-testid="remove-closed-stops-btn"
                  onClick={onRemoveClosedStops}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-amber-900 hover:bg-amber-950 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 rounded-lg transition-colors cursor-pointer shrink-0 self-start print:hidden"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copy.removeClosedStopsBtn(closedStops.length)}</span>
                </button>
              )}
            </div>
          </div>
        )}

        <ItineraryWeatherBar
          itinerary={itinerary}
          weather={weather}
          loading={weatherLoading}
          error={weatherError}
          simulatedRain={simulatedRain}
          planBBackups={planBBackups}
          language={language}
          onRefresh={() => void loadWeather(true)}
          onToggleSimulateRain={() => setSimulatedRain((prev) => !prev)}
          onApplyBatchPlanB={(updatedDays, backups) => {
            onApplyBatchPlanB?.(updatedDays, backups);
            setOpenPlanBDay(null);
          }}
          onRestoreAllPlanB={() => {
            onRestoreAllPlanB?.();
            setOpenPlanBDay(null);
          }}
        />

        {/* Smooth Day Navigation Tabs & Quick Jump */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div
            role="tablist"
            aria-label={language === 'en' ? 'Filter itinerary by day' : 'Filtrar roteiro por dia'}
            className="flex items-center gap-1.5 overflow-x-auto pb-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeDayTab === 'all'}
              onClick={() => onSelectDayTab('all')}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeDayTab === 'all'
                  ? 'bg-slate-900 dark:bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {copy.allDaysTab(itinerary.days.length)}
            </button>

            {itinerary.days.map((day) => {
              const active = activeDayTab === day.dayNumber;
              return (
                <button
                  key={day.dayNumber}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectDayTab(day.dayNumber)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-blue-700 dark:bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {copy.dayTab(day.dayNumber, day.stops.length)}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {typeof activeDayTab === 'number' && itinerary.days.length > 1 && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  data-testid="itinerary-prev-day-btn"
                  disabled={activeDayTab <= 1}
                  onClick={() => onSelectDayTab(Math.max(1, activeDayTab - 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{language === 'en' ? 'Prev day' : 'Dia anterior'}</span>
                </button>
                <button
                  type="button"
                  data-testid="itinerary-next-day-btn"
                  disabled={activeDayTab >= itinerary.days.length}
                  onClick={() =>
                    onSelectDayTab(Math.min(itinerary.days.length, activeDayTab + 1))
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>{language === 'en' ? 'Next day' : 'Dia seguinte'}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            <button
              type="button"
              data-testid="itinerary-jump-map-btn"
              onClick={() =>
                document
                  .getElementById('mapa-roteiro')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-950/90 border border-blue-200 dark:border-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{language === 'en' ? 'View map' : 'Ver mapa'}</span>
            </button>

            {activeDayTab === 'all' && visibleDays.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  const allOpen = visibleDays.every((d) => Boolean(expandedDays[d.dayNumber]));
                  const nextState: Record<number, boolean> = {};
                  for (const d of visibleDays) {
                    nextState[d.dayNumber] = !allOpen;
                  }
                  setExpandedDays(nextState);
                }}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {visibleDays.every((d) => Boolean(expandedDays[d.dayNumber]))
                  ? language === 'en'
                    ? 'Collapse all days'
                    : 'Recolher todos os dias'
                  : language === 'en'
                    ? 'Expand all days'
                    : 'Abrir todos os dias'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Interactive CARTO Basemaps Route & Nearby Tourist Attractions */}
      <ItineraryCartoMap
        days={itinerary.days}
        activeDayTab={activeDayTab}
        focusedStopRequest={focusedStopRequest}
        cartoApiKey={cartoApiKey}
        language={language}
        theme={theme}
        syncMapWithTheme={syncMapWithTheme}
        onSelectDayTab={onSelectDayTab}
        onInspectPhoto={onInspectPhoto}
        onAddPlaceToDay={onAddPlaceToDay}
      />

      {/* Expandable Day Accordions Timeline */}
      <div key={String(activeDayTab)} className="mt-8 space-y-5 animate-panel-enter">
        {visibleDays.map((day) => {
          const dayLabel = formatDayTitle(day.dayNumber, day.primaryZone, language);
          const targetDateIso = addDaysToIsoDate(
            itinerary.preferences.startDate ?? getTodayAzoresIsoDate(),
            day.dayNumber - 1
          );
          const dayForecast = weather?.daily.find((d) => d.date === targetDateIso);
          const effectiveDayForecast = simulatedRain
            ? createSimulatedRainyDayForecast(dayForecast, targetDateIso)
            : dayForecast;
          const isExpanded =
            typeof activeDayTab === 'number' ? true : Boolean(expandedDays[day.dayNumber]);
          const currentInnerTab = dayInnerTab[day.dayNumber] ?? 'stops';
          const shortDate = formatShortForecastDate(targetDateIso, language);
          const stopsText =
            language === 'en'
              ? `${day.stops.length} ${day.stops.length === 1 ? 'stop' : 'stops'}`
              : `${day.stops.length} ${day.stops.length === 1 ? 'paragem' : 'paragens'}`;
          const isEn = language === 'en';

          return (
            <div
              key={day.dayNumber}
              data-testid={`itinerary-day-${day.dayNumber}`}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
            >
              {/* Collapsible Day Accordion Header */}
              <div className="px-5 py-4 sm:px-6 sm:py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-900/90 border-b border-slate-200/80 dark:border-slate-800">
                <button
                  type="button"
                  data-testid={`toggle-day-${day.dayNumber}`}
                  aria-expanded={isExpanded}
                  onClick={() => toggleDayExpanded(day.dayNumber)}
                  className="flex-1 flex items-start sm:items-center justify-between gap-4 text-left cursor-pointer group"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
                        {dayLabel}
                      </h3>
                      <span className="text-xs font-mono text-slate-500 dark:text-slate-400 capitalize">
                        {shortDate}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                      {stopsText} · ~{day.estimatedHours} h · {formatEurAmount(day.estimatedDayCostEur)}
                      {day.stops.length >= 2 && typeof day.estimatedTravelKm === 'number' && (
                        <> · {copy.kmBetweenStops(formatDecimalKm(day.estimatedTravelKm, language))}</>
                      )}
                    </p>
                    {effectiveDayForecast && (
                      <p className="mt-1.5 sm:hidden inline-flex items-center gap-1.5 text-xs font-mono text-slate-700 dark:text-slate-200 tabular-nums">
                        {effectiveDayForecast.isRainy ? (
                          <CloudRain className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
                        ) : effectiveDayForecast.mountainFogRisk ? (
                          <Mountain className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
                        ) : (
                          <CloudSun className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
                        )}
                        <span>
                          {effectiveDayForecast.ipma && !simulatedRain
                            ? `${effectiveDayForecast.ipma.tMinC}–${effectiveDayForecast.ipma.tMaxC}°C · ${effectiveDayForecast.ipma.precipitaProb}%`
                            : `${effectiveDayForecast.tempMinC}–${effectiveDayForecast.tempMaxC}°C · ${effectiveDayForecast.precipitationProbability}%`}
                        </span>
                        {effectiveDayForecast.ipma && !simulatedRain && (
                          <span className="text-[11px] font-sans font-semibold text-blue-700 dark:text-blue-400">
                            IPMA
                          </span>
                        )}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {effectiveDayForecast && (
                      <div className="hidden sm:flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 font-mono tabular-nums">
                        {effectiveDayForecast.isRainy ? (
                          <CloudRain className="w-4 h-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                        ) : effectiveDayForecast.mountainFogRisk ? (
                          <Mountain className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                        ) : (
                          <CloudSun className="w-4 h-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                        )}
                        <span>
                          {effectiveDayForecast.ipma && !simulatedRain
                            ? `${effectiveDayForecast.ipma.tMinC}–${effectiveDayForecast.ipma.tMaxC}°C · ${effectiveDayForecast.ipma.precipitaProb}%`
                            : `${effectiveDayForecast.tempMinC}–${effectiveDayForecast.tempMaxC}°C · ${effectiveDayForecast.precipitationProbability}%`}
                        </span>
                        {effectiveDayForecast.ipma && !simulatedRain && (
                          <span className="text-[11px] font-sans font-semibold text-blue-700 dark:text-blue-400">
                            IPMA
                          </span>
                        )}
                      </div>
                    )}
                    <span className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-4 h-4" aria-hidden="true" />
                      )}
                    </span>
                  </div>
                </button>

                {/* Quick Direct Shortcuts on Header to Open Weather or Nearby Google Maps */}
                <div className="flex flex-wrap items-center gap-1.5 shrink-0 print:hidden">
                  <button
                    type="button"
                    onClick={() => setInnerTabForDay(day.dayNumber, 'weather')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                      isExpanded && currentInnerTab === 'weather'
                        ? 'bg-blue-700 dark:bg-blue-600 text-white border-blue-700 dark:border-blue-500'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    <CloudSun className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isEn ? 'Weather · IPMA' : 'Tempo · IPMA'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInnerTabForDay(day.dayNumber, 'nearby')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                      isExpanded && currentInnerTab === 'nearby'
                        ? 'bg-teal-700 dark:bg-teal-600 text-white border-teal-700 dark:border-teal-500'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isEn ? 'Eat & Souvenirs' : 'Comer & Souvenirs'}</span>
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div className="p-4 sm:p-6 animate-panel-enter">
                  {/* Inner Day Sub-Tabs */}
                  <div
                    role="tablist"
                    aria-label={isEn ? `Day ${day.dayNumber} sections` : `Secções do Dia ${day.dayNumber}`}
                    className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg print:hidden"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={currentInnerTab === 'stops'}
                      onClick={() => setInnerTabForDay(day.dayNumber, 'stops')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        currentInnerTab === 'stops'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {isEn
                        ? `Stops (${day.stops.length})`
                        : `Paragens (${day.stops.length})`}
                    </button>
                    <button
                      type="button"
                      role="tab"
                      data-testid={`day-weather-tab-${day.dayNumber}`}
                      aria-selected={currentInnerTab === 'weather'}
                      onClick={() => setInnerTabForDay(day.dayNumber, 'weather')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        currentInnerTab === 'weather'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <CloudSun className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                      <span>
                        {isEn
                          ? 'Forecast (IPMA & SpotAzores)'
                          : 'Previsão (IPMA & SpotAzores)'}
                      </span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      data-testid={`day-nearby-tab-${day.dayNumber}`}
                      aria-selected={currentInnerTab === 'nearby'}
                      onClick={() => setInnerTabForDay(day.dayNumber, 'nearby')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        currentInnerTab === 'nearby'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <MapPin className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                      <span>
                        {isEn
                          ? 'Eat & Souvenirs (CARTO)'
                          : 'Comer & Souvenirs (CARTO)'}
                      </span>
                    </button>
                  </div>

                  {currentInnerTab === 'weather' ? (
                    <DayWeatherDetailPanel
                      day={day}
                      targetDateIso={targetDateIso}
                      forecast={dayForecast}
                      simulatedRain={simulatedRain}
                      hasPlanBBackup={Boolean(planBBackups[day.dayNumber])}
                      language={language}
                      onOpenPlanBInStops={() => {
                        setInnerTabForDay(day.dayNumber, 'stops');
                        setOpenPlanBDay(day.dayNumber);
                      }}
                      onRestoreOriginal={() => {
                        onRestoreDayFromPlanB?.(day.dayNumber);
                        setOpenPlanBDay(null);
                      }}
                    />
                  ) : currentInnerTab === 'nearby' ? (
                    <DayNearbyGoogleMapsPanel
                      day={day}
                      cartoApiKey={cartoApiKey}
                      language={language}
                      theme={theme}
                      syncMapWithTheme={syncMapWithTheme}
                    />
                  ) : (
                    <>
                      <DayWeatherControlRow
                        day={day}
                        itinerary={itinerary}
                        targetDateIso={targetDateIso}
                        forecast={dayForecast}
                        simulatedRain={simulatedRain}
                        hasPlanBBackup={Boolean(planBBackups[day.dayNumber])}
                        isPreviewOpen={openPlanBDay === day.dayNumber}
                        language={language}
                        onTogglePreview={() =>
                          setOpenPlanBDay((prev) =>
                            prev === day.dayNumber ? null : day.dayNumber
                          )
                        }
                        onApplyPlanB={(updatedDay) => {
                          onApplyDayPlanB?.(day.dayNumber, updatedDay);
                          setOpenPlanBDay(null);
                        }}
                        onRestoreOriginal={() => {
                          onRestoreDayFromPlanB?.(day.dayNumber);
                          setOpenPlanBDay(null);
                        }}
                      />

                      {day.stops.length === 0 ? (
                        <div className="mt-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center">
                          <p className="text-sm text-slate-600 dark:text-slate-300">
                            {copy.emptyDay}
                          </p>
                        </div>
                      ) : (
                        <div className="mt-5 space-y-5">
                          {day.stops.map((stop, stopIndex) => {
                    const localizedPlace = getLocalizedTerceiraPlace(stop.place, language);
                    const isSwapping = swappingStopId === stop.stopId;
                    const isClosedStop = isPlaceTemporarilyClosed(stop.place);
                    const compatibility = getPlaceCompatibility(
                      stop.place,
                      activeAccessibilityNeeds,
                      language
                    );
                    const acc = localizedPlace.accessibility;
                    const quickFeatures: string[] = [
                      getMobilityLevelLabel(acc.mobilityLevel, language),
                      ...(acc.carAccessToView ? [copy.carAccess] : []),
                      ...(acc.stepFreeAccess ? [copy.stepFree] : []),
                      ...(acc.hasNearbyRestrooms ? [copy.nearbyWc] : []),
                      ...(acc.hasSeatingOrShade ? [copy.seatingShade] : []),
                    ];

                    return (
                      <article
                        key={stop.stopId}
                        data-testid={`stop-card-${stop.place.id}`}
                        className={`bg-white dark:bg-slate-900 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 transition-shadow duration-150 ${
                          isClosedStop
                            ? 'border-2 border-amber-500 dark:border-amber-500/80 ring-2 ring-amber-400/20 shadow-sm'
                            : 'border border-slate-200 dark:border-slate-800 hover:shadow-sm'
                        }`}
                      >
                        {isClosedStop && (
                          <div
                            data-testid={`stop-closed-header-${stop.place.id}`}
                            className="md:col-span-12 bg-amber-500 dark:bg-amber-600 text-slate-950 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold"
                          >
                            <span className="inline-flex items-center gap-2">
                              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>{copy.stopClosedRibbon}</span>
                            </span>
                            <div className="flex flex-wrap items-center gap-2 print:hidden">
                              {availablePlaces.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => setSwappingStopId(stop.stopId)}
                                  className="px-2.5 py-1 rounded-md bg-slate-950 text-white hover:bg-slate-800 text-[11px] font-semibold transition-colors cursor-pointer"
                                >
                                  {copy.swapClosedCta}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onRemoveStop(day.dayNumber, stop.stopId)}
                                className="px-2.5 py-1 rounded-md bg-white/90 text-amber-950 hover:bg-white text-[11px] font-semibold transition-colors cursor-pointer"
                              >
                                {copy.removeClosedStopCta}
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Photography Focus Left Column */}
                        <div className="md:col-span-5 relative aspect-[4/3] md:aspect-auto md:min-h-[240px] bg-slate-100 dark:bg-slate-800 group">
                          <button
                            type="button"
                            onClick={() => onInspectPhoto(stop.place)}
                            aria-label={`${copy.enlargePhoto}: ${localizedPlace.name}`}
                            className="w-full h-full block text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-700"
                          >
                            <PlaceImage
                              src={localizedPlace.image}
                              alt={localizedPlace.imageAlt}
                              title={localizedPlace.name}
                              language={language}
                              className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02] ${
                                isClosedStop ? 'opacity-75 grayscale-[25%]' : ''
                              }`}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent opacity-80 group-hover:opacity-95 transition-opacity" />
                            {isClosedStop && (
                              <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-950/90 text-amber-100 text-xs font-semibold border border-amber-400/50 shadow-sm">
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                                <span>{UI_TEXT[language].explore.closedBadge}</span>
                              </span>
                            )}
                            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900/80 text-white text-xs font-medium border border-white/20">
                              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{copy.enlargePhoto}</span>
                            </span>
                          </button>
                        </div>

                        {/* Details & Actions Right Column */}
                        <div className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
                          <div>
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                              <span className="font-semibold text-blue-700 dark:text-blue-400">
                                {getSlotLabel(stop.slot, language)}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{getZoneLabel(localizedPlace.zone, language)}</span>
                              <span aria-hidden="true">·</span>
                              <span>
                                {getPlaceTypeSingularLabel(
                                  localizedPlace.placeType,
                                  language,
                                  localizedPlace.category
                                )}
                              </span>
                              {(effectiveDayForecast?.isRainy ||
                                effectiveDayForecast?.mountainFogRisk ||
                                Boolean(planBBackups[day.dayNumber])) && (() => {
                                const suit = getPlaceRainSuitability(stop.place);
                                return (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span
                                      className={
                                        suit === 'indoor'
                                          ? 'font-medium text-emerald-700 dark:text-emerald-400'
                                          : suit === 'sheltered'
                                            ? 'font-medium text-teal-700 dark:text-teal-400'
                                            : 'font-medium text-amber-700 dark:text-amber-300'
                                      }
                                    >
                                      {suit === 'indoor'
                                        ? copy.weather.stopTagIndoor
                                        : suit === 'sheltered'
                                          ? copy.weather.stopTagSheltered
                                          : copy.weather.stopTagOutdoor}
                                    </span>
                                  </>
                                );
                              })()}
                            </div>

                            <h4 className="mt-1.5 font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50">
                              <button
                                type="button"
                                onClick={() => onInspectPhoto(stop.place)}
                                className="text-left hover:text-blue-700 dark:hover:text-blue-400 transition-colors cursor-pointer"
                              >
                                {localizedPlace.name}
                              </button>
                            </h4>

                            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                              {localizedPlace.shortSummary}
                            </p>

                            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                              <strong className="font-semibold text-slate-700 dark:text-slate-200">
                                {copy.photoTipLabel}
                              </strong>{' '}
                              {localizedPlace.photoTip}
                            </p>

                            <div className="mt-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                              <p>
                                <strong className="font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1">
                                  <Accessibility
                                    className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400"
                                    aria-hidden="true"
                                  />
                                  <span>{copy.accessibilityRowLabel}</span>
                                </strong>{' '}
                                <span className="text-slate-700 dark:text-slate-200 font-medium">
                                  {quickFeatures.join(' · ')}
                                </span>{' '}
                                — {acc.accessibilityNote}
                              </p>
                              {acc.healthCaution && (
                                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                  <strong className="font-medium text-slate-700 dark:text-slate-300">
                                    {copy.healthNoteLabel}
                                  </strong>{' '}
                                  {acc.healthCaution}
                                </p>
                              )}
                            </div>

                            {isPlaceTemporarilyClosed(stop.place) && (
                              <div className="mt-2.5 flex items-start gap-2 text-xs px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100">
                                <AlertTriangle
                                  className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5"
                                  aria-hidden="true"
                                />
                                <span>
                                  {localizedPlace.closureNote ??
                                    UI_TEXT[language].explore.closedBadge}
                                </span>
                              </div>
                            )}

                            {compatibility.warnings.length > 0 &&
                              !isPlaceTemporarilyClosed(stop.place) && (
                              <div className="mt-2.5 flex items-start gap-2 text-xs px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200">
                                <AlertTriangle
                                  className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5"
                                  aria-hidden="true"
                                />
                                <span>
                                  <strong>{copy.profileAttentionLabel}</strong>{' '}
                                  {compatibility.warnings.join('; ')}.
                                </span>
                              </div>
                            )}

                            <p className="mt-2 text-[11px] text-slate-400 dark:text-slate-500">
                              {copy.photoSource}{' '}
                              <a
                                href={localizedPlace.imageAttribution.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hover:text-slate-700 dark:hover:text-slate-300 underline decoration-slate-200 dark:decoration-slate-700"
                              >
                                {localizedPlace.imageAttribution.author} ·{' '}
                                {localizedPlace.imageAttribution.sourceName} (
                                {localizedPlace.imageAttribution.license})
                              </a>
                            </p>
                          </div>

                          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-4 text-xs font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                              <span className="inline-flex items-center gap-1">
                                <Euro
                                  className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500"
                                  aria-hidden="true"
                                />
                                {formatCurrencyEur(localizedPlace.estimatedCostEur, language)}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Clock
                                  className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500"
                                  aria-hidden="true"
                                />
                                {localizedPlace.durationHours} h
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 print:hidden">
                              <button
                                type="button"
                                onClick={() =>
                                  onMoveStop(day.dayNumber, stop.stopId, 'up')
                                }
                                disabled={stopIndex === 0}
                                aria-label={copy.moveUp(localizedPlace.name, day.dayNumber)}
                                className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                              >
                                <ArrowUp className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onMoveStop(day.dayNumber, stop.stopId, 'down')
                                }
                                disabled={stopIndex === day.stops.length - 1}
                                aria-label={copy.moveDown(localizedPlace.name, day.dayNumber)}
                                className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                              >
                                <ArrowDown className="w-4 h-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  handleFocusStopOnMap(day.dayNumber, stop.place.id)
                                }
                                aria-label={`${copy.viewOnMap}: ${localizedPlace.name}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 rounded-md transition-colors cursor-pointer"
                              >
                                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{copy.viewOnMap}</span>
                              </button>

                              {availablePlacesWithClosed.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSwappingStopId(isSwapping ? null : stop.stopId)
                                  }
                                  aria-label={`${copy.swap}: ${localizedPlace.name}`}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors cursor-pointer"
                                >
                                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>{copy.swap}</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => onRemoveStop(day.dayNumber, stop.stopId)}
                                aria-label={`${copy.remove}: ${localizedPlace.name}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-md transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{copy.remove}</span>
                              </button>
                            </div>
                          </div>

                          {/* Inline Swap Selector */}
                          {isSwapping && availablePlacesWithClosed.length > 0 && (
                            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                              <label
                                htmlFor={`swap-${stop.stopId}`}
                                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                              >
                                {copy.swapHeading}
                              </label>
                              <div className="flex items-center gap-2">
                                <select
                                  id={`swap-${stop.stopId}`}
                                  defaultValue=""
                                  onChange={(e) => {
                                    const chosen = availablePlacesWithClosed.find(
                                      (p) => p.id === e.target.value
                                    );
                                    if (chosen) {
                                      onSwapStop(day.dayNumber, stop.stopId, chosen);
                                      setSwappingStopId(null);
                                    }
                                  }}
                                  className="flex-1 text-xs border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                                >
                                  <option value="" disabled>
                                    {copy.swapPlaceholder}
                                  </option>
                                  {sortPlacesByProximityToDay(
                                    availablePlacesWithClosed,
                                    day.stops.filter((s) => s.stopId !== stop.stopId)
                                  )
                                    .sort(
                                      (a, b) =>
                                        Number(isPlaceTemporarilyClosed(a.place)) -
                                        Number(isPlaceTemporarilyClosed(b.place))
                                    )
                                    .map(({ place: p, distanceKm }) => {
                                      const pLoc = getLocalizedTerceiraPlace(p, language);
                                      const pClosed = isPlaceTemporarilyClosed(p);
                                      const pCompat = getPlaceCompatibility(
                                        p,
                                        activeAccessibilityNeeds,
                                        language
                                      );
                                      return (
                                        <option key={p.id} value={p.id}>
                                          {pClosed ? `${copy.closedOptionTag} ` : ''}
                                          {pLoc.name}
                                          {distanceKm !== null
                                            ? ` (~${formatDecimalKm(distanceKm, language)} km)`
                                            : ''}{' '}
                                          · {getZoneLabel(pLoc.zone, language)} ·{' '}
                                          {formatCurrencyEur(pLoc.estimatedCostEur, language)}
                                          {!pClosed && !pCompat.compatible
                                            ? ` ${copy.requiresAttention}`
                                            : ''}
                                        </option>
                                      );
                                    })}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => setSwappingStopId(null)}
                                  className="px-3 py-2 text-xs text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                                >
                                  {copy.cancel}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Add Place to Day */}
              {availablePlacesWithClosed.length > 0 && (
                <div className="mt-4 print:hidden">
                  {addingDayNumber === day.dayNumber ? (
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                      <label
                        htmlFor={`add-day-${day.dayNumber}`}
                        className="text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap"
                      >
                        {copy.addToDayLabel(day.dayNumber)}
                      </label>
                      <select
                        id={`add-day-${day.dayNumber}`}
                        defaultValue=""
                        onChange={(e) => {
                          const chosen = availablePlacesWithClosed.find(
                            (p) => p.id === e.target.value
                          );
                          if (chosen) {
                            onAddPlaceToDay(chosen, day.dayNumber);
                            setAddingDayNumber(null);
                          }
                        }}
                        className="flex-1 text-xs border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                      >
                        <option value="" disabled>
                          {copy.addPlaceholder}
                        </option>
                        {sortPlacesByProximityToDay(availablePlacesWithClosed, day.stops)
                          .sort(
                            (a, b) =>
                              Number(isPlaceTemporarilyClosed(a.place)) -
                              Number(isPlaceTemporarilyClosed(b.place))
                          )
                          .map(({ place: p, distanceKm }) => {
                            const pLoc = getLocalizedTerceiraPlace(p, language);
                            const pClosed = isPlaceTemporarilyClosed(p);
                            const pCompat = getPlaceCompatibility(
                              p,
                              activeAccessibilityNeeds,
                              language
                            );
                            return (
                              <option key={p.id} value={p.id}>
                                {pClosed ? `${copy.closedOptionTag} ` : ''}
                                {pLoc.name}
                                {distanceKm !== null
                                  ? ` (~${formatDecimalKm(distanceKm, language)} km)`
                                  : ''}{' '}
                                — {getZoneLabel(pLoc.zone, language)} (
                                {formatCurrencyEur(pLoc.estimatedCostEur, language)})
                                {!pClosed && !pCompat.compatible
                                  ? ` ${copy.requiresAttention}`
                                  : ''}
                              </option>
                            );
                          })}
                      </select>
                      <button
                        type="button"
                        onClick={() => setAddingDayNumber(null)}
                        className="px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      >
                        {copy.close}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAddingDayNumber(day.dayNumber)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/60 rounded-lg transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>{copy.addStopButton(day.dayNumber)}</span>
                    </button>
                  )}
                </div>
              )}
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
