import { useState } from 'react';
import { Accessibility, AlertCircle, AlertTriangle, Check, Minus, Plus } from 'lucide-react';
import { getActivePlaces, TERCEIRA_PLACES } from '../data/terceiraPlaces';
import {
  getAccessibilityNeedOptions,
  getBudgetTierConfig,
  getInterestDescription,
  getInterestLabel,
} from '../data/terceiraPlacesEn';
import {
  AccessibilityNeed,
  BudgetTier,
  InterestCategory,
  ItineraryPreferences,
  TravelPace,
} from '../types/terceira';
import { UI_TEXT } from '../utils/i18n';
import { getCompatiblePlaces, validatePreferences } from '../utils/itineraryEngine';
import { AppLanguage } from '../utils/settings';
import { getTodayAzoresIsoDate } from '../utils/weather';

interface ItineraryBuilderProps {
  preferences: ItineraryPreferences;
  language: AppLanguage;
  onChangePreferences: (next: ItineraryPreferences) => void;
  onGenerate: (prefs: ItineraryPreferences) => void;
  hasActiveItinerary: boolean;
  closedStopsCount?: number;
  onViewCurrentItinerary: () => void;
}

const ALL_INTERESTS: InterestCategory[] = [
  'volcanoes',
  'viewpoints',
  'ocean',
  'heritage',
  'gastronomy',
];

const ALL_TIERS: BudgetTier[] = ['economic', 'balanced', 'comfort'];
const ALL_PACES: TravelPace[] = ['relaxed', 'moderate', 'intense'];

