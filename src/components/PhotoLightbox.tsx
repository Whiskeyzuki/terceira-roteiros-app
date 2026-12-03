import { useEffect } from 'react';
import {
  Accessibility,
  AlertTriangle,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Euro,
  ExternalLink,
  MapPin,
  Navigation,
  Plus,
  X,
} from 'lucide-react';
import { isPlaceTemporarilyClosed } from '../data/terceiraPlaces';
import {
  getLocalizedTerceiraPlace,
  getMobilityLevelLabel,
  getPlaceTypeSingularLabel,
  getSlotLabel,
  getZoneLabel,
} from '../data/terceiraPlacesEn';
import { TerceiraPlace } from '../types/terceira';
import {
  buildGoogleMapsDirectionsToPlaceUrl,
  buildGoogleMapsPlaceSearchUrl,
} from '../utils/cartoMaps';
import { formatCurrencyEur, UI_TEXT } from '../utils/i18n';
import { AppLanguage } from '../utils/settings';
import { PlaceImage } from './PlaceImage';

interface PhotoLightboxProps {
  place: TerceiraPlace | null;
  allPlaces: TerceiraPlace[];
  includedDayNumber: number | null;
  activeDayNumber: number;
  totalDays?: number;
  hasActiveItinerary: boolean;
  language: AppLanguage;
  onClose: () => void;
  onSelectPlace: (place: TerceiraPlace) => void;
  onChangeTargetDay?: (dayNumber: number) => void;
  onAddPlaceToDay?: (place: TerceiraPlace, dayNumber: number) => void;
}

