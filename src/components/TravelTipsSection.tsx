import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bus,
  CalendarDays,
  CloudSun,
  ExternalLink,
  Globe,
  HeartHandshake,
  RefreshCw,
} from 'lucide-react';
import { UI_TEXT } from '../utils/i18n';
import { AppLanguage } from '../utils/settings';
import {
  getTravelTipsTopicOptions,
  TravelTipCard,
  TravelTipsPayload,
  TravelTipTopic,
} from '../utils/travelTips';

interface TravelTipsSectionProps {
  language: AppLanguage;
}

const CLIENT_TIPS_CACHE = new Map<string, TravelTipsPayload>();

function getCategoryIcon(category: TravelTipCard['category']) {
  switch (category) {
    case 'season':
      return CalendarDays;
    case 'etiquette':
      return HeartHandshake;
    case 'transport':
      return Bus;
    case 'practical':
    default:
      return CloudSun;
  }
}

export function TravelTipsSection({ language }: TravelTipsSectionProps) {
  const copy = UI_TEXT[language].travelTips;
  const topicOptions = getTravelTipsTopicOptions(language);

  const [selectedTopic, setSelectedTopic] = useState<TravelTipTopic>('all');
  const [data, setData] = useState<TravelTipsPayload | null>(() => {
    return CLIENT_TIPS_CACHE.get(`${language}:all`) ?? null;
  });
  const [loading, setLoading] = useState<boolean>(() => {
    return !CLIENT_TIPS_CACHE.has(`${language}:all`);
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const fetchTravelTips = useCallback(
    async (
      targetLanguage: AppLanguage,
      topic: TravelTipTopic,
      forceRefresh = false
    ) => {
      const cacheKey = `${targetLanguage}:${topic}`;
      if (!forceRefresh && CLIENT_TIPS_CACHE.has(cacheKey)) {
        setData(CLIENT_TIPS_CACHE.get(cacheKey) ?? null);
        setErrorMessage(null);
        setLoading(false);
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setErrorMessage(null);

      try {
        const params = new URLSearchParams({
          lang: targetLanguage,
          topic,
        });
        if (forceRefresh) {
          params.set('refresh', '1');
        }

        const res = await fetch(`/api/travel-tips?${params.toString()}`, {
          signal: controller.signal,
        });
        const body = (await res.json()) as TravelTipsPayload & { error?: string };

        if (!res.ok) {
          throw new Error(body?.error || copy.errorTitle);
        }

        CLIENT_TIPS_CACHE.set(cacheKey, body);
        setData(body);
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        setErrorMessage(err instanceof Error ? err.message : copy.errorTitle);
      } finally {
        if (abortRef.current === controller) {
          setLoading(false);
        }
      }
    },
    [copy.errorTitle]
  );

  useEffect(() => {
    fetchTravelTips(language, selectedTopic, false);
    return () => {
      abortRef.current?.abort();
    };
  }, [language, selectedTopic, fetchTravelTips]);

  const formattedUpdatedTime = data?.updatedAt
    ? new Date(data.updatedAt).toLocaleTimeString(language === 'en' ? 'en-GB' : 'pt-PT', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <section
      id="dicas-de-viagem"
      data-testid="travel-tips-section"
      aria-labelledby="travel-tips-heading"
      className="scroll-mt-24 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-16"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8">
        {/* Top Editorial Header & Refresh Action */}
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 mb-1.5">
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{copy.kicker}</span>
            </p>
            <h2
              id="travel-tips-heading"
              className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50 tracking-tight"
            >
              {copy.heading}
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {copy.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {formattedUpdatedTime && !loading && (
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                {copy.updatedLabel} · {formattedUpdatedTime}
              </span>
            )}
            <button
              type="button"
              data-testid="travel-tips-refresh"
              onClick={() => fetchTravelTips(language, selectedTopic, true)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer disabled:cursor-wait"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{loading ? copy.refreshingBtn : copy.refreshBtn}</span>
            </button>
          </div>
        </div>

        {/* Curated Topic Filter Buttons */}
        <div className="mt-5">
          <div
            role="group"
            aria-label={copy.heading}
            className="flex flex-wrap items-center gap-1.5"
          >
            {topicOptions.map((option) => {
              const isActive = selectedTopic === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  data-testid={`travel-tips-topic-${option.id}`}
                  aria-pressed={isActive}
                  onClick={() => setSelectedTopic(option.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-slate-900 dark:bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Overview */}
        {!loading && !errorMessage && data && (
          <div className="mt-5 text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 rounded-xl px-4 py-3">
            <p className="leading-relaxed">{data.overview}</p>
          </div>
        )}

        {/* Loading Skeleton */}
        {loading && (
          <div className="mt-6" role="status" aria-live="polite">
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400 mb-4 flex items-center gap-2">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              <span>{copy.loadingLabel}</span>
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-5 animate-pulse"
                >
                  <div className="h-4 w-28 bg-slate-200 dark:bg-slate-700 rounded mb-3" />
                  <div className="h-5 w-3/4 bg-slate-200 dark:bg-slate-700 rounded mb-3" />
                  <div className="h-3.5 w-full bg-slate-200 dark:bg-slate-700 rounded mb-2" />
                  <div className="h-3.5 w-5/6 bg-slate-200 dark:bg-slate-700 rounded mb-4" />
                  <div className="space-y-2">
                    <div className="h-3 w-4/5 bg-slate-200 dark:bg-slate-700 rounded" />
                    <div className="h-3 w-3/5 bg-slate-200 dark:bg-slate-700 rounded" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Error State */}
        {!loading && errorMessage && (
          <div
            role="alert"
            data-testid="travel-tips-error"
            className="mt-6 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <h3 className="text-sm font-semibold text-amber-950 dark:text-amber-100">
                  {copy.errorTitle}
                </h3>
                <p className="text-xs text-amber-900 dark:text-amber-200 mt-1 leading-relaxed">
                  {errorMessage}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => fetchTravelTips(language, selectedTopic, true)}
              className="px-3.5 py-2 text-xs font-semibold bg-amber-900 hover:bg-amber-950 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copy.retryBtn}
            </button>
          </div>
        )}

        {/* Grounded Tip Cards */}
        {!loading && !errorMessage && data && (
          <>
            <div
              data-testid="travel-tips-grid"
              className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5"
            >
              {data.tips.map((tip, tipIdx) => {
                const Icon = getCategoryIcon(tip.category);
                const categoryLabel = copy.categoryLabels[tip.category];

                return (
                  <article
                    key={tip.id || `${tip.category}-${tipIdx}`}
                    data-testid={`travel-tip-card-${tip.category}`}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400">
                          <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{categoryLabel}</span>
                        </span>
                        {tip.highlight && (
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700/80 text-slate-800 dark:text-slate-200">
                            {tip.highlight}
                          </span>
                        )}
                      </div>

                      <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50 leading-snug">
                        {tip.title}
                      </h3>

                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {tip.summary}
                      </p>

                      {tip.bullets.length > 0 && (
                        <ul className="mt-3.5 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                          {tip.bullets.map((bullet, idx) => (
                            <li key={idx} className="flex items-start gap-2 leading-relaxed">
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-blue-700 dark:bg-blue-400 shrink-0 mt-1.5"
                                aria-hidden="true"
                              />
                              <span>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Grounding Sources Footer */}
            <div
              data-testid="travel-tips-sources"
              className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800"
            >
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2.5">
                {copy.sourcesHeading}
              </p>

              {data.sources.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {data.sources.map((source) => (
                    <a
                      key={source.url}
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 max-w-full min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-blue-400 dark:hover:border-blue-500 text-xs text-slate-700 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
                    >
                      <span className="truncate min-w-0 max-w-[180px] sm:max-w-[240px] font-medium">
                        {source.title}
                      </span>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono shrink-0">
                        ({source.domain})
                      </span>
                      <ExternalLink className="w-3 h-3 shrink-0 opacity-70" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">{copy.noSourcesNote}</p>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
