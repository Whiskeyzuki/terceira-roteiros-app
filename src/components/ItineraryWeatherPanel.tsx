import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Check,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSun,
  Compass,
  ExternalLink,
  Mountain,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sun,
  Sunrise,
  Sunset,
  Umbrella,
  Wind,
} from 'lucide-react';
import { isPlaceTemporarilyClosed } from '../data/terceiraPlaces';
import { getLocalizedTerceiraPlace, getZoneLabel } from '../data/terceiraPlacesEn';
import {
  GeneratedItinerary,
  ItineraryDay,
  TerceiraPlace,
} from '../types/terceira';
import { formatCurrencyEur, UI_TEXT } from '../utils/i18n';
import {
  buildBatchRainPlanBUpdates,
  buildCustomizedPlanBDay,
  buildRainyDayPlanBPreview,
  getPlaceRainSuitability,
  isHighAltitudeFogSensitive,
} from '../utils/itineraryEngine';
import { AppLanguage } from '../utils/settings';
import {
  addDaysToIsoDate,
  createSimulatedRainyDayForecast,
  formatShortForecastDate,
  getTodayAzoresIsoDate,
  getWeatherConditionLabel,
  IPMA_TERCEIRA_FORECAST_PAGE,
  TERCEIRA_SPOTAZORES_CAMS,
  TerceiraWeatherPayload,
  WeatherConditionKind,
  WeatherDayForecast,
} from '../utils/weather';
import { PlaceImage } from './PlaceImage';

function WeatherConditionIcon({
  condition,
  className = 'w-4 h-4',
}: {
  condition: WeatherConditionKind;
  className?: string;
}) {
  switch (condition) {
    case 'clear':
      return <Sun className={className} aria-hidden="true" />;
    case 'partly_cloudy':
      return <CloudSun className={className} aria-hidden="true" />;
    case 'cloudy':
      return <Cloud className={className} aria-hidden="true" />;
    case 'fog':
      return <CloudFog className={className} aria-hidden="true" />;
    case 'drizzle':
      return <CloudDrizzle className={className} aria-hidden="true" />;
    case 'rain':
      return <CloudRain className={className} aria-hidden="true" />;
    case 'storm':
      return <CloudLightning className={className} aria-hidden="true" />;
  }
}

interface ItineraryWeatherBarProps {
  itinerary?: GeneratedItinerary | null;
  weather: TerceiraWeatherPayload | null;
  loading: boolean;
  error: boolean;
  simulatedRain: boolean;
  planBBackups?: Record<number, ItineraryDay>;
  language: AppLanguage;
  onRefresh: () => void;
  onToggleSimulateRain: () => void;
  onApplyBatchPlanB?: (
    updatedDays: ItineraryDay[],
    backups: Record<number, ItineraryDay>
  ) => void;
  onRestoreAllPlanB?: () => void;
}