export function PhotoLightbox({
  place,
  allPlaces,
  includedDayNumber,
  activeDayNumber,
  totalDays = 1,
  hasActiveItinerary,
  language,
  onClose,
  onSelectPlace,
  onChangeTargetDay,
  onAddPlaceToDay,
}: PhotoLightboxProps) {
  useEffect(() => {
    if (!place) return;
    const currentIndex = allPlaces.findIndex((p) => p.id === place.id);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && allPlaces.length > 1) {
        const nextIdx = (currentIndex + 1) % allPlaces.length;
        onSelectPlace(allPlaces[nextIdx]);
      } else if (e.key === 'ArrowLeft' && allPlaces.length > 1) {
        const prevIdx = (currentIndex - 1 + allPlaces.length) % allPlaces.length;
        onSelectPlace(allPlaces[prevIdx]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [place, allPlaces, onClose, onSelectPlace]);

  if (!place) return null;

  const copy = UI_TEXT[language].lightbox;
  const localizedPlace = getLocalizedTerceiraPlace(place, language);
  const isClosed = isPlaceTemporarilyClosed(place);
  const currentIndex = allPlaces.findIndex((p) => p.id === place.id);
  const prevPlace =
    allPlaces.length > 1
      ? allPlaces[(currentIndex - 1 + allPlaces.length) % allPlaces.length]
      : null;
  const nextPlace =
    allPlaces.length > 1 ? allPlaces[(currentIndex + 1) % allPlaces.length] : null;
  const prevName = prevPlace ? getLocalizedTerceiraPlace(prevPlace, language).name : '';
  const nextName = nextPlace ? getLocalizedTerceiraPlace(nextPlace, language).name : '';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbox-place-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl max-h-[90vh] lg:h-[min(86vh,720px)] bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 grid grid-cols-1 lg:grid-cols-12"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top-right close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label={copy.closeAria}
          className="absolute top-3 right-3 z-20 p-2 rounded-lg bg-slate-900/80 dark:bg-slate-800 text-white hover:bg-slate-900 dark:hover:bg-slate-700 border border-white/15 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left: Full uncropped high-resolution photograph */}
        <div className="lg:col-span-7 bg-slate-950 relative flex items-center justify-center min-h-[240px] sm:min-h-[340px] lg:h-full p-2 sm:p-4 overflow-hidden">
          <PlaceImage
            src={localizedPlace.image}
            alt={localizedPlace.imageAlt}
            title={localizedPlace.name}
            language={language}
            className="w-full h-full max-h-[48vh] lg:max-h-[78vh] object-contain"
          />

          {prevPlace && nextPlace && (
            <div className="absolute inset-x-3 bottom-3 flex items-center justify-between pointer-events-none">
              <button
                type="button"
                onClick={() => onSelectPlace(prevPlace)}
                aria-label={`${copy.previous}: ${prevName}`}
                className="pointer-events-auto inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-900 text-white text-xs font-medium border border-white/15 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                <span>{copy.previous}</span>
              </button>

              <span className="px-2.5 py-1 rounded-md bg-slate-900/75 text-white text-xs font-mono tabular-nums">
                {currentIndex + 1} / {allPlaces.length}
              </span>

              <button
                type="button"
                onClick={() => onSelectPlace(nextPlace)}
                aria-label={`${copy.next}: ${nextName}`}
                className="pointer-events-auto inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-900 text-white text-xs font-medium border border-white/15 transition-colors cursor-pointer"
              >
                <span>{copy.next}</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* Right: Editorial details & photo tip */}
        <div className="lg:col-span-5 min-h-0 h-full p-6 sm:p-7 overflow-y-auto flex flex-col justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400 mb-2">
              {getZoneLabel(localizedPlace.zone, language)} ·{' '}
              {getPlaceTypeSingularLabel(
                localizedPlace.placeType,
                language,
                localizedPlace.category
              )}
            </p>
            <h2
              id="lightbox-place-title"
              className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50 tracking-tight"
            >
              {localizedPlace.name}
            </h2>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600 dark:text-slate-300 pb-4 border-b border-slate-200 dark:border-slate-800">
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                <Euro className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                {localizedPlace.estimatedCostEur === 0
                  ? formatCurrencyEur(0, language)
                  : `~${formatCurrencyEur(localizedPlace.estimatedCostEur, language)}`}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                {copy.suggestedHours(localizedPlace.durationHours)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                {copy.bestTime(getSlotLabel(localizedPlace.bestTimeOfDay, language))}
              </span>
            </div>

            <p className="mt-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {localizedPlace.description}
            </p>

            {isClosed && (
              <div
                data-testid="lightbox-closed-banner"
                className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 leading-relaxed"
              >
                <AlertTriangle
                  className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold">{copy.closedBanner}</p>
                  {localizedPlace.closureNote && (
                    <p className="mt-0.5 text-[11px]">{localizedPlace.closureNote}</p>
                  )}
                </div>
              </div>
            )}

            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                  <span>{copy.photoTip}</span>
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {localizedPlace.photoTip}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {copy.practicalNote} · {localizedPlace.costNote}
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {localizedPlace.practicalTip}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5">
                  <Accessibility
                    className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400"
                    aria-hidden="true"
                  />
                  <span>
                    {copy.accessibilityTitle(
                      getMobilityLevelLabel(localizedPlace.accessibility.mobilityLevel, language)
                    )}
                  </span>
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {localizedPlace.accessibility.accessibilityNote}
                </p>
                <p className="mt-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                  {[
                    localizedPlace.accessibility.carAccessToView ? copy.carAccessToView : null,
                    localizedPlace.accessibility.stepFreeAccess ? copy.stepFree : null,
                    localizedPlace.accessibility.hasNearbyRestrooms ? copy.nearbyWc : copy.noWc,
                    localizedPlace.accessibility.hasSeatingOrShade ? copy.seatingShade : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {localizedPlace.accessibility.healthCaution && (
                  <p className="mt-2 flex items-start gap-1.5 text-[11px] text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-lg px-2.5 py-2 leading-snug">
                    <AlertTriangle
                      className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{localizedPlace.accessibility.healthCaution}</span>
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  <strong className="font-semibold text-slate-700 dark:text-slate-300">
                    {copy.photoSource}
                  </strong>{' '}
                  {localizedPlace.imageAttribution.author} ·{' '}
                  <a
                    href={localizedPlace.imageAttribution.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    {localizedPlace.imageAttribution.sourceName}
                  </a>{' '}
                  ·{' '}
                  {localizedPlace.imageAttribution.licenseUrl ? (
                    <a
                      href={localizedPlace.imageAttribution.licenseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-700 dark:text-slate-300 hover:underline"
                    >
                      {localizedPlace.imageAttribution.license}
                    </a>
                  ) : (
                    <span>{localizedPlace.imageAttribution.license}</span>
                  )}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href={buildGoogleMapsDirectionsToPlaceUrl(
                      localizedPlace.name,
                      localizedPlace.coordinates
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-lg transition-colors"
                  >
                    <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{copy.directionsGmaps}</span>
                  </a>
                  <a
                    href={buildGoogleMapsPlaceSearchUrl(
                      localizedPlace.name,
                      localizedPlace.coordinates
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 hover:underline"
                  >
                    <span>{copy.viewOnMaps}</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </div>

          {onAddPlaceToDay && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
              {includedDayNumber ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <Check className="w-4 h-4" aria-hidden="true" />
                  {copy.includedInDay(includedDayNumber)}
                </span>
              ) : (
                <>
                  {hasActiveItinerary && totalDays > 1 && onChangeTargetDay && (
                    <select
                      value={activeDayNumber}
                      onChange={(e) => onChangeTargetDay(Number(e.target.value))}
                      data-testid="lightbox-target-day-select"
                      aria-label={
                        language === 'en'
                          ? 'Target day for this place'
                          : 'Dia de destino para este local'
                      }
                      className="px-2.5 py-2.5 text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 shrink-0 focus:outline-2 focus:outline-blue-700"
                    >
                      {Array.from({ length: totalDays }, (_, i) => i + 1).map((dayNum) => (
                        <option key={dayNum} value={dayNum}>
                          {UI_TEXT[language].maps.dayLabel(dayNum)}
                        </option>
                      ))}
                    </select>
                  )}

                  {isClosed ? (
                    <button
                      type="button"
                      data-testid="lightbox-add-closed-warning"
                      onClick={() => onAddPlaceToDay(place, activeDayNumber)}
                      className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-amber-950 dark:text-amber-100 bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/80 dark:hover:bg-amber-900/80 border-2 border-amber-500 dark:border-amber-600 rounded-lg transition-colors cursor-pointer"
                    >
                      <AlertTriangle
                        className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{copy.addClosedWithWarning(activeDayNumber, hasActiveItinerary)}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onAddPlaceToDay(place, activeDayNumber)}
                      className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {hasActiveItinerary ? copy.addToDay(activeDayNumber) : copy.startWithPlace}
                      </span>
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