export function ItineraryBuilder({
  preferences,
  language,
  onChangePreferences,
  onGenerate,
  hasActiveItinerary,
  closedStopsCount = 0,
  onViewCurrentItinerary,
}: ItineraryBuilderProps) {
  const [validationError, setValidationError] = useState<string | null>(null);
  const copy = UI_TEXT[language].builder;
  const formatEur = (amount: number) => (language === 'en' ? `€${amount}` : `${amount} €`);

  const handleDaysChange = (nextDays: number) => {
    const clamped = Math.max(1, Math.min(7, nextDays));
    const tierDaily = getBudgetTierConfig(preferences.budgetTier, language).dailyCapEur;
    onChangePreferences({
      ...preferences,
      days: clamped,
      maxTotalBudgetEur: clamped * tierDaily,
    });
    setValidationError(null);
  };

  const handleTierSelect = (tier: BudgetTier) => {
    const dailyCap = getBudgetTierConfig(tier, language).dailyCapEur;
    onChangePreferences({
      ...preferences,
      budgetTier: tier,
      maxTotalBudgetEur: preferences.days * dailyCap,
    });
    setValidationError(null);
  };

  const handleToggleInterest = (interest: InterestCategory) => {
    const exists = preferences.interests.includes(interest);
    const nextInterests = exists
      ? preferences.interests.filter((i) => i !== interest)
      : [...preferences.interests, interest];
    onChangePreferences({
      ...preferences,
      interests: nextInterests,
    });
    if (nextInterests.length > 0) {
      setValidationError(null);
    }
  };

  const selectedNeeds = preferences.accessibilityNeeds ?? [];
  const activePlacesCount = getActivePlaces(TERCEIRA_PLACES).length;
  const compatiblePlacesCount = getCompatiblePlaces(TERCEIRA_PLACES, selectedNeeds).length;
  const accessibilityOptions = getAccessibilityNeedOptions(language);

  const handleToggleAccessibilityNeed = (need: AccessibilityNeed) => {
    const exists = selectedNeeds.includes(need);
    const nextNeeds = exists
      ? selectedNeeds.filter((item) => item !== need)
      : [...selectedNeeds, need];
    onChangePreferences({
      ...preferences,
      accessibilityNeeds: nextNeeds,
    });
  };

  const handleClearAccessibilityNeeds = () => {
    onChangePreferences({
      ...preferences,
      accessibilityNeeds: [],
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const error = validatePreferences(preferences, language);
    if (error) {
      setValidationError(error);
      return;
    }
    setValidationError(null);
    onGenerate({
      ...preferences,
      accessibilityNeeds: selectedNeeds,
    });
  };

  return (
    <section
      id="configurador"
      aria-labelledby="builder-heading"
      className="scroll-mt-20 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8"
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div>
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400 mb-1">
              {copy.kicker}
            </p>
            <h1
              id="builder-heading"
              className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-slate-50 tracking-tight"
            >
              {copy.title}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5">{copy.subtitle}</p>
          </div>
          <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            {preferences.days} {preferences.days === 1 ? copy.daySingular : copy.dayPlural} ·{' '}
            {copy.budgetUpTo} {formatEur(preferences.maxTotalBudgetEur)} ·{' '}
            {preferences.interests.length}{' '}
            {preferences.interests.length === 1 ? copy.interestSingular : copy.interestPlural}
            {selectedNeeds.length > 0 && (
              <>
                {' '}
                · {selectedNeeds.length}{' '}
                {selectedNeeds.length === 1 ? copy.adaptationSingular : copy.adaptationPlural}
              </>
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6">
          {/* Column 1: Stay Duration & Pace */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <label className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
                {copy.stayDuration}
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => handleDaysChange(preferences.days - 1)}
                    disabled={preferences.days <= 1}
                    aria-label={copy.decreaseDays}
                    className="p-2.5 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span
                    data-testid="days-value"
                    className="px-4 py-2 text-sm font-mono font-semibold text-slate-900 dark:text-slate-50 tabular-nums min-w-[84px] text-center"
                  >
                    {preferences.days} {preferences.days === 1 ? copy.daySingular : copy.dayPlural}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDaysChange(preferences.days + 1)}
                    disabled={preferences.days >= 7}
                    aria-label={copy.increaseDays}
                    className="p-2.5 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {[2, 3, 5].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleDaysChange(preset)}
                      className={`px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        preferences.days === preset
                          ? 'bg-slate-900 dark:bg-blue-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {preset} {copy.dayPlural}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="trip-start-date"
                className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5"
              >
                {copy.startDateLabel}
              </label>
              <input
                id="trip-start-date"
                type="date"
                data-testid="trip-start-date"
                value={preferences.startDate ?? getTodayAzoresIsoDate()}
                onChange={(e) =>
                  onChangePreferences({
                    ...preferences,
                    startDate: e.target.value || undefined,
                  })
                }
                className="w-full sm:w-auto px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-2 focus:outline-blue-700"
              />
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {copy.startDateHint}
              </p>
            </div>

            <div>
              <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
                {copy.dailyPace}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 sm:gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {ALL_PACES.map((paceKey) => {
                  const active = preferences.pace === paceKey;
                  const option = copy.paceOptions[paceKey];
                  return (
                    <button
                      key={paceKey}
                      type="button"
                      onClick={() =>
                        onChangePreferences({ ...preferences, pace: paceKey })
                      }
                      aria-pressed={active}
                      className={`px-3 sm:px-2.5 py-2 rounded-md text-left flex sm:block items-center justify-between gap-2 transition-colors cursor-pointer ${
                        active
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <span className="block text-xs font-semibold">
                        {option.label}
                      </span>
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                        {option.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Budget Tier & Slider */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
                {copy.budgetProfile}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {ALL_TIERS.map((tier) => {
                  const active = preferences.budgetTier === tier;
                  const config = getBudgetTierConfig(tier, language);
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => handleTierSelect(tier)}
                      aria-pressed={active}
                      className={`px-3 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-blue-700 dark:border-blue-500 bg-blue-50/70 dark:bg-blue-950/50 text-slate-900 dark:text-slate-50'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <span className="flex items-center justify-between text-xs font-semibold">
                        <span>{config.label}</span>
                        {active && (
                          <Check
                            className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400"
                            aria-hidden="true"
                          />
                        )}
                      </span>
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                        {formatEur(config.dailyCapEur)}/{language === 'en' ? 'day' : 'dia'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label
                    htmlFor="budget-slider"
                    className="font-medium text-slate-700 dark:text-slate-300"
                  >
                    {copy.budgetLimitLabel}
                  </label>
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
                    {formatEur(preferences.maxTotalBudgetEur)}
                  </span>
                </div>
                <input
                  id="budget-slider"
                  type="range"
                  min={0}
                  max={350}
                  step={5}
                  value={preferences.maxTotalBudgetEur}
                  onChange={(e) =>
                    onChangePreferences({
                      ...preferences,
                      maxTotalBudgetEur: Number(e.target.value),
                    })
                  }
                  className="w-full accent-blue-700 dark:accent-blue-500 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] font-mono text-slate-400 dark:text-slate-500 tabular-nums mt-0.5">
                  <span>{copy.freeOnly}</span>
                  <span>{formatEur(150)}</span>
                  <span>{formatEur(350)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Column 2: User Interests */}
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
                {copy.interestsHeading}
              </span>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                {copy.interestsHint}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ALL_INTERESTS.map((interest) => {
                  const selected = preferences.interests.includes(interest);
                  return (
                    <button
                      key={interest}
                      type="button"
                      onClick={() => handleToggleInterest(interest)}
                      aria-pressed={selected}
                      className={`p-3.5 rounded-xl border text-left transition-colors duration-150 cursor-pointer flex items-start justify-between gap-3 ${
                        selected
                          ? 'border-blue-700 dark:border-blue-500 bg-blue-50/60 dark:bg-blue-950/40 text-slate-900 dark:text-slate-50'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <div>
                        <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {getInterestLabel(interest, language)}
                        </span>
                        <span className="block text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                          {getInterestDescription(interest, language)}
                        </span>
                      </div>
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          selected
                            ? 'bg-blue-700 dark:bg-blue-500 border-blue-700 dark:border-blue-500 text-white'
                            : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  );
                })}
              </div>

              {validationError && (
                <div
                  role="alert"
                  className="mt-4 flex items-center gap-2 text-xs font-medium text-rose-700 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 rounded-lg px-3.5 py-2.5"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{validationError}</span>
                </div>
              )}
            </div>

            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">{copy.proximityNote}</p>
            </div>
          </div>
        </div>

        {/* Full-Width Section: Accessibility & Common Health Conditions */}
        <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4">
            <div>
              <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <Accessibility
                  className="w-4 h-4 text-blue-700 dark:text-blue-400"
                  aria-hidden="true"
                />
                <span>{copy.accessibilityHeading}</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {copy.accessibilityHint}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span
                data-testid="compatible-places-count"
                className="text-xs font-mono text-slate-600 dark:text-slate-400 tabular-nums"
              >
                {copy.compatibleCount(compatiblePlacesCount, activePlacesCount)}
              </span>
              {selectedNeeds.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAccessibilityNeeds}
                  className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:underline cursor-pointer"
                >
                  {copy.clearSelection}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {accessibilityOptions.map((option) => {
              const selected = selectedNeeds.includes(option.id);
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleToggleAccessibilityNeed(option.id)}
                  aria-pressed={selected}
                  className={`p-3 rounded-xl border text-left transition-colors duration-150 cursor-pointer flex items-start justify-between gap-2.5 ${
                    selected
                      ? 'border-blue-700 dark:border-blue-500 bg-blue-50/60 dark:bg-blue-950/40 text-slate-900 dark:text-slate-50'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <div>
                    <span className="block text-xs font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                      {option.label}
                    </span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                      {option.description}
                    </span>
                  </div>
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                      selected
                        ? 'bg-blue-700 dark:bg-blue-500 border-blue-700 dark:border-blue-500 text-white'
                        : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-transparent'
                    }`}
                  >
                    <Check className="w-3 h-3" />
                  </span>
                </button>
              );
            })}
          </div>

          {(selectedNeeds.includes('low_exertion') || selectedNeeds.includes('reduced_mobility')) &&
            preferences.pace === 'intense' && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-lg text-xs text-slate-700 dark:text-slate-200">
                <span>
                  {copy.relaxedTipBefore} <strong>{copy.relaxedTipStrong}</strong>{' '}
                  {copy.relaxedTipAfter}
                </span>
                <button
                  type="button"
                  onClick={() => onChangePreferences({ ...preferences, pace: 'relaxed' })}
                  className="font-semibold text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:underline cursor-pointer"
                >
                  {copy.switchToRelaxed}
                </button>
              </div>
            )}

          {hasActiveItinerary && closedStopsCount > 0 && (
            <div
              role="alert"
              data-testid="builder-closed-warning-banner"
              className="mt-5 flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 bg-amber-50 dark:bg-amber-950/70 border-2 border-amber-500 dark:border-amber-500/80 rounded-xl text-xs text-amber-950 dark:text-amber-100"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-bold">{copy.activeClosedWarningTitle(closedStopsCount)}</p>
                  <p className="text-amber-900 dark:text-amber-200 mt-0.5">
                    {copy.activeClosedWarningBody}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onViewCurrentItinerary}
                className="px-3 py-1.5 text-xs font-semibold bg-amber-900 hover:bg-amber-950 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 rounded-lg transition-colors cursor-pointer shrink-0"
              >
                {copy.reviewInItinerary}
              </button>
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-end gap-3">
            {hasActiveItinerary && (
              <button
                type="button"
                onClick={onViewCurrentItinerary}
                className="px-4 py-3 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copy.viewCurrentItinerary}
              </button>
            )}
            <button
              type="submit"
              className="px-6 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              {copy.generateItinerary}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
