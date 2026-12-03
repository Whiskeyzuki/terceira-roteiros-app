import type { CartoBasemapStyle } from './cartoMaps.ts';

export type AppLanguage = 'pt' | 'en';
export type AppTheme = 'light' | 'dark';

export interface AppSettings {
  language: AppLanguage;
  theme: AppTheme;
  syncMapWithTheme: boolean;
}

export const SETTINGS_STORAGE_KEY = 'terceira-roteiros-settings-v1';

export const DEFAULT_APP_SETTINGS: AppSettings = {
  language: 'pt',
  theme: 'light',
  syncMapWithTheme: true,
};

export function sanitizeAppSettings(raw: unknown): AppSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_APP_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  const language: AppLanguage = obj.language === 'en' ? 'en' : 'pt';
  const theme: AppTheme = obj.theme === 'dark' ? 'dark' : 'light';
  const syncMapWithTheme =
    typeof obj.syncMapWithTheme === 'boolean' ? obj.syncMapWithTheme : true;

  return {
    language,
    theme,
    syncMapWithTheme,
  };
}

export function loadAppSettings(storage?: Pick<Storage, 'getItem'>): AppSettings {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return { ...DEFAULT_APP_SETTINGS };
    const raw = store.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_APP_SETTINGS };
    return sanitizeAppSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_APP_SETTINGS };
  }
}

export function saveAppSettings(
  settings: AppSettings,
  storage?: Pick<Storage, 'setItem'>
): void {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return;
    store.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function getBasemapForTheme(theme: AppTheme): CartoBasemapStyle {
  return theme === 'dark' ? 'dark_matter' : 'voyager';
}

export function resolveBasemapForThemeChange(
  theme: AppTheme,
  currentStyle: CartoBasemapStyle,
  syncMapWithTheme: boolean
): CartoBasemapStyle {
  if (!syncMapWithTheme) {
    return currentStyle;
  }
  return getBasemapForTheme(theme);
}

export function applyThemeToDocument(theme: AppTheme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
    root.style.colorScheme = 'dark';
  } else {
    root.classList.remove('dark');
    root.style.colorScheme = 'light';
  }
}

export function applyLanguageToDocument(language: AppLanguage): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = language === 'en' ? 'en' : 'pt';
  document.title =
    language === 'en'
      ? 'Terceira Roteiros — Tailor-Made Trips on Terceira Island'
      : 'Terceira Roteiros — Viagens à Medida na Ilha Terceira';
}
