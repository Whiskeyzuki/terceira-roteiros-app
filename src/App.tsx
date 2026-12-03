import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, ArrowUp, Trash2, X } from 'lucide-react';
import { ExploreGallery } from './components/ExploreGallery';
import { AppTab, Header } from './components/Header';
import { HeroSplit } from './components/HeroSplit';
import { ItineraryBuilder } from './components/ItineraryBuilder';
import { ItineraryView } from './components/ItineraryView';
import { PhotoLightbox } from './components/PhotoLightbox';
import { QuickJumpModal } from './components/QuickJumpModal';
import { SavedItineraries } from './components/SavedItineraries';
import { SettingsView } from './components/SettingsView';
import { SupportAgentDrawer } from './components/SupportAgentDrawer';
import { TravelTipsSection } from './components/TravelTipsSection';
import { isPlaceTemporarilyClosed, TERCEIRA_PLACES } from './data/terceiraPlaces';
import { getLocalizedTerceiraPlace } from './data/terceiraPlacesEn';
import {
  GeneratedItinerary,
  ItineraryDay,
  ItineraryPreferences,
  PlaceType,
  TerceiraPlace,
} from './types/terceira';
import { UI_TEXT } from './utils/i18n';
import {
  addPlaceToItineraryDay,
  applyDayUpdateToItinerary,
  createCustomItineraryWithPlace,
  generateTerceiraItinerary,
  getClosedStopsInItinerary,
  moveStopWithinDay,
  recalculateItineraryMetrics,
  removeClosedStopsFromItinerary,
  removeStopFromItinerary,
  swapStopPlace,
} from './utils/itineraryEngine';
import { getTodayAzoresIsoDate } from './utils/weather';
import {
  applyLanguageToDocument,
  applyThemeToDocument,
  AppSettings,
  loadAppSettings,
  saveAppSettings,
} from './utils/settings';
import { QuickJumpTarget } from './utils/quickJump';
import { SupportAction, SupportAppContext } from './utils/supportAgent';

const STORAGE_KEY = 'terceira-roteiros-saved-v1';
const CARTO_API_KEY = (import.meta.env.VITE_CARTO_API_KEY ?? '').trim();

const TAB_TO_HASH: Record<AppTab, string> = {
  home: '#inicio',
  builder: '#criar',
  itinerary: '#roteiro',
  explore: '#locais',
  saved: '#guardados',
  settings: '#definicoes',
};

const HASH_TO_TAB: Record<string, AppTab> = {
  '#inicio': 'home',
  '#criar': 'builder',
  '#roteiro': 'itinerary',
  '#locais': 'explore',
  '#guardados': 'saved',
  '#definicoes': 'settings',
};

const DEFAULT_PREFERENCES: ItineraryPreferences = {
  days: 3,
  startDate: getTodayAzoresIsoDate(),
  budgetTier: 'balanced',
  maxTotalBudgetEur: 165,
  interests: ['volcanoes', 'viewpoints', 'ocean'],
  pace: 'moderate',
  accessibilityNeeds: [],
};

const PLACES_BY_ID = new Map(TERCEIRA_PLACES.map((p) => [p.id, p] as const));