export function ItineraryWeatherBar({
  itinerary = null,
  weather,
  loading,
  error,
  simulatedRain,
  planBBackups = {},
  language,
  onRefresh,
  onToggleSimulateRain,
  onApplyBatchPlanB,
  onRestoreAllPlanB,
}: ItineraryWeatherBarProps) {
  const copy = UI_TEXT[language].itinerary.weather;

  const batchSummary = useMemo(() => {
    if (!itinerary) {
      return {
        riskDaysCount: 0,
        activeBackupCount: 0,
        updatedDays: [] as ItineraryDay[],
        originalDayBackups: {} as Record<number, ItineraryDay>,
        totalReplacements: 0,
      };
    }

    const startDate = itinerary.preferences.startDate ?? getTodayAzoresIsoDate();
    const dayConditions: Record<number, { isRainy: boolean; mountainFogRisk: boolean }> = {};
    let riskDaysCount = 0;

    for (const day of itinerary.days) {
      const targetIso = addDaysToIsoDate(startDate, day.dayNumber - 1);
      const rawForecast = weather?.daily.find((d) => d.date === targetIso);
      const effectiveForecast = simulatedRain
        ? createSimulatedRainyDayForecast(rawForecast, targetIso)
        : rawForecast;

      const isRainy = Boolean(effectiveForecast?.isRainy);
      const hasMountainStops = day.stops.some((s) => isHighAltitudeFogSensitive(s.place));
      const mountainFogRisk = Boolean(
        effectiveForecast?.mountainFogRisk && hasMountainStops
      );

      if (isRainy || mountainFogRisk) {
        riskDaysCount++;
        if (!planBBackups[day.dayNumber]) {
          dayConditions[day.dayNumber] = { isRainy, mountainFogRisk };
        }
      }
    }

    const batch = buildBatchRainPlanBUpdates(itinerary, dayConditions);
    const activeBackupCount = Object.keys(planBBackups).length;

    return {
      riskDaysCount,
      activeBackupCount,
      updatedDays: batch.updatedDays,
      originalDayBackups: batch.originalDayBackups,
      totalReplacements: batch.totalReplacements,
    };
  }, [itinerary, weather, simulatedRain, planBBackups]);

  return (
    <div
      data-testid="itinerary-weather-bar"
      className="mt-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-800/60 px-4 py-3 text-xs text-slate-700 dark:text-slate-200 print:hidden space-y-2.5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-50">
            <CloudSun
              className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0"
              aria-hidden="true"
            />
            <span>{copy.sectionTitle}</span>
          </span>

          {loading && !weather ? (
            <span className="text-slate-500 dark:text-slate-400">{copy.loading}</span>
          ) : weather ? (
            <>
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-slate-800 dark:text-slate-100">
                <WeatherConditionIcon
                  condition={weather.current.condition}
                  className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400"
                />
                <span>
                  {copy.nowLabel} {weather.current.temperatureC}°C ·{' '}
                  {getWeatherConditionLabel(weather.current.condition, language)} ·{' '}
                  {copy.windMax(weather.current.windSpeedKmh)}
                </span>
              </span>

              <span
                className={`inline-flex items-center gap-1 font-medium ${
                  weather.mountainCurrent.fogRisk
                    ? 'text-amber-800 dark:text-amber-300'
                    : 'text-emerald-800 dark:text-emerald-300'
                }`}
              >
                <Mountain className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {weather.mountainCurrent.fogRisk
                    ? copy.mountainFogNow
                    : copy.mountainClearNow}{' '}
                  ({weather.mountainCurrent.cloudCover}%)
                </span>
              </span>
            </>
          ) : error ? (
            <span className="text-slate-500 dark:text-slate-400">{copy.unavailable}</span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="simulate-rain-toggle"
            aria-pressed={simulatedRain}
            onClick={onToggleSimulateRain}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium border transition-colors whitespace-nowrap cursor-pointer ${
              simulatedRain
                ? 'bg-blue-700 dark:bg-blue-600 text-white border-blue-700 dark:border-blue-500'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Umbrella className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{simulatedRain ? copy.simulateRainOff : copy.simulateRainOn}</span>
          </button>

          <a
            href="https://www.spotazores.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-medium bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <span>{copy.spotAzoresLink}</span>
            <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label={copy.refreshBtn}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-medium bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{loading ? copy.refreshingBtn : copy.refreshBtn}</span>
          </button>
        </div>
      </div>

      {/* Clear Top-Level Batch Plan B Action Strip */}
      {itinerary &&
        (batchSummary.riskDaysCount > 0 ||
          batchSummary.activeBackupCount > 0 ||
          !loading) && (
          <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 text-xs">
              {batchSummary.activeBackupCount > 0 ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-300">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {copy.planBAppliedBadge} ·{' '}
                    {batchSummary.activeBackupCount === 1
                      ? language === 'en'
                        ? '1 day protected'
                        : '1 dia protegido'
                      : language === 'en'
                        ? `${batchSummary.activeBackupCount} days protected`
                        : `${batchSummary.activeBackupCount} dias protegidos`}
                  </span>
                </span>
              ) : batchSummary.riskDaysCount > 0 ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-blue-800 dark:text-blue-300">
                  <CloudRain className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{copy.batchRainAlertTitle(batchSummary.riskDaysCount)}</span>
                </span>
              ) : (
                <span className="text-slate-500 dark:text-slate-400">
                  {copy.batchRainClearHint}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {batchSummary.updatedDays.length > 0 && onApplyBatchPlanB && (
                <button
                  type="button"
                  data-testid="batch-apply-planb-btn"
                  onClick={() =>
                    onApplyBatchPlanB(
                      batchSummary.updatedDays,
                      batchSummary.originalDayBackups
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {copy.batchApplyPlanBBtn(
                      batchSummary.updatedDays.length,
                      batchSummary.totalReplacements
                    )}
                  </span>
                </button>
              )}

              {batchSummary.activeBackupCount > 0 && onRestoreAllPlanB && (
                <button
                  type="button"
                  data-testid="batch-restore-planb-btn"
                  onClick={onRestoreAllPlanB}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-emerald-300 dark:border-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{copy.batchRestorePlanBBtn(batchSummary.activeBackupCount)}</span>
                </button>
              )}
            </div>
          </div>
        )}
    </div>
  );
}

interface DayWeatherControlRowProps {
  day: ItineraryDay;
  itinerary: GeneratedItinerary;
  targetDateIso: string;
  forecast: WeatherDayForecast | undefined;
  simulatedRain: boolean;
  hasPlanBBackup: boolean;
  isPreviewOpen: boolean;
  language: AppLanguage;
  onTogglePreview: () => void;
  onApplyPlanB: (updatedDay: ItineraryDay) => void;
  onRestoreOriginal: () => void;
}

export function DayWeatherControlRow({
  day,
  itinerary,
  targetDateIso,
  forecast,
  simulatedRain,
  hasPlanBBackup,
  isPreviewOpen,
  language,
  onTogglePreview,
  onApplyPlanB,
  onRestoreOriginal,
}: DayWeatherControlRowProps) {
  const copy = UI_TEXT[language].itinerary.weather;
  const commonCopy = UI_TEXT[language].itinerary;

  const effectiveForecast = simulatedRain
    ? createSimulatedRainyDayForecast(forecast, targetDateIso)
    : forecast;

  const hasMountainStops = day.stops.some((s) => isHighAltitudeFogSensitive(s.place));
  const showRainAlert = Boolean(effectiveForecast?.isRainy);
  const showFogAlert = Boolean(
    !showRainAlert && effectiveForecast?.mountainFogRisk && hasMountainStops
  );

  const previewOptions =
    showFogAlert && !showRainAlert
      ? { isRainy: false, mountainFogRisk: true }
      : { isRainy: true, mountainFogRisk: true };

  // Compute exposure count lightly so the button and summary always reflect exact swap count
  const quickExposureStats = useMemo(() => {
    const isRainMode = previewOptions.isRainy;
    const exposedStops = day.stops.filter((stop) => {
      if (isPlaceTemporarilyClosed(stop.place)) return true;
      if (isRainMode) return getPlaceRainSuitability(stop.place) === 'outdoor_exposed';
      return isHighAltitudeFogSensitive(stop.place);
    });
    return {
      exposedCount: exposedStops.length,
      isFogOnly: !isRainMode,
    };
  }, [day.stops, previewOptions.isRainy]);

  const preview = useMemo(
    () =>
      isPreviewOpen
        ? buildRainyDayPlanBPreview(itinerary, day.dayNumber, previewOptions)
        : null,
    [isPreviewOpen, itinerary, day.dayNumber, previewOptions.isRainy, previewOptions.mountainFogRisk]
  );

  // Per-stop customization state: maps stopId -> selected sheltered place (or null to keep original)
  const [selectedMap, setSelectedMap] = useState<Record<string, TerceiraPlace | null>>({});

  useEffect(() => {
    if (!preview) {
      setSelectedMap({});
      return;
    }
    const defaults: Record<string, TerceiraPlace | null> = {};
    for (const rep of preview.replacements) {
      defaults[rep.stopId] = rep.toPlace;
    }
    setSelectedMap(defaults);
  }, [preview, day.dayNumber, simulatedRain, isPreviewOpen]);

  const customizedDay = useMemo(() => {
    if (!preview) return null;
    return buildCustomizedPlanBDay(itinerary, day.dayNumber, selectedMap);
  }, [preview, itinerary, day.dayNumber, selectedMap]);

  const activeSwapCount = useMemo(
    () =>
      preview
        ? preview.replacements.filter((rep) => selectedMap[rep.stopId] !== null).length
        : 0,
    [preview, selectedMap]
  );

  const selectedIdsByOtherStops = (currentStopId: string) => {
    const ids = new Set<string>();
    for (const [sid, place] of Object.entries(selectedMap)) {
      if (sid !== currentStopId && place) {
        ids.add(place.id);
      }
    }
    return ids;
  };

  const dateLabel = formatShortForecastDate(targetDateIso, language);

  return (
    <div className="mt-3 space-y-3 print:hidden">
      <div
        data-testid={`day-weather-strip-${day.dayNumber}`}
        className={`rounded-xl border px-3.5 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-2.5 text-xs ${
          hasPlanBBackup
            ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100'
            : showRainAlert
              ? 'bg-blue-50/90 dark:bg-blue-950/50 border-blue-300 dark:border-blue-800 text-slate-800 dark:text-slate-100'
              : showFogAlert
                ? 'bg-amber-50/90 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-100'
                : 'bg-slate-50 dark:bg-slate-900/70 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
        }`}
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="font-mono font-semibold text-slate-800 dark:text-slate-100 capitalize">
            {dateLabel}
          </span>

          {effectiveForecast ? (
            <>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <WeatherConditionIcon
                  condition={effectiveForecast.condition}
                  className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0"
                />
                <span>{getWeatherConditionLabel(effectiveForecast.condition, language)}</span>
              </span>

              <span className="font-mono tabular-nums">
                {effectiveForecast.ipma && !simulatedRain
                  ? `${effectiveForecast.ipma.tMinC}–${effectiveForecast.ipma.tMaxC}°C`
                  : `${effectiveForecast.tempMinC}–${effectiveForecast.tempMaxC}°C`}
              </span>

              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                <Umbrella className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                <span>
                  {copy.rainProb(
                    effectiveForecast.ipma && !simulatedRain
                      ? effectiveForecast.ipma.precipitaProb
                      : effectiveForecast.precipitationProbability
                  )}
                </span>
              </span>

              {effectiveForecast.ipma && !simulatedRain && (
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  IPMA
                </span>
              )}

              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                <Wind className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                <span>{effectiveForecast.windSpeedMaxKmh} km/h</span>
              </span>

              {effectiveForecast.sunrise && effectiveForecast.sunset && (
                <span className="hidden lg:inline-flex items-center gap-2 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-0.5">
                    <Sunrise className="w-3.5 h-3.5" aria-hidden="true" />
                    {effectiveForecast.sunrise}
                  </span>
                  <span className="inline-flex items-center gap-0.5">
                    <Sunset className="w-3.5 h-3.5" aria-hidden="true" />
                    {effectiveForecast.sunset}
                  </span>
                </span>
              )}

              {(showRainAlert || showFogAlert) && !hasPlanBBackup && (
                <span
                  className={`font-medium ${
                    showFogAlert
                      ? 'text-amber-800 dark:text-amber-200'
                      : 'text-blue-800 dark:text-blue-200'
                  }`}
                >
                  · {copy.planBStatusSummary(quickExposureStats.exposedCount, quickExposureStats.isFogOnly)}
                </span>
              )}
            </>
          ) : (
            <span className="text-slate-500 dark:text-slate-400">{copy.forecastOutOfRange}</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {hasPlanBBackup ? (
            <>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-800 dark:text-emerald-300">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>{copy.planBAppliedBadge}</span>
              </span>
              <button
                type="button"
                data-testid={`restore-planb-day-${day.dayNumber}`}
                onClick={onRestoreOriginal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-emerald-300 dark:border-emerald-700 hover:bg-emerald-100 dark:hover:bg-emerald-950/60 transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{copy.restoreOriginalBtn}</span>
              </button>
            </>
          ) : (
            day.stops.length > 0 && (
              <button
                type="button"
                data-testid={`toggle-planb-day-${day.dayNumber}`}
                aria-expanded={isPreviewOpen}
                onClick={onTogglePreview}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  showRainAlert
                    ? 'bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white'
                    : showFogAlert
                      ? 'bg-amber-700 hover:bg-amber-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                <Umbrella className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {showFogAlert
                    ? copy.planBFogButton
                    : showRainAlert
                      ? copy.planBButtonCount(quickExposureStats.exposedCount)
                      : copy.planBButton}
                </span>
              </button>
            )
          )}
        </div>
      </div>

      {/* Visual Interactive Preview Card for Rain/Fog Plan B */}
      {isPreviewOpen && preview && !hasPlanBBackup && (
        <div
          data-testid={`planb-preview-day-${day.dayNumber}`}
          className="rounded-xl border-2 border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <h4 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                <Umbrella
                  className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  {preview.mode === 'fog'
                    ? copy.planBCardTitleFog(day.dayNumber)
                    : copy.planBCardTitle(day.dayNumber)}
                </span>
              </h4>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {copy.planBCardDesc}
              </p>
            </div>

            <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
              {copy.planBCostSummary(
                formatCurrencyEur(preview.originalDayCostEur, language),
                formatCurrencyEur(
                  customizedDay?.estimatedDayCostEur ?? preview.projectedDayCostEur,
                  language
                )
              )}
            </span>
          </div>

          {preview.replacements.length === 0 ? (
            <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-lg px-3 py-2.5">
              {preview.mode === 'fog' ? copy.planBNoChangesNeeded : copy.planBAllIndoor}
            </p>
          ) : (
            <ul className="space-y-3">
              {preview.replacements.map((rep) => {
                const selectedTarget =
                  selectedMap[rep.stopId] === undefined ? rep.toPlace : selectedMap[rep.stopId];
                const isSwapEnabled = selectedTarget !== null;
                const displayToPlace = selectedTarget ?? rep.toPlace;

                const fromLoc = getLocalizedTerceiraPlace(rep.fromPlace, language);
                const toLoc = getLocalizedTerceiraPlace(displayToPlace, language);
                const reasonLabel =
                  rep.reason === 'fog'
                    ? copy.reasonFog
                    : rep.reason === 'closed'
                      ? copy.reasonClosed
                      : copy.reasonRain;

                const usedElsewhere = selectedIdsByOtherStops(rep.stopId);
                const allCandidates = [rep.toPlace, ...rep.alternativeOptions].filter(
                  (opt, idx, arr) =>
                    arr.findIndex((x) => x.id === opt.id) === idx && !usedElsewhere.has(opt.id)
                );

                return (
                  <li
                    key={rep.stopId}
                    data-testid={`planb-row-${rep.stopId}`}
                    className={`rounded-xl border p-3 sm:p-3.5 text-xs transition-colors ${
                      isSwapEnabled
                        ? 'border-blue-200 dark:border-blue-800/80 bg-slate-50/90 dark:bg-slate-800/50'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 opacity-80'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70 dark:border-slate-700/70">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isSwapEnabled}
                        data-testid={`planb-toggle-${rep.stopId}`}
                        onClick={() =>
                          setSelectedMap((prev) => ({
                            ...prev,
                            [rep.stopId]: isSwapEnabled ? null : rep.toPlace,
                          }))
                        }
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-semibold border transition-colors cursor-pointer ${
                          isSwapEnabled
                            ? 'bg-blue-700 dark:bg-blue-600 text-white border-blue-700 dark:border-blue-500'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        <Check
                          className={`w-3.5 h-3.5 ${isSwapEnabled ? 'opacity-100' : 'opacity-40'}`}
                          aria-hidden="true"
                        />
                        <span>
                          {isSwapEnabled ? copy.planBSwapToggleOn : copy.planBSwapToggleOff}
                        </span>
                      </button>

                      <span className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
                        {reasonLabel}
                      </span>
                    </div>

                    {/* Visual Before -> After with thumbnails */}
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2.5">
                      {/* Original Outdoor Stop */}
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PlaceImage
                          src={fromLoc.image}
                          alt={fromLoc.imageAlt}
                          title={fromLoc.name}
                          language={language}
                          className="w-14 h-14 rounded-lg object-cover shrink-0 bg-slate-200 dark:bg-slate-700"
                        />
                        <div className="min-w-0">
                          <p
                            className={`font-semibold truncate ${
                              isSwapEnabled
                                ? 'line-through text-slate-500 dark:text-slate-400'
                                : 'text-slate-900 dark:text-slate-50'
                            }`}
                          >
                            {fromLoc.name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {getZoneLabel(fromLoc.zone, language)} ·{' '}
                            {formatCurrencyEur(fromLoc.estimatedCostEur, language)}
                          </p>
                        </div>
                      </div>

                      <div className="hidden sm:flex items-center justify-center px-1 text-slate-400">
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </div>

                      {/* Suggested Sheltered Alternative */}
                      <div
                        className={`flex items-center gap-2.5 min-w-0 ${
                          isSwapEnabled ? '' : 'opacity-45'
                        }`}
                      >
                        <PlaceImage
                          src={toLoc.image}
                          alt={toLoc.imageAlt}
                          title={toLoc.name}
                          language={language}
                          className="w-14 h-14 rounded-lg object-cover shrink-0 bg-slate-200 dark:bg-slate-700 ring-1 ring-blue-300 dark:ring-blue-700"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 dark:text-slate-50 truncate">
                            {toLoc.name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {getZoneLabel(toLoc.zone, language)} ·{' '}
                            {formatCurrencyEur(toLoc.estimatedCostEur, language)}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Optional Alternative Sheltered Switcher */}
                    {isSwapEnabled && allCandidates.length > 1 && (
                      <div className="mt-3 pt-2.5 border-t border-slate-200/70 dark:border-slate-700/70 flex flex-col sm:flex-row sm:items-center gap-2">
                        <label
                          htmlFor={`planb-alt-${rep.stopId}`}
                          className="text-[11px] font-medium text-slate-600 dark:text-slate-300 shrink-0"
                        >
                          {copy.planBAlternativeLabel}
                        </label>
                        <select
                          id={`planb-alt-${rep.stopId}`}
                          data-testid={`planb-alt-select-${rep.stopId}`}
                          value={displayToPlace.id}
                          onChange={(e) => {
                            const chosen = allCandidates.find((c) => c.id === e.target.value);
                            if (chosen) {
                              setSelectedMap((prev) => ({
                                ...prev,
                                [rep.stopId]: chosen,
                              }));
                            }
                          }}
                          className="flex-1 text-xs border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                        >
                          {allCandidates.map((cand) => {
                            const candLoc = getLocalizedTerceiraPlace(cand, language);
                            return (
                              <option key={cand.id} value={cand.id}>
                                {candLoc.name} · {getZoneLabel(candLoc.zone, language)} (
                                {formatCurrencyEur(candLoc.estimatedCostEur, language)})
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {preview.keptPlaces.length > 0 && (
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              <strong className="font-semibold text-slate-700 dark:text-slate-200">
                {copy.planBKeptLabel}
              </strong>{' '}
              {preview.keptPlaces
                .map((p) => getLocalizedTerceiraPlace(p, language).name)
                .join(' · ')}
            </p>
          )}

          {preview.unreplacedPlaces.length > 0 && (
            <p className="text-[11px] text-amber-800 dark:text-amber-300">
              <strong className="font-semibold">{copy.planBUnreplacedLabel}</strong>{' '}
              {preview.unreplacedPlaces
                .map((p) => getLocalizedTerceiraPlace(p, language).name)
                .join(' · ')}
            </p>
          )}

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            {preview.replacements.length > 0 && activeSwapCount === 0 ? (
              <span className="text-[11px] text-amber-700 dark:text-amber-300">
                {copy.planBKeepOnlyHint}
              </span>
            ) : (
              <span />
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onTogglePreview}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                {commonCopy.cancel}
              </button>
              {preview.replacements.length > 0 && (
                <button
                  type="button"
                  data-testid={`apply-planb-day-${day.dayNumber}`}
                  disabled={activeSwapCount === 0 || !customizedDay}
                  onClick={() => {
                    if (customizedDay && activeSwapCount > 0) {
                      onApplyPlanB(customizedDay);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copy.planBApplySelectedBtn(activeSwapCount)}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface DayWeatherDetailPanelProps {
  day: ItineraryDay;
  targetDateIso: string;
  forecast: WeatherDayForecast | undefined;
  simulatedRain: boolean;
  hasPlanBBackup: boolean;
  language: AppLanguage;
  onOpenPlanBInStops: () => void;
  onRestoreOriginal: () => void;
}

export function DayWeatherDetailPanel({
  day,
  targetDateIso,
  forecast,
  simulatedRain,
  hasPlanBBackup,
  language,
  onOpenPlanBInStops,
  onRestoreOriginal,
}: DayWeatherDetailPanelProps) {
  const isEn = language === 'en';
  const copy = UI_TEXT[language].itinerary.weather;
  const effectiveForecast = simulatedRain
    ? createSimulatedRainyDayForecast(forecast, targetDateIso)
    : forecast;

  const ipma = effectiveForecast?.ipma;
  const dateLabel = formatShortForecastDate(targetDateIso, language);
  const hasMountainStops = day.stops.some((s) => isHighAltitudeFogSensitive(s.place));
  const showRainAlert = Boolean(effectiveForecast?.isRainy);
  const showFogAlert = Boolean(
    !showRainAlert && effectiveForecast?.mountainFogRisk && hasMountainStops
  );

  return (
    <div
      data-testid={`day-weather-detail-${day.dayNumber}`}
      className="mt-4 space-y-4 print:hidden"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Official IPMA Forecast Card */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                {isEn ? 'IPMA Official Forecast · Terceira' : 'Previsão Oficial IPMA · Ilha Terceira'}
              </p>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400 capitalize">
                {dateLabel}
              </span>
            </div>

            {ipma && !simulatedRain ? (
              <div className="mt-3 space-y-2.5">
                <p className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
                  {(isEn ? ipma.descriptionEn : ipma.descriptionPt) ||
                    getWeatherConditionLabel(effectiveForecast!.condition, language)}
                </p>
                <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 p-2.5">
                    <p className="text-slate-500 dark:text-slate-400">
                      {isEn ? 'Temp (IPMA)' : 'Temp. (IPMA)'}
                    </p>
                    <p className="mt-0.5 font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-50">
                      {ipma.tMinC}° / {ipma.tMaxC}°C
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 p-2.5">
                    <p className="text-slate-500 dark:text-slate-400">
                      {isEn ? 'Rain prob.' : 'Prob. chuva'}
                    </p>
                    <p className="mt-0.5 font-mono tabular-nums font-semibold text-blue-700 dark:text-blue-400">
                      {ipma.precipitaProb}%
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 p-2.5">
                    <p className="text-slate-500 dark:text-slate-400">
                      {isEn ? 'Wind dir.' : 'Vento'}
                    </p>
                    <p className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-slate-50 inline-flex items-center gap-1">
                      <Compass className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                      <span>{ipma.windDirection || '—'}</span>
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {simulatedRain
                  ? isEn
                    ? 'Rain simulation mode is active to test sheltered Plan B alternatives.'
                    : 'O modo de simulação de chuva está ativo para testar o Plano B abrigado.'
                  : isEn
                    ? 'IPMA publishes daily local forecasts up to 5 days ahead. Check the live webcams beside or open IPMA directly.'
                    : 'O IPMA disponibiliza previsões diárias locais até 5 dias. Consulte as webcams ao lado ou abra a página do IPMA.'}
              </p>
            )}
          </div>

          <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              {isEn ? 'Station: Angra do Heroísmo' : 'Estação: Angra do Heroísmo'}
            </span>
            <a
              href={IPMA_TERCEIRA_FORECAST_PAGE}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-blue-400 hover:underline"
            >
              <span>{isEn ? 'Open IPMA' : 'Ver no IPMA'}</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Coast vs Mountain & SpotAzores Webcams */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                <span>{isEn ? 'SpotAzores Live Webcams · Terceira' : 'Webcams em Direto · SpotAzores'}</span>
              </p>
              {effectiveForecast && (
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {isEn ? 'Highlands clouds:' : 'Nuvens Serra:'}{' '}
                  {effectiveForecast.mountainCloudCoverMean}%
                </span>
              )}
            </div>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {isEn
                ? 'On Terceira, mountain viewpoints can be covered in clouds even when the coast is sunny. Check live cameras before driving up:'
                : 'Na Terceira, os miradouros de serra podem ter nevoeiro mesmo com sol na costa. Confirme em direto antes de subir:'}
            </p>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {TERCEIRA_SPOTAZORES_CAMS.map((cam) => (
                <a
                  key={cam.id}
                  href={cam.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/50 hover:border-blue-400 dark:hover:border-blue-500 px-3 py-2 flex items-center justify-between gap-2 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {isEn ? cam.labelEn : cam.labelPt}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {isEn ? cam.zoneHintEn : cam.zoneHintPt}
                    </p>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Direct shortcut to configure Plan B in Stops tab (avoids duplicating the control strip) */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <span className="text-slate-700 dark:text-slate-200 font-medium">
          {hasPlanBBackup
            ? `${copy.planBAppliedBadge} · ${
                isEn
                  ? 'You can restore your original stops anytime.'
                  : 'Pode repor as paragens originais a qualquer momento.'
              }`
            : showRainAlert || showFogAlert
              ? isEn
                ? 'Want to swap exposed stops for museums, caves, or sheltered areas?'
                : 'Quer trocar paragens expostas por museus, grutas ou zonas abrigadas?'
              : isEn
                ? 'Need a sheltered backup for this day?'
                : 'Quer preparar um Plano B abrigado para este dia?'}
        </span>

        {hasPlanBBackup ? (
          <button
            type="button"
            onClick={onRestoreOriginal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-emerald-300 dark:border-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{copy.restoreOriginalBtn}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenPlanBInStops}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white transition-colors cursor-pointer"
          >
            <Umbrella className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isEn ? 'Open Plan B in Stops' : 'Abrir Plano B nas Paragens'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
