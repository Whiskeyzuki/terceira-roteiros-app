import { useMemo, useState, type ComponentType } from 'react';
import {
  Accessibility,
  AlertTriangle,
  ArrowLeft,
  Binoculars,
  Castle,
  Check,
  Church,
  Compass,
  Flame,
  Landmark,
  LayoutGrid,
  MapPin,
  Maximize2,
  Plus,
  Search,
  Trees,
  Waves,
} from 'lucide-react';
import {
  ISLAND_ZONES,
  isPlaceTemporarilyClosed,
  PLACE_TYPE_ORDER,
  TERCEIRA_PLACES,
} from '../data/terceiraPlaces';
import {
  getLocalizedTerceiraPlace,
  getMobilityLevelLabel,
  getPlaceTypeDescription,
  getPlaceTypeLabel,
  getPlaceTypeSingularLabel,
  getSlotLabel,
  getZoneLabel,
} from '../data/terceiraPlacesEn';
import {
  AccessibilityNeed,
  GeneratedItinerary,
  IslandZone,
  PlaceType,
  TerceiraPlace,
} from '../types/terceira';
import { formatCurrencyEur, UI_TEXT } from '../utils/i18n';
import { getPlaceCompatibility } from '../utils/itineraryEngine';
import { AppLanguage, AppTheme } from '../utils/settings';
import { ExploreCartoMap } from './ExploreCartoMap';
import { PlaceImage } from './PlaceImage';

type AccessibilityFilterMode =
  | 'all'
  | 'profile'
  | 'step_free'
  | 'car_access'
  | 'restrooms'
  | 'open_air';

interface ExploreGalleryProps {
  itinerary: GeneratedItinerary | null;
  activeDayNumber: number;
  accessibilityNeeds: AccessibilityNeed[];
  cartoApiKey: string;
  language: AppLanguage;
  theme: AppTheme;
  syncMapWithTheme: boolean;
  selectedPlaceType?: PlaceType | 'all';
  viewMode?: 'grid' | 'map';
  onSelectPlaceType?: (placeType: PlaceType | 'all') => void;
  onChangeViewMode?: (mode: 'grid' | 'map') => void;
  onChangeTargetDay?: (dayNumber: number) => void;
  onBackToItinerary?: () => void;
  onInspectPhoto: (place: TerceiraPlace) => void;
  onAddPlaceToDay: (place: TerceiraPlace, dayNumber: number) => void;
}

const PLACE_TYPE_ICONS: Record<PlaceType, ComponentType<{ className?: string }>> = {
  museums: Landmark,
  viewpoints: Binoculars,
  castles_forts: Castle,
  caves_volcanoes: Flame,
  pools_beaches: Waves,
  gardens_lagoons: Trees,
  monuments_heritage: Church,
  trails_lighthouses: Compass,
};