function loadSavedItineraries(): GeneratedItinerary[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item: GeneratedItinerary) => {
      const hydratedDays = (item.days ?? []).map((day) => ({
        ...day,
        stops: (day.stops ?? []).map((stop) => ({
          ...stop,
          place: PLACES_BY_ID.get(stop.place.id) ?? stop.place,
        })),
      }));
      return {
        ...item,
        preferences: {
          ...DEFAULT_PREFERENCES,
          ...item.preferences,
          accessibilityNeeds: item.preferences?.accessibilityNeeds ?? [],
        },
        ...recalculateItineraryMetrics(
          hydratedDays,
          item.preferences?.maxTotalBudgetEur ?? 0
        ),
      };
    });
  } catch {
    return [];
  }
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadAppSettings());
  const [activeTab, setActiveTab] = useState<AppTab>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return 'builder';
      }
      const fromHash = HASH_TO_TAB[window.location.hash.toLowerCase()];
      if (fromHash) {
        return fromHash;
      }
    }
    return 'home';
  });
  const [preferences, setPreferences] = useState<ItineraryPreferences>(DEFAULT_PREFERENCES);
  const [itinerary, setItinerary] = useState<GeneratedItinerary | null>(null);
  const [activeDayTab, setActiveDayTab] = useState<number | 'all'>('all');
  const [savedItineraries, setSavedItineraries] = useState<GeneratedItinerary[]>(() =>
    loadSavedItineraries()
  );
  const [lightboxPlace, setLightboxPlace] = useState<TerceiraPlace | null>(null);
  const [explorePlaceType, setExplorePlaceType] = useState<PlaceType | 'all'>('all');
  const [exploreViewMode, setExploreViewMode] = useState<'grid' | 'map'>('grid');
  const [closedAddNotice, setClosedAddNotice] = useState<{
    place: TerceiraPlace;
    dayNumber: number;
    nonce: number;
  } | null>(null);
  const [planBBackups, setPlanBBackups] = useState<Record<number, ItineraryDay>>({});
  const [quickAddDayNumber, setQuickAddDayNumber] = useState<number>(1);
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    applyThemeToDocument(settings.theme);
    applyLanguageToDocument(settings.language);
    saveAppSettings(settings);
  }, [settings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(savedItineraries));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [savedItineraries]);

  useEffect(() => {
    if (typeof activeDayTab === 'number') {
      setQuickAddDayNumber(activeDayTab);
    }
  }, [activeDayTab]);

  useEffect(() => {
    if (!itinerary) {
      setQuickAddDayNumber(1);
      return;
    }
    setQuickAddDayNumber((prev) =>
      itinerary.days.some((d) => d.dayNumber === prev)
        ? prev
        : (itinerary.days[0]?.dayNumber ?? 1)
    );
  }, [itinerary]);

  useEffect(() => {
    const handleHashChange = () => {
      const targetTab = HASH_TO_TAB[window.location.hash.toLowerCase()];
      if (targetTab) {
        setActiveTab(targetTab);
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    const handleGlobalShortcut = (e: KeyboardEvent) => {
      const isCmdOrCtrlK = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k';
      const target = e.target as HTMLElement | null;
      const isEditingField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isCmdOrCtrlK) {
        e.preventDefault();
        setQuickJumpOpen((prev) => !prev);
        return;
      }
      if (e.key === '/' && !isEditingField && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setQuickJumpOpen(true);
      }
    };
    window.addEventListener('keydown', handleGlobalShortcut);
    return () => window.removeEventListener('keydown', handleGlobalShortcut);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setShowScrollTop(window.scrollY > 420);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isCurrentSaved = useMemo(
    () => (itinerary ? savedItineraries.some((item) => item.id === itinerary.id) : false),
    [savedItineraries, itinerary]
  );

  const activeDayNumberForQuickAdd =
    typeof activeDayTab === 'number' ? activeDayTab : quickAddDayNumber;

  const lightboxIncludedDay = useMemo(() => {
    if (!lightboxPlace || !itinerary) return null;
    for (const day of itinerary.days) {
      if (day.stops.some((s) => s.place.id === lightboxPlace.id)) {
        return day.dayNumber;
      }
    }
    return null;
  }, [lightboxPlace, itinerary]);

  const closedStopsInItinerary = useMemo(
    () => getClosedStopsInItinerary(itinerary),
    [itinerary]
  );

  const activeClosedAddNotice = useMemo(() => {
    if (!closedAddNotice || !itinerary) return null;
    const stillPresent = itinerary.days.some((d) =>
      d.stops.some((s) => s.place.id === closedAddNotice.place.id)
    );
    return stillPresent ? closedAddNotice : null;
  }, [closedAddNotice, itinerary]);

  const syncUrlHash = (tab: AppTab) => {
    const targetHash = TAB_TO_HASH[tab];
    if (typeof window !== 'undefined' && window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash);
    }
  };

  const handleSelectTab = (tab: AppTab) => {
    setActiveTab(tab);
    syncUrlHash(tab);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleGenerateItinerary = (prefs: ItineraryPreferences) => {
    const next = generateTerceiraItinerary(prefs);
    setItinerary(next);
    setPlanBBackups({});
    setClosedAddNotice(null);
    setActiveDayTab('all');
    setActiveTab('itinerary');
    syncUrlHash('itinerary');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const clearPlanBBackupForDay = (dayNumber: number) => {
    setPlanBBackups((prev) => {
      if (!prev[dayNumber]) return prev;
      const next = { ...prev };
      delete next[dayNumber];
      return next;
    });
  };

  const handleRemoveStop = (dayNumber: number, stopId: string) => {
    clearPlanBBackupForDay(dayNumber);
    setItinerary((prev) => (prev ? removeStopFromItinerary(prev, dayNumber, stopId) : null));
  };

  const handleRemoveClosedStops = () => {
    if (itinerary) {
      for (const ref of getClosedStopsInItinerary(itinerary)) {
        clearPlanBBackupForDay(ref.dayNumber);
      }
    }
    setItinerary((prev) => (prev ? removeClosedStopsFromItinerary(prev) : null));
    setClosedAddNotice(null);
  };

  const handleMoveStop = (
    dayNumber: number,
    stopId: string,
    direction: 'up' | 'down'
  ) => {
    clearPlanBBackupForDay(dayNumber);
    setItinerary((prev) =>
      prev ? moveStopWithinDay(prev, dayNumber, stopId, direction) : null
    );
  };

  const handleSwapStop = (
    dayNumber: number,
    stopId: string,
    newPlace: TerceiraPlace
  ) => {
    clearPlanBBackupForDay(dayNumber);
    setItinerary((prev) =>
      prev ? swapStopPlace(prev, dayNumber, stopId, newPlace) : null
    );
    if (isPlaceTemporarilyClosed(newPlace)) {
      setClosedAddNotice({ place: newPlace, dayNumber, nonce: Date.now() });
    }
  };

  const handleAddPlaceToDay = (place: TerceiraPlace, dayNumber: number) => {
    const targetDay = itinerary ? dayNumber : 1;
    if (itinerary) {
      clearPlanBBackupForDay(targetDay);
    }
    setItinerary((prev) =>
      prev
        ? addPlaceToItineraryDay(prev, dayNumber, place)
        : createCustomItineraryWithPlace(place, preferences)
    );
    if (isPlaceTemporarilyClosed(place)) {
      setClosedAddNotice({ place, dayNumber: targetDay, nonce: Date.now() });
    }
  };

  const handleSaveItinerary = () => {
    if (!itinerary) return;
    setSavedItineraries((prev) => {
      const exists = prev.some((item) => item.id === itinerary.id);
      if (exists) {
        return prev.map((item) => (item.id === itinerary.id ? itinerary : item));
      }
      return [itinerary, ...prev];
    });
  };

  const handleClearItinerary = () => {
    setItinerary(null);
    setPlanBBackups({});
    setClosedAddNotice(null);
    setActiveDayTab('all');
  };

  const handleLoadSavedItinerary = (saved: GeneratedItinerary) => {
    setItinerary(saved);
    setPlanBBackups({});
    setClosedAddNotice(null);
    setPreferences(saved.preferences);
    setActiveDayTab('all');
    setActiveTab('itinerary');
    syncUrlHash('itinerary');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleApplyDayPlanB = (dayNumber: number, updatedDay: ItineraryDay) => {
    if (!itinerary) return;
    const originalDay = itinerary.days.find((d) => d.dayNumber === dayNumber);
    if (originalDay) {
      setPlanBBackups((prev) => ({
        ...prev,
        [dayNumber]: prev[dayNumber] ?? originalDay,
      }));
    }
    setItinerary((prev) => (prev ? applyDayUpdateToItinerary(prev, updatedDay) : null));
  };

  const handleApplyBatchPlanB = (
    updatedDays: ItineraryDay[],
    backups: Record<number, ItineraryDay>
  ) => {
    if (!itinerary || updatedDays.length === 0) return;
    setPlanBBackups((prev) => {
      const merged = { ...prev };
      for (const [dayNumStr, origDay] of Object.entries(backups)) {
        const dayNum = Number(dayNumStr);
        if (!merged[dayNum]) {
          merged[dayNum] = origDay;
        }
      }
      return merged;
    });
    setItinerary((prev) => {
      if (!prev) return null;
      let rolling = prev;
      for (const dayUpdate of updatedDays) {
        rolling = applyDayUpdateToItinerary(rolling, dayUpdate);
      }
      return rolling;
    });
  };

  const handleRestoreDayFromPlanB = (dayNumber: number) => {
    const originalDay = planBBackups[dayNumber];
    if (!originalDay) return;
    setItinerary((prev) => (prev ? applyDayUpdateToItinerary(prev, originalDay) : null));
    setPlanBBackups((prev) => {
      const next = { ...prev };
      delete next[dayNumber];
      return next;
    });
  };

  const handleRestoreAllPlanB = () => {
    const entries = Object.values(planBBackups);
    if (entries.length === 0) return;
    setItinerary((prev) => {
      if (!prev) return null;
      let rolling = prev;
      for (const origDay of entries) {
        rolling = applyDayUpdateToItinerary(rolling, origDay);
      }
      return rolling;
    });
    setPlanBBackups({});
  };

  const handleDeleteSavedItinerary = (id: string) => {
    setSavedItineraries((prev) => prev.filter((item) => item.id !== id));
  };

  const handleQuickJumpTarget = (target: QuickJumpTarget) => {
    if (target.kind === 'tab') {
      handleSelectTab(target.tab);
      return;
    }
    if (target.kind === 'explore_map') {
      setExploreViewMode('map');
      handleSelectTab('explore');
      return;
    }
    if (target.kind === 'itinerary_map') {
      handleSelectTab('itinerary');
      window.setTimeout(() => {
        document
          .getElementById('mapa-roteiro')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
      return;
    }
    if (target.kind === 'itinerary_day') {
      setActiveDayTab(target.dayNumber);
      handleSelectTab('itinerary');
      return;
    }
    if (target.kind === 'itinerary_stop') {
      setActiveDayTab(target.dayNumber);
      setActiveTab('itinerary');
      syncUrlHash('itinerary');
      window.setTimeout(() => {
        const el = document.querySelector(`[data-testid="stop-card-${target.placeId}"]`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 80);
      return;
    }
    if (target.kind === 'place_photo') {
      setLightboxPlace(target.place);
    }
  };

  const handleExecuteSupportAction = (action: SupportAction) => {
    if (action.actionType === 'tab') {
      const targetTab = action.target as AppTab;
      handleSelectTab(targetTab);
      return;
    }
    if (action.actionType === 'explore_type') {
      setExplorePlaceType(action.target as PlaceType | 'all');
      setExploreViewMode('grid');
      handleSelectTab('explore');
      return;
    }
    if (action.actionType === 'explore_map') {
      setExploreViewMode('map');
      handleSelectTab('explore');
    }
  };

  const supportContext: SupportAppContext = {
    activeTab,
    language: settings.language,
    theme: settings.theme,
    hasItinerary: itinerary !== null,
    itineraryDays: itinerary ? itinerary.days.length : null,
    savedCount: savedItineraries.length,
    exploreViewMode,
    selectedPlaceType: explorePlaceType,
  };

  const copy = UI_TEXT[settings.language];

  return (
    <div
      id="top"
      className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-150"
    >
      <Header
        activeTab={activeTab}
        savedCount={savedItineraries.length}
        itineraryDaysCount={itinerary ? itinerary.days.length : null}
        language={settings.language}
        onSelectTab={handleSelectTab}
        onOpenQuickJump={() => setQuickJumpOpen(true)}
      />

      <main className="flex-1">
        {activeClosedAddNotice && activeTab !== 'itinerary' && (
          <div
            role="alert"
            data-testid="closed-place-global-alert"
            className="bg-amber-100 dark:bg-amber-950/90 border-b-2 border-amber-500 dark:border-amber-500/80 print:hidden"
          >
            <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="p-1.5 rounded-lg bg-amber-600 text-white shrink-0 mt-0.5">
                  <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="text-xs sm:text-sm text-amber-950 dark:text-amber-50">
                  <p className="font-bold">
                    {copy.itinerary.justAddedClosedTitle(
                      getLocalizedTerceiraPlace(activeClosedAddNotice.place, settings.language)
                        .name,
                      activeClosedAddNotice.dayNumber
                    )}
                  </p>
                  <p className="text-xs text-amber-900 dark:text-amber-200 mt-0.5">
                    {getLocalizedTerceiraPlace(activeClosedAddNotice.place, settings.language)
                      .closureNote ?? copy.itinerary.justAddedClosedBody}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0 pl-9 sm:pl-0">
                <button
                  type="button"
                  onClick={() => {
                    setActiveDayTab(activeClosedAddNotice.dayNumber);
                    handleSelectTab('itinerary');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-900 hover:bg-amber-950 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 rounded-lg transition-colors cursor-pointer"
                >
                  <span>{copy.itinerary.globalClosedToastAction}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleRemoveClosedStops}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-amber-950 dark:text-amber-100 bg-white/80 dark:bg-slate-900/70 hover:bg-white dark:hover:bg-slate-900 border border-amber-400 dark:border-amber-700 rounded-lg transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copy.itinerary.removeClosedStopCta}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setClosedAddNotice(null)}
                  aria-label={copy.itinerary.dismissAlert}
                  className="p-1.5 text-amber-900 dark:text-amber-200 hover:bg-amber-200/70 dark:hover:bg-amber-900/60 rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'home' && (
          <div key="home" className="animate-panel-enter">
            <HeroSplit
              featuredPlace={TERCEIRA_PLACES[0]}
              totalPlacesCount={TERCEIRA_PLACES.length}
              currentDaysCount={itinerary ? itinerary.days.length : null}
              language={settings.language}
              onOpenBuilder={() => handleSelectTab('builder')}
              onOpenItinerary={() => handleSelectTab('itinerary')}
              onExploreGallery={() => handleSelectTab('explore')}
              onInspectPhoto={setLightboxPlace}
            />
            <TravelTipsSection language={settings.language} />
          </div>
        )}

        {activeTab === 'builder' && (
          <div key="builder" className="animate-panel-enter">
            <ItineraryBuilder
              preferences={preferences}
              language={settings.language}
              onChangePreferences={setPreferences}
              onGenerate={handleGenerateItinerary}
              hasActiveItinerary={itinerary !== null}
              closedStopsCount={closedStopsInItinerary.length}
              onViewCurrentItinerary={() => handleSelectTab('itinerary')}
            />
          </div>
        )}

        {activeTab === 'itinerary' && (
          <div key="itinerary" className="animate-panel-enter">
            <ItineraryView
              itinerary={itinerary}
              activeDayTab={activeDayTab}
              isSaved={isCurrentSaved}
              savedCount={savedItineraries.length}
              cartoApiKey={CARTO_API_KEY}
              language={settings.language}
              theme={settings.theme}
              syncMapWithTheme={settings.syncMapWithTheme}
              closedAddNotice={activeClosedAddNotice}
              planBBackups={planBBackups}
              onDismissClosedAddNotice={() => setClosedAddNotice(null)}
              onRemoveClosedStops={handleRemoveClosedStops}
              onApplyDayPlanB={handleApplyDayPlanB}
              onApplyBatchPlanB={handleApplyBatchPlanB}
              onRestoreDayFromPlanB={handleRestoreDayFromPlanB}
              onRestoreAllPlanB={handleRestoreAllPlanB}
              onSelectDayTab={setActiveDayTab}
              onInspectPhoto={setLightboxPlace}
              onRemoveStop={handleRemoveStop}
              onMoveStop={handleMoveStop}
              onSwapStop={handleSwapStop}
              onAddPlaceToDay={handleAddPlaceToDay}
              onSaveItinerary={handleSaveItinerary}
              onEditPreferences={() => handleSelectTab('builder')}
              onClearItinerary={handleClearItinerary}
              onOpenSaved={() => handleSelectTab('saved')}
            />
          </div>
        )}

        {activeTab === 'explore' && (
          <div key="explore" className="animate-panel-enter">
            <ExploreGallery
              itinerary={itinerary}
              activeDayNumber={activeDayNumberForQuickAdd}
              accessibilityNeeds={preferences.accessibilityNeeds ?? []}
              cartoApiKey={CARTO_API_KEY}
              language={settings.language}
              theme={settings.theme}
              syncMapWithTheme={settings.syncMapWithTheme}
              selectedPlaceType={explorePlaceType}
              viewMode={exploreViewMode}
              onSelectPlaceType={setExplorePlaceType}
              onChangeViewMode={setExploreViewMode}
              onChangeTargetDay={setQuickAddDayNumber}
              onBackToItinerary={() => handleSelectTab('itinerary')}
              onInspectPhoto={setLightboxPlace}
              onAddPlaceToDay={handleAddPlaceToDay}
            />
          </div>
        )}

        {activeTab === 'saved' && (
          <div key="saved" className="animate-panel-enter">
            <SavedItineraries
              savedList={savedItineraries}
              language={settings.language}
              onLoadItinerary={handleLoadSavedItinerary}
              onDeleteItinerary={handleDeleteSavedItinerary}
              onCreateNew={() => handleSelectTab('builder')}
            />
          </div>
        )}

        {activeTab === 'settings' && (
          <div key="settings" className="animate-panel-enter">
            <SettingsView settings={settings} onChangeSettings={setSettings} />
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 print:hidden">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>{copy.footerTagline}</p>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => handleSelectTab('home')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              {copy.tabs.home}
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('builder')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              {copy.tabs.builder}
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('itinerary')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              {copy.tabs.itinerary}
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('explore')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              {copy.tabs.explore}
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('saved')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              {copy.tabs.saved}
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('settings')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              {copy.tabs.settings}
            </button>
          </div>
        </div>
      </footer>

      <PhotoLightbox
        place={lightboxPlace}
        allPlaces={TERCEIRA_PLACES}
        includedDayNumber={lightboxIncludedDay}
        activeDayNumber={activeDayNumberForQuickAdd}
        totalDays={itinerary ? itinerary.days.length : 1}
        hasActiveItinerary={itinerary !== null}
        language={settings.language}
        onClose={() => setLightboxPlace(null)}
        onSelectPlace={setLightboxPlace}
        onChangeTargetDay={setQuickAddDayNumber}
        onAddPlaceToDay={handleAddPlaceToDay}
      />

      {showScrollTop && (
        <button
          type="button"
          data-testid="scroll-to-top-btn"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label={settings.language === 'en' ? 'Back to top' : 'Voltar ao topo'}
          className="fixed bottom-5 left-4 sm:bottom-6 sm:left-6 z-30 inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-full bg-white/95 dark:bg-slate-900/95 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 shadow-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer print:hidden"
        >
          <ArrowUp className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
          <span>{settings.language === 'en' ? 'Top' : 'Topo'}</span>
        </button>
      )}

      <QuickJumpModal
        open={quickJumpOpen}
        itinerary={itinerary}
        language={settings.language}
        onClose={() => setQuickJumpOpen(false)}
        onSelectTarget={handleQuickJumpTarget}
      />

      <SupportAgentDrawer
        appContext={supportContext}
        onExecuteAction={handleExecuteSupportAction}
      />
    </div>
  );
}
