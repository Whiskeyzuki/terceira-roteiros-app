import { Bookmark, Compass, Home, Map, Search, Settings, SlidersHorizontal } from 'lucide-react';
import { UI_TEXT } from '../utils/i18n';
import { AppLanguage } from '../utils/settings';

export type AppTab = 'home' | 'builder' | 'itinerary' | 'explore' | 'saved' | 'settings';

interface HeaderProps {
  activeTab: AppTab;
  savedCount: number;
  itineraryDaysCount: number | null;
  language: AppLanguage;
  onSelectTab: (tab: AppTab) => void;
  onOpenQuickJump?: () => void;
}

export function Header({
  activeTab,
  savedCount,
  itineraryDaysCount,
  language,
  onSelectTab,
  onOpenQuickJump,
}: HeaderProps) {
  const copy = UI_TEXT[language];
  const isEn = language === 'en';
  const tabs: {
    id: Exclude<AppTab, 'settings'>;
    label: string;
    shortLabel?: string;
    icon: typeof Home;
    badge?: string;
  }[] = [
    { id: 'home', label: copy.tabs.home, icon: Home },
    {
      id: 'builder',
      label: copy.tabs.builder,
      shortLabel: copy.tabs.builderShort,
      icon: SlidersHorizontal,
    },
    {
      id: 'itinerary',
      label: copy.tabs.itinerary,
      shortLabel: copy.tabs.itineraryShort,
      icon: Map,
      badge: itineraryDaysCount ? `${itineraryDaysCount}d` : undefined,
    },
    {
      id: 'explore',
      label: copy.tabs.explore,
      shortLabel: copy.tabs.exploreShort,
      icon: Compass,
    },
    {
      id: 'saved',
      label: copy.tabs.saved,
      shortLabel: copy.tabs.savedShort,
      icon: Bookmark,
      badge: savedCount > 0 ? String(savedCount) : undefined,
    },
  ];

  const isSettingsActive = activeTab === 'settings';

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 print:hidden">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3 lg:gap-8">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 cursor-pointer"
        >
          {copy.brand}
        </button>

        {/* Zone 2: Desktop horizontal tab bar */}
        <nav
          aria-label={copy.navAriaMain}
          role="tablist"
          className="hidden md:flex items-center gap-1 lg:gap-1.5 bg-slate-100/90 dark:bg-slate-800/90 p-1 rounded-xl border border-slate-200/80 dark:border-slate-700/80"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 lg:px-3.5 py-2 text-xs lg:text-sm font-medium rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                  isActive
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-700/60'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isActive
                      ? 'text-blue-700 dark:text-blue-400'
                      : 'text-slate-400 dark:text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`px-1.5 py-0.5 text-[11px] font-mono tabular-nums rounded-md ${
                      isActive
                        ? 'bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300'
                        : 'bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Quick Jump + Settings */}
        <div className="flex items-center gap-2 shrink-0">
          {onOpenQuickJump && (
            <button
              type="button"
              data-testid="header-quick-jump-button"
              onClick={onOpenQuickJump}
              aria-label={isEn ? 'Quick site navigation (Ctrl+K)' : 'Navegação rápida pelo site (Ctrl+K)'}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              <Search className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
              <span>{isEn ? 'Quick jump' : 'Ir rápido'}</span>
              <span className="hidden lg:inline font-mono text-[10px] text-slate-400 dark:text-slate-400">
                Ctrl+K
              </span>
            </button>
          )}

          <button
            type="button"
            role="tab"
            aria-selected={isSettingsActive}
            data-testid="header-settings-button"
            onClick={() => onSelectTab('settings')}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs lg:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
              isSettingsActive
                ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{copy.tabs.settings}</span>
          </button>
        </div>
      </div>

      {/* Mobile full-visibility 5-column navigation bar (zero clipped tabs) */}
      <nav
        aria-label={copy.navAriaMobile}
        role="tablist"
        className="md:hidden border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 px-2 py-1.5 grid grid-cols-5 gap-1"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectTab(tab.id)}
              className={`inline-flex flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer min-h-[40px] ${
                isActive
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <div className="relative inline-flex items-center">
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {tab.badge && (
                  <span
                    className={`ml-1 px-1 text-[9px] font-mono tabular-nums rounded ${
                      isActive
                        ? 'bg-blue-800 text-white'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </div>
              <span className="truncate max-w-full leading-none">{tab.shortLabel ?? tab.label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
}

