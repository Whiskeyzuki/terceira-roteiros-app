import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Compass, CornerDownLeft, MapPin, Search, SlidersHorizontal, X } from 'lucide-react';
import { GeneratedItinerary } from '../types/terceira';
import {
  buildQuickJumpCatalog,
  filterQuickJumpItems,
  QuickJumpItem,
  QuickJumpTarget,
} from '../utils/quickJump';
import { AppLanguage } from '../utils/settings';

interface QuickJumpModalProps {
  open: boolean;
  itinerary: GeneratedItinerary | null;
  language: AppLanguage;
  onClose: () => void;
  onSelectTarget: (target: QuickJumpTarget) => void;
}

export function QuickJumpModal({
  open,
  itinerary,
  language,
  onClose,
  onSelectTarget,
}: QuickJumpModalProps) {
  const [query, setQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const isEn = language === 'en';

  const catalog = useMemo(
    () => buildQuickJumpCatalog(itinerary, language),
    [itinerary, language]
  );

  const results = useMemo(() => filterQuickJumpItems(catalog, query, 10), [catalog, query]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setHighlightedIndex(0);
    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [query]);

  if (!open) return null;

  const handleChoose = (item: QuickJumpItem) => {
    onSelectTarget(item.target);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        results.length > 0 ? (prev - 1 + results.length) % results.length : 0
      );
      return;
    }
    if (e.key === 'Enter' && results[highlightedIndex]) {
      e.preventDefault();
      handleChoose(results[highlightedIndex]);
    }
  };

  const renderGroupBadge = (group: QuickJumpItem['group']) => {
    if (group === 'itinerary') return isEn ? 'Itinerary' : 'Roteiro';
    if (group === 'place') return isEn ? 'Place' : 'Local';
    return isEn ? 'Page' : 'Página';
  };

  const renderIcon = (item: QuickJumpItem) => {
    if (item.group === 'place') {
      return <MapPin className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />;
    }
    if (item.group === 'itinerary') {
      return <Compass className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" aria-hidden="true" />;
    }
    return <SlidersHorizontal className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Quick site navigation' : 'Navegação rápida pelo site'}
      data-testid="quick-jump-modal"
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={handleKeyDown}
    >
      <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
        {/* Search Input Row */}
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
          <label htmlFor="quick-jump-input" className="sr-only">
            {isEn ? 'Jump to any page, day or Terceira landmark' : 'Ir para página, dia ou local da Terceira'}
          </label>
          <input
            ref={inputRef}
            id="quick-jump-input"
            data-testid="quick-jump-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isEn
                ? 'Type a place (e.g. Algar), day, rain Plan B, or map...'
                : 'Escreva um local (ex.: Algar), dia, plano B chuva, mapa...'
            }
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={isEn ? 'Clear search' : 'Limpar pesquisa'}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close quick jump' : 'Fechar navegação rápida'}
            className="px-2 py-1 text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 rounded-md hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            Esc
          </button>
        </div>

        {/* Results List */}
        <ul
          aria-label={isEn ? 'Navigation suggestions' : 'Sugestões de navegação'}
          className="max-h-[62vh] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80"
        >
          {results.length === 0 ? (
            <li className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              {isEn
                ? 'No matching page, day, or Terceira landmark found.'
                : 'Nenhuma página, dia ou local da Terceira encontrado.'}
            </li>
          ) : (
            results.map((item, idx) => {
              const isHighlighted = idx === highlightedIndex;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    data-testid={`quick-jump-item-${item.id}`}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={() => handleChoose(item)}
                    className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                      isHighlighted
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-slate-950 dark:text-white'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {renderIcon(item)}
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold truncate">{item.label}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                        {renderGroupBadge(item.group)}
                      </span>
                      <ArrowRight
                        className={`w-3.5 h-3.5 ${
                          isHighlighted
                            ? 'text-blue-700 dark:text-blue-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                </li>
              );
            })
          )}
        </ul>

        {/* Footer Shortcut Legend */}
        <div className="px-4 py-2 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <CornerDownLeft className="w-3 h-3" aria-hidden="true" />
            <span>{isEn ? 'Enter to open · ↑↓ to select' : 'Enter para abrir · ↑↓ para escolher'}</span>
          </span>
          <span className="font-mono hidden sm:inline">Ctrl+K / /</span>
        </div>
      </div>
    </div>
  );
}