export function ExploreGallery({
  itinerary,
  activeDayNumber,
  accessibilityNeeds,
  cartoApiKey,
  language,
  theme,
  syncMapWithTheme,
  selectedPlaceType: controlledPlaceType,
  viewMode: controlledViewMode,
  onSelectPlaceType,
  onChangeViewMode,
  onChangeTargetDay,
  onBackToItinerary,
  onInspectPhoto,
  onAddPlaceToDay,
}: ExploreGalleryProps) {
  const [internalPlaceType, setInternalPlaceType] = useState<PlaceType | 'all'>('all');
  const [selectedZone, setSelectedZone] = useState<IslandZone | 'all'>('all');
  const [accessibilityFilter, setAccessibilityFilter] =
    useState<AccessibilityFilterMode>('all');
  const [query, setQuery] = useState('');
  const [internalViewMode, setInternalViewMode] = useState<'grid' | 'map'>('grid');

  const selectedPlaceType = controlledPlaceType ?? internalPlaceType;
  const viewMode = controlledViewMode ?? internalViewMode;

  const setSelectedPlaceType = (next: PlaceType | 'all') => {
    setInternalPlaceType(next);
    onSelectPlaceType?.(next);
  };

  const setViewMode = (next: 'grid' | 'map') => {
    setInternalViewMode(next);
    onChangeViewMode?.(next);
  };

  const copy = UI_TEXT[language].explore;
  const photoLabel = UI_TEXT[language].hero.photoLabel;

  const baseFilteredPlaces = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TERCEIRA_PLACES.filter((place) => {
      const localized = getLocalizedTerceiraPlace(place, language);
      const matchesZone = selectedZone === 'all' || place.zone === selectedZone;
      const typeLabel = getPlaceTypeLabel(place.placeType, language, place.category).toLowerCase();
      const singularLabel = getPlaceTypeSingularLabel(
        place.placeType,
        language,
        place.category
      ).toLowerCase();
      const matchesQuery =
        q.length === 0 ||
        localized.name.toLowerCase().includes(q) ||
        localized.shortSummary.toLowerCase().includes(q) ||
        place.name.toLowerCase().includes(q) ||
        getZoneLabel(place.zone, language).toLowerCase().includes(q) ||
        typeLabel.includes(q) ||
        singularLabel.includes(q);
      const acc = place.accessibility;
      let matchesAccess = true;
      if (accessibilityFilter === 'profile' && accessibilityNeeds.length > 0) {
        matchesAccess = getPlaceCompatibility(place, accessibilityNeeds, language).compatible;
      } else if (accessibilityFilter === 'step_free') {
        matchesAccess = acc.stepFreeAccess && !acc.hasStairsOrSteepSlope;
      } else if (accessibilityFilter === 'car_access') {
        matchesAccess = acc.carAccessToView;
      } else if (accessibilityFilter === 'restrooms') {
        matchesAccess = acc.hasNearbyRestrooms;
      } else if (accessibilityFilter === 'open_air') {
        matchesAccess = !acc.enclosedSpace && !acc.sulfurOrHumidity;
      }
      return matchesZone && matchesQuery && matchesAccess;
    });
  }, [selectedZone, query, accessibilityFilter, accessibilityNeeds, language]);

  const countsByType = useMemo(() => {
    const counts: Record<PlaceType, number> = {
      museums: 0,
      viewpoints: 0,
      castles_forts: 0,
      caves_volcanoes: 0,
      pools_beaches: 0,
      gardens_lagoons: 0,
      monuments_heritage: 0,
      trails_lighthouses: 0,
    };
    for (const place of baseFilteredPlaces) {
      counts[place.placeType] = (counts[place.placeType] ?? 0) + 1;
    }
    return counts;
  }, [baseFilteredPlaces]);

  const filteredPlaces = useMemo(() => {
    if (selectedPlaceType === 'all') return baseFilteredPlaces;
    return baseFilteredPlaces.filter((place) => place.placeType === selectedPlaceType);
  }, [baseFilteredPlaces, selectedPlaceType]);

  const groupedSections = useMemo(() => {
    const typesToShow =
      selectedPlaceType === 'all' ? PLACE_TYPE_ORDER : [selectedPlaceType];
    return typesToShow
      .map((type) => ({
        type,
        label: getPlaceTypeLabel(type, language),
        description: getPlaceTypeDescription(type, language),
        places: filteredPlaces.filter((p) => p.placeType === type),
      }))
      .filter((group) => group.places.length > 0);
  }, [filteredPlaces, selectedPlaceType, language]);

  const placeDayAssignments = useMemo(() => {
    const assignments: Record<string, number> = {};
    if (!itinerary) return assignments;
    for (const day of itinerary.days) {
      for (const stop of day.stops) {
        assignments[stop.place.id] = day.dayNumber;
      }
    }
    return assignments;
  }, [itinerary]);

  const resetFilters = () => {
    setSelectedPlaceType('all');
    setSelectedZone('all');
    setAccessibilityFilter('all');
    setQuery('');
  };

  const renderPlaceCard = (place: TerceiraPlace) => {
    const localized = getLocalizedTerceiraPlace(place, language);
    const dayAssigned = placeDayAssignments[place.id] ?? null;
    const isClosed = isPlaceTemporarilyClosed(place);

    return (
      <article
        key={place.id}
        data-testid={`explore-card-${place.id}`}
        className={`bg-white dark:bg-slate-900 border rounded-2xl overflow-hidden flex flex-col justify-between transition-shadow duration-150 hover:shadow-md ${
          isClosed
            ? 'border-amber-300 dark:border-amber-800/80'
            : 'border-slate-200 dark:border-slate-800'
        }`}
      >
        <div>
          <div className="relative overflow-hidden bg-slate-100 dark:bg-slate-800 group aspect-[4/3]">
            <button
              type="button"
              onClick={() => onInspectPhoto(place)}
              aria-label={`${copy.viewPhoto}: ${localized.name}`}
              className="w-full h-full block cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-700"
            >
              <PlaceImage
                src={localized.image}
                alt={localized.imageAlt}
                title={localized.name}
                language={language}
                className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
                  isClosed ? 'opacity-75 grayscale-[25%]' : ''
                }`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/10 to-transparent opacity-80 group-hover:opacity-95 transition-opacity" />
              {isClosed && (
                <span
                  data-testid={`closed-badge-${place.id}`}
                  className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-950/90 text-amber-100 text-xs font-semibold border border-amber-400/40 shadow-sm"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                  <span>{copy.closedBadge}</span>
                </span>
              )}
              <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900/75 text-white text-xs font-medium border border-white/20">
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{copy.viewPhoto}</span>
              </span>
            </button>
          </div>

          <div className="p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {getZoneLabel(localized.zone, language)} ·{' '}
              <span className="font-medium text-blue-700 dark:text-blue-400">
                {getPlaceTypeSingularLabel(localized.placeType, language, localized.category)}
              </span>{' '}
              ·{' '}
              {isClosed ? (
                <span className="font-medium text-amber-700 dark:text-amber-400">
                  {copy.closedBadge}
                </span>
              ) : (
                <span className="font-mono tabular-nums">
                  {formatCurrencyEur(localized.estimatedCostEur, language)}
                </span>
              )}
            </p>
            <h3 className="mt-1.5 font-display text-lg font-bold text-slate-900 dark:text-slate-50">
              <button
                type="button"
                onClick={() => onInspectPhoto(place)}
                className="text-left hover:text-blue-700 dark:hover:text-blue-400 transition-colors cursor-pointer"
              >
                {localized.name}
              </button>
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {localized.shortSummary}
            </p>
            {isClosed && (
              <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 px-3 py-2 text-xs text-amber-900 dark:text-amber-200 leading-snug">
                <AlertTriangle
                  className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{localized.closureNote ?? copy.closedBadge}</span>
              </div>
            )}
            <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-400 inline-flex items-center gap-1.5">
              <Accessibility
                className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0"
                aria-hidden="true"
              />
              <span>
                <strong className="font-medium text-slate-800 dark:text-slate-200">
                  {getMobilityLevelLabel(localized.accessibility.mobilityLevel, language)}
                </strong>
                {localized.accessibility.hasNearbyRestrooms
                  ? ` · ${UI_TEXT[language].itinerary.nearbyWc}`
                  : ''}
                {localized.accessibility.carAccessToView
                  ? ` · ${UI_TEXT[language].itinerary.carAccess}`
                  : ''}
              </span>
            </p>
            <p className="mt-2 text-[11px] text-slate-400 dark:text-slate-500 truncate">
              {photoLabel}:{' '}
              <a
                href={localized.imageAttribution.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-slate-700 dark:hover:text-slate-300 underline decoration-slate-200 dark:decoration-slate-700"
              >
                {localized.imageAttribution.author} · {localized.imageAttribution.sourceName} (
                {localized.imageAttribution.license})
              </a>
            </p>
          </div>
        </div>

        <div className="px-5 pb-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            ~{localized.durationHours} h · {getSlotLabel(localized.bestTimeOfDay, language)}
          </span>

          {dayAssigned ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              {copy.inDay(dayAssigned)}
            </span>
          ) : isClosed ? (
            <button
              type="button"
              data-testid={`closed-status-label-${place.id}`}
              onClick={() => onAddPlaceToDay(place, activeDayNumber)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-amber-950 dark:text-amber-100 bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/80 dark:hover:bg-amber-900/80 border border-amber-400 dark:border-amber-600 rounded-lg transition-colors cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300 shrink-0" aria-hidden="true" />
              <span>{copy.addClosedWithWarning}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onAddPlaceToDay(place, activeDayNumber)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {itinerary ? copy.addToDay(activeDayNumber) : copy.startItinerary}
              </span>
            </button>
          )}
        </div>
      </article>
    );
  };

  return (
    <section
      aria-labelledby="explore-heading"
      className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-16"
    >
      <div className="pb-6 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400 mb-1">
            {copy.kicker}
          </p>
          <h1
            id="explore-heading"
            className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-slate-50 tracking-tight"
          >
            {copy.heading}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
            {copy.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {itinerary && onBackToItinerary && (
            <button
              type="button"
              data-testid="explore-back-to-itinerary"
              onClick={onBackToItinerary}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-950/90 border border-blue-200 dark:border-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{language === 'en' ? 'Back to itinerary' : 'Voltar ao roteiro'}</span>
            </button>
          )}

          <div
            role="group"
            aria-label={language === 'en' ? 'View mode' : 'Modo de visualização'}
            className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg"
          >
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-slate-900 dark:bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{copy.viewPhotos}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              aria-pressed={viewMode === 'map'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                viewMode === 'map'
                  ? 'bg-blue-700 dark:bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{copy.viewMap}</span>
            </button>
          </div>

          {itinerary && itinerary.days.length > 1 && onChangeTargetDay && (
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              <span className="font-medium whitespace-nowrap">
                {language === 'en' ? 'Add to:' : 'Adicionar ao:'}
              </span>
              <select
                value={activeDayNumber}
                onChange={(e) => onChangeTargetDay(Number(e.target.value))}
                data-testid="explore-target-day-select"
                aria-label={language === 'en' ? 'Target itinerary day' : 'Dia de destino no roteiro'}
                className="px-2.5 py-1.5 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-2 focus:outline-blue-700"
              >
                {itinerary.days.map((d) => (
                  <option key={d.dayNumber} value={d.dayNumber}>
                    {UI_TEXT[language].maps.dayLabel(d.dayNumber)}
                  </option>
                ))}
              </select>
            </label>
          )}

          <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
            {copy.visibleCount(filteredPlaces.length, TERCEIRA_PLACES.length)}
          </p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="mt-6 flex flex-col gap-4">
        <div
          role="group"
          aria-label={language === 'en' ? 'Place categories' : 'Categorias de locais'}
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            onClick={() => setSelectedPlaceType('all')}
            aria-pressed={selectedPlaceType === 'all'}
            data-testid="place-type-tab-all"
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedPlaceType === 'all'
                ? 'bg-slate-900 dark:bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <span>{copy.allCategories}</span>
            <span className="font-mono text-[11px] opacity-75 tabular-nums">
              {baseFilteredPlaces.length}
            </span>
          </button>

          {PLACE_TYPE_ORDER.map((type) => {
            const active = selectedPlaceType === type;
            const Icon = PLACE_TYPE_ICONS[type];
            const count = countsByType[type];
            return (
              <button
                key={type}
                type="button"
                onClick={() => setSelectedPlaceType(type)}
                aria-pressed={active}
                data-testid={`place-type-tab-${type}`}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 dark:bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{getPlaceTypeLabel(type, language)}</span>
                <span className="font-mono text-[11px] opacity-75 tabular-nums">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-5 relative">
            <label htmlFor="explore-search" className="sr-only">
              {copy.searchPlaceholder}
            </label>
            <Search
              className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="explore-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={copy.searchPlaceholder}
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-2 focus:outline-blue-700"
            />
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="zone-filter" className="sr-only">
              {copy.allZones}
            </label>
            <select
              id="zone-filter"
              value={selectedZone}
              onChange={(e) => setSelectedZone(e.target.value as IslandZone | 'all')}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-2 focus:outline-blue-700"
            >
              <option value="all">{copy.allZones}</option>
              {ISLAND_ZONES.map((zone) => (
                <option key={zone} value={zone}>
                  {getZoneLabel(zone, language)}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-4">
            <label htmlFor="accessibility-filter" className="sr-only">
              {copy.allAccessLevels}
            </label>
            <select
              id="accessibility-filter"
              value={accessibilityFilter}
              onChange={(e) =>
                setAccessibilityFilter(e.target.value as AccessibilityFilterMode)
              }
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-2 focus:outline-blue-700"
            >
              <option value="all">{copy.allAccessLevels}</option>
              {accessibilityNeeds.length > 0 && (
                <option value="profile">
                  {copy.compatibleWithProfile(accessibilityNeeds.length)}
                </option>
              )}
              <option value="step_free">{copy.filterStepFree}</option>
              <option value="car_access">{copy.filterCarAccess}</option>
              <option value="restrooms">{copy.filterRestrooms}</option>
              <option value="open_air">{copy.filterOpenAir}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Empty Filter State */}
      {filteredPlaces.length === 0 ? (
        <div className="mt-10 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
          <p className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
            {copy.emptyTitle}
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{copy.emptyHint}</p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors cursor-pointer"
          >
            {copy.clearFilters}
          </button>
        </div>
      ) : viewMode === 'map' ? (
        <ExploreCartoMap
          places={filteredPlaces}
          placeDayAssignments={placeDayAssignments}
          activeDayNumber={activeDayNumber}
          hasActiveItinerary={Boolean(itinerary)}
          cartoApiKey={cartoApiKey}
          language={language}
          theme={theme}
          syncMapWithTheme={syncMapWithTheme}
          onInspectPhoto={onInspectPhoto}
          onAddPlaceToDay={onAddPlaceToDay}
        />
      ) : (
        /* Properly Divided Sections by PlaceType (Museums, Viewpoints, Castles, etc.) */
        <div className="mt-8 space-y-12">
          {groupedSections.map((group) => {
            const Icon = PLACE_TYPE_ICONS[group.type];
            const placesLabel =
              language === 'en'
                ? group.places.length === 1
                  ? '1 place'
                  : `${group.places.length} places`
                : group.places.length === 1
                  ? '1 local'
                  : `${group.places.length} locais`;
            return (
              <section
                key={group.type}
                aria-labelledby={`group-heading-${group.type}`}
                data-testid={`explore-group-${group.type}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1.5 pb-3.5 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <h2
                      id={`group-heading-${group.type}`}
                      className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-50 inline-flex items-center gap-2.5"
                    >
                      <Icon
                        className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{group.label}</span>
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      {group.description}
                    </p>
                  </div>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                    {placesLabel}
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {group.places.map((place) => renderPlaceCard(place))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </section>
  );
}
