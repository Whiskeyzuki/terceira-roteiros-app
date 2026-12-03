import type { AppLanguage } from './settings.ts';

export type WeatherConditionKind =
  | 'clear'
  | 'partly_cloudy'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'storm';

export interface IpmaDayForecast {
  date: string;
  tMinC: number;
  tMaxC: number;
  precipitaProb: number;
  windDirection: string;
  weatherTypeId: number;
  descriptionPt: string;
  descriptionEn: string;
}

export interface WeatherDayForecast {
  date: string;
  weatherCode: number;
  condition: WeatherConditionKind;
  tempMinC: number;
  tempMaxC: number;
  precipitationProbability: number;
  precipitationMm: number;
  windSpeedMaxKmh: number;
  cloudCoverMean: number;
  mountainCloudCoverMean: number;
  mountainFogRisk: boolean;
  isRainy: boolean;
  sunrise: string;
  sunset: string;
  ipma?: IpmaDayForecast;
}

export interface TerceiraWeatherPayload {
  updatedAt: string;
  ipmaUpdatedAt?: string;
  sources?: string[];
  timezone: string;
  current: {
    temperatureC: number;
    windSpeedKmh: number;
    weatherCode: number;
    condition: WeatherConditionKind;
    cloudCover: number;
    precipitationMm: number;
  };
  mountainCurrent: {
    temperatureC: number;
    cloudCover: number;
    weatherCode: number;
    fogRisk: boolean;
  };
  daily: WeatherDayForecast[];
  cached?: boolean;
}

export const IPMA_TERCEIRA_FORECAST_PAGE =
  'https://www.ipma.pt/pt/otempo/prev.localidade.hora/#A%C3%A7ores&Angra%20do%20Hero%C3%ADsmo';

export const SPOTAZORES_TERCEIRA_URL = 'https://www.spotazores.com/';

export interface SpotAzoresCamLink {
  id: string;
  labelPt: string;
  labelEn: string;
  zoneHintPt: string;
  zoneHintEn: string;
  url: string;
}

export const TERCEIRA_SPOTAZORES_CAMS: SpotAzoresCamLink[] = [
  {
    id: 'angra',
    labelPt: 'Angra do Heroísmo',
    labelEn: 'Angra do Heroísmo',
    zoneHintPt: 'Costa Sul & Baía',
    zoneHintEn: 'South Coast & Bay',
    url: 'https://www.spotazores.com/',
  },
  {
    id: 'praia',
    labelPt: 'Praia da Vitória',
    labelEn: 'Praia da Vitória',
    zoneHintPt: 'Baía & Costa Este',
    zoneHintEn: 'Bay & East Coast',
    url: 'https://www.spotazores.com/',
  },
  {
    id: 'serra-cume',
    labelPt: 'Serra do Cume / Interior',
    labelEn: 'Serra do Cume / Highlands',
    zoneHintPt: 'Verificar nevoeiro em altitude',
    zoneHintEn: 'Check mountain fog & clouds',
    url: 'https://www.spotazores.com/',
  },
  {
    id: 'biscoitos',
    labelPt: 'Biscoitos / Costa Norte',
    labelEn: 'Biscoitos / North Coast',
    zoneHintPt: 'Estado do mar & piscinas',
    zoneHintEn: 'Sea conditions & rock pools',
    url: 'https://www.spotazores.com/',
  },
];

export const ANGRA_WEATHER_COORDS = { lat: 38.6559, lng: -27.2186 };
export const SERRA_WEATHER_COORDS = { lat: 38.7297, lng: -27.3185 };

export function buildOpenMeteoForecastUrl(
  lat: number,
  lng: number,
  forecastDays = 7
): string {
  const days = Math.max(1, Math.min(14, Math.round(forecastDays)));
  return (
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${lat}&longitude=${lng}` +
    `&current=temperature_2m,precipitation,weather_code,cloud_cover,wind_speed_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,cloud_cover_mean` +
    `&timezone=Atlantic%2FAzores&forecast_days=${days}`
  );
}

export function classifyWmoWeatherCode(code: number): WeatherConditionKind {
  if (!Number.isFinite(code)) return 'partly_cloudy';
  if (code === 0 || code === 1) return 'clear';
  if (code === 2) return 'partly_cloudy';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if (code >= 95) return 'storm';
  return 'cloudy';
}

export function isRainCondition(condition: WeatherConditionKind): boolean {
  return condition === 'drizzle' || condition === 'rain' || condition === 'storm';
}

export function isRainyForecastDay(
  day: Pick<
    WeatherDayForecast,
    'condition' | 'precipitationProbability' | 'precipitationMm'
  >
): boolean {
  return (
    isRainCondition(day.condition) ||
    day.precipitationProbability >= 50 ||
    day.precipitationMm >= 1.5
  );
}

function extractHourMinute(isoLike: unknown): string {
  if (typeof isoLike !== 'string') return '';
  const idx = isoLike.indexOf('T');
  if (idx >= 0 && isoLike.length >= idx + 6) {
    return isoLike.slice(idx + 1, idx + 6);
  }
  return '';
}

function numberAt(arr: unknown, idx: number, fallback = 0): number {
  if (!Array.isArray(arr)) return fallback;
  const val = arr[idx];
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

interface RawOpenMeteoResponse {
  timezone?: string;
  current?: {
    temperature_2m?: number;
    precipitation?: number;
    weather_code?: number;
    cloud_cover?: number;
    wind_speed_10m?: number;
  };
  daily?: {
    time?: string[];
    weather_code?: number[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    sunrise?: string[];
    sunset?: string[];
    precipitation_sum?: number[];
    precipitation_probability_max?: number[];
    wind_speed_10m_max?: number[];
    cloud_cover_mean?: number[];
  };
}

export function buildTerceiraWeatherPayload(
  coastRaw: unknown,
  mountainRaw: unknown
): TerceiraWeatherPayload | null {
  if (!coastRaw || typeof coastRaw !== 'object') return null;
  const coast = coastRaw as RawOpenMeteoResponse;
  const mountain =
    mountainRaw && typeof mountainRaw === 'object'
      ? (mountainRaw as RawOpenMeteoResponse)
      : null;

  const times = Array.isArray(coast.daily?.time) ? coast.daily!.time! : [];
  if (times.length === 0) return null;

  const currentCode =
    typeof coast.current?.weather_code === 'number'
      ? coast.current.weather_code
      : numberAt(coast.daily?.weather_code, 0, 2);
  const currentCondition = classifyWmoWeatherCode(currentCode);

  const mountainCode =
    typeof mountain?.current?.weather_code === 'number'
      ? mountain.current.weather_code
      : currentCode;
  const mountainCloud =
    typeof mountain?.current?.cloud_cover === 'number'
      ? Math.round(mountain.current.cloud_cover)
      : Math.round(coast.current?.cloud_cover ?? 0);
  const mountainCond = classifyWmoWeatherCode(mountainCode);

  const daily: WeatherDayForecast[] = times.map((date, idx) => {
    const weatherCode = numberAt(coast.daily?.weather_code, idx, 2);
    const condition = classifyWmoWeatherCode(weatherCode);
    const precipitationProbability = Math.round(
      numberAt(coast.daily?.precipitation_probability_max, idx, 0)
    );
    const precipitationMm = Number(
      numberAt(coast.daily?.precipitation_sum, idx, 0).toFixed(1)
    );
    const cloudCoverMean = Math.round(
      numberAt(coast.daily?.cloud_cover_mean, idx, 0)
    );
    const mountainCloudCoverMean = Math.round(
      numberAt(mountain?.daily?.cloud_cover_mean, idx, cloudCoverMean)
    );
    const mountainCodeDay = numberAt(mountain?.daily?.weather_code, idx, weatherCode);
    const mountainConditionDay = classifyWmoWeatherCode(mountainCodeDay);

    const isRainy = isRainyForecastDay({
      condition,
      precipitationProbability,
      precipitationMm,
    });

    const mountainFogRisk =
      isRainy ||
      condition === 'fog' ||
      mountainConditionDay === 'fog' ||
      mountainCloudCoverMean >= 75;

    return {
      date,
      weatherCode,
      condition,
      tempMinC: Math.round(numberAt(coast.daily?.temperature_2m_min, idx, 14)),
      tempMaxC: Math.round(numberAt(coast.daily?.temperature_2m_max, idx, 20)),
      precipitationProbability,
      precipitationMm,
      windSpeedMaxKmh: Math.round(
        numberAt(coast.daily?.wind_speed_10m_max, idx, 15)
      ),
      cloudCoverMean,
      mountainCloudCoverMean,
      mountainFogRisk,
      isRainy,
      sunrise: extractHourMinute(coast.daily?.sunrise?.[idx]),
      sunset: extractHourMinute(coast.daily?.sunset?.[idx]),
    };
  });

  return {
    updatedAt: new Date().toISOString(),
    timezone: coast.timezone || 'Atlantic/Azores',
    current: {
      temperatureC: Math.round(coast.current?.temperature_2m ?? daily[0].tempMaxC),
      windSpeedKmh: Math.round(coast.current?.wind_speed_10m ?? 15),
      weatherCode: currentCode,
      condition: currentCondition,
      cloudCover: Math.round(coast.current?.cloud_cover ?? daily[0].cloudCoverMean),
      precipitationMm: Number((coast.current?.precipitation ?? 0).toFixed(1)),
    },
    mountainCurrent: {
      temperatureC: Math.round(
        mountain?.current?.temperature_2m ??
          (coast.current?.temperature_2m ?? daily[0].tempMaxC) - 4
      ),
      cloudCover: mountainCloud,
      weatherCode: mountainCode,
      fogRisk:
        isRainCondition(mountainCond) ||
        mountainCond === 'fog' ||
        mountainCloud >= 75,
    },
    daily,
  };
}

export async function fetchOpenMeteoTerceiraWeather(
  forecastDays = 7,
  signal?: AbortSignal
): Promise<TerceiraWeatherPayload> {
  const coastUrl = buildOpenMeteoForecastUrl(
    ANGRA_WEATHER_COORDS.lat,
    ANGRA_WEATHER_COORDS.lng,
    forecastDays
  );
  const mountainUrl = buildOpenMeteoForecastUrl(
    SERRA_WEATHER_COORDS.lat,
    SERRA_WEATHER_COORDS.lng,
    forecastDays
  );

  const [coastRes, mountainRes] = await Promise.allSettled([
    fetch(coastUrl, { signal: signal ?? AbortSignal.timeout(5000) }).then((r) =>
      r.ok ? r.json() : null
    ),
    fetch(mountainUrl, { signal: signal ?? AbortSignal.timeout(5000) }).then((r) =>
      r.ok ? r.json() : null
    ),
  ]);

  const coastJson = coastRes.status === 'fulfilled' ? coastRes.value : null;
  const mountainJson = mountainRes.status === 'fulfilled' ? mountainRes.value : null;
  const payload = buildTerceiraWeatherPayload(coastJson, mountainJson);
  if (!payload) {
    throw new Error('Open-Meteo weather data unavailable');
  }
  return {
    ...payload,
    sources: ['Open-Meteo'],
  };
}

interface RawIpmaForecastEntry {
  forecastDate?: string;
  tMin?: string | number;
  tMax?: string | number;
  precipitaProb?: string | number;
  predWindDir?: string;
  idWeatherType?: number;
}

interface RawIpmaForecastResponse {
  dataUpdate?: string;
  data?: RawIpmaForecastEntry[];
}

interface RawIpmaWeatherTypesResponse {
  data?: Array<{
    idWeatherType?: number;
    descWeatherTypePT?: string;
    descWeatherTypeEN?: string;
  }>;
}

let ipmaWeatherTypesCache: { map: Record<number, { pt: string; en: string }>; expiresAt: number } | null = null;

export function mergeIpmaIntoWeatherPayload(
  payload: TerceiraWeatherPayload,
  ipmaForecastRaw: unknown,
  ipmaTypesMap: Record<number, { pt: string; en: string }> = {}
): TerceiraWeatherPayload {
  if (!ipmaForecastRaw || typeof ipmaForecastRaw !== 'object') {
    return payload;
  }
  const raw = ipmaForecastRaw as RawIpmaForecastResponse;
  const entries = Array.isArray(raw.data) ? raw.data : [];
  if (entries.length === 0) {
    return payload;
  }

  const byDate: Record<string, IpmaDayForecast> = {};
  for (const item of entries) {
    const date = typeof item.forecastDate === 'string' ? item.forecastDate.slice(0, 10) : '';
    if (!date) continue;
    const tMinNum = Number(item.tMin);
    const tMaxNum = Number(item.tMax);
    const probNum = Number(item.precipitaProb);
    const typeId = typeof item.idWeatherType === 'number' ? item.idWeatherType : 0;
    const typeMeta = ipmaTypesMap[typeId];
    byDate[date] = {
      date,
      tMinC: Number.isFinite(tMinNum) ? Math.round(tMinNum) : 14,
      tMaxC: Number.isFinite(tMaxNum) ? Math.round(tMaxNum) : 19,
      precipitaProb: Number.isFinite(probNum) ? Math.round(probNum) : 0,
      windDirection: typeof item.predWindDir === 'string' ? item.predWindDir.trim() : '',
      weatherTypeId: typeId,
      descriptionPt: typeMeta?.pt?.trim() || '',
      descriptionEn: typeMeta?.en?.trim() || '',
    };
  }

  let matchedAny = false;
  const daily = payload.daily.map((day) => {
    const ipma = byDate[day.date];
    if (!ipma) return day;
    matchedAny = true;
    return { ...day, ipma };
  });

  if (!matchedAny) {
    return payload;
  }

  const existingSources = Array.isArray(payload.sources) ? payload.sources : ['Open-Meteo'];
  const sources = existingSources.includes('IPMA') ? existingSources : ['IPMA', ...existingSources];

  return {
    ...payload,
    ipmaUpdatedAt: typeof raw.dataUpdate === 'string' ? raw.dataUpdate : undefined,
    sources,
    daily,
  };
}

export async function fetchCombinedTerceiraWeather(
  forecastDays = 10,
  signal?: AbortSignal
): Promise<TerceiraWeatherPayload> {
  const ipmaUrl = 'https://api.ipma.pt/open-data/forecast/meteorology/cities/daily/3430100.json';
  const ipmaTypesUrl = 'https://api.ipma.pt/open-data/weather-type-classe.json';

  const shouldFetchTypes =
    !ipmaWeatherTypesCache || ipmaWeatherTypesCache.expiresAt <= Date.now();

  const [openMeteoResult, ipmaResult, ipmaTypesResult] = await Promise.allSettled([
    fetchOpenMeteoTerceiraWeather(forecastDays, signal),
    fetch(ipmaUrl, {
      headers: { 'User-Agent': 'TerceiraRoteiros/1.0' },
      signal: signal ?? AbortSignal.timeout(4500),
    }).then((r) => (r.ok ? r.json() : null)),
    shouldFetchTypes
      ? fetch(ipmaTypesUrl, {
          headers: { 'User-Agent': 'TerceiraRoteiros/1.0' },
          signal: signal ?? AbortSignal.timeout(4500),
        }).then((r) => (r.ok ? r.json() : null))
      : Promise.resolve(null),
  ]);

  if (openMeteoResult.status !== 'fulfilled') {
    throw openMeteoResult.reason;
  }

  if (ipmaTypesResult.status === 'fulfilled' && ipmaTypesResult.value) {
    const rawTypes = ipmaTypesResult.value as RawIpmaWeatherTypesResponse;
    const dict: Record<number, { pt: string; en: string }> = {};
    for (const entry of rawTypes.data ?? []) {
      if (typeof entry.idWeatherType === 'number') {
        dict[entry.idWeatherType] = {
          pt: entry.descWeatherTypePT ?? '',
          en: entry.descWeatherTypeEN ?? '',
        };
      }
    }
    if (Object.keys(dict).length > 0) {
      ipmaWeatherTypesCache = {
        map: dict,
        expiresAt: Date.now() + 24 * 60 * 60 * 1000,
      };
    }
  }

  const ipmaJson = ipmaResult.status === 'fulfilled' ? ipmaResult.value : null;
  return mergeIpmaIntoWeatherPayload(
    openMeteoResult.value,
    ipmaJson,
    ipmaWeatherTypesCache?.map ?? {}
  );
}

const CLIENT_WEATHER_CACHE_TTL_MS = 15 * 60 * 1000;
let clientWeatherCache: { payload: TerceiraWeatherPayload; expiresAt: number } | null = null;

export async function fetchTerceiraWeatherClient(
  forceRefresh = false,
  signal?: AbortSignal
): Promise<TerceiraWeatherPayload> {
  if (
    !forceRefresh &&
    clientWeatherCache &&
    clientWeatherCache.expiresAt > Date.now()
  ) {
    return clientWeatherCache.payload;
  }

  try {
    const res = await fetch(
      `/api/weather?days=10${forceRefresh ? '&refresh=1' : ''}`,
      { signal: signal ?? AbortSignal.timeout(6000) }
    );
    if (res.ok) {
      const json = (await res.json()) as TerceiraWeatherPayload;
      if (json && Array.isArray(json.daily) && json.daily.length > 0) {
        clientWeatherCache = {
          payload: json,
          expiresAt: Date.now() + CLIENT_WEATHER_CACHE_TTL_MS,
        };
        return json;
      }
    }
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') throw err;
    // Fallback to direct Open-Meteo call below when server route is unavailable
  }

  const direct = await fetchOpenMeteoTerceiraWeather(10, signal);
  clientWeatherCache = {
    payload: direct,
    expiresAt: Date.now() + CLIENT_WEATHER_CACHE_TTL_MS,
  };
  return direct;
}

export function getWeatherConditionLabel(
  condition: WeatherConditionKind,
  language: AppLanguage
): string {
  if (language === 'en') {
    switch (condition) {
      case 'clear':
        return 'Clear / Sunny';
      case 'partly_cloudy':
        return 'Partly cloudy';
      case 'cloudy':
        return 'Cloudy';
      case 'fog':
        return 'Fog / Low clouds';
      case 'drizzle':
        return 'Light drizzle';
      case 'rain':
        return 'Rain';
      case 'storm':
        return 'Thunderstorm / Heavy rain';
    }
  }
  switch (condition) {
    case 'clear':
      return 'Céu limpo / Sol';
    case 'partly_cloudy':
      return 'Parcialmente nublado';
    case 'cloudy':
      return 'Muito nublado';
    case 'fog':
      return 'Nevoeiro / Nuvens baixas';
    case 'drizzle':
      return 'Chuvisco';
    case 'rain':
      return 'Chuva';
    case 'storm':
      return 'Aguaceiros fortes / Trovoada';
  }
}

export function getTodayAzoresIsoDate(): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Atlantic/Azores',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // Fallback below
  }
  return new Date().toISOString().slice(0, 10);
}

export function addDaysToIsoDate(isoDate: string, offsetDays: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return isoDate;
  const dt = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + offsetDays)
  );
  return dt.toISOString().slice(0, 10);
}

export function formatShortForecastDate(
  isoDate: string,
  language: AppLanguage
): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return isoDate;
  const dt = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0)
  );
  return dt.toLocaleDateString(language === 'en' ? 'en-GB' : 'pt-PT', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  });
}

export function createSimulatedRainyDayForecast(
  base: WeatherDayForecast | undefined,
  date: string
): WeatherDayForecast {
  return {
    date: base?.date ?? date,
    weatherCode: 63,
    condition: 'rain',
    tempMinC: base?.tempMinC ?? 14,
    tempMaxC: base?.tempMaxC ?? 18,
    precipitationProbability: Math.max(85, base?.precipitationProbability ?? 85),
    precipitationMm: Math.max(9.4, base?.precipitationMm ?? 9.4),
    windSpeedMaxKmh: Math.max(28, base?.windSpeedMaxKmh ?? 28),
    cloudCoverMean: Math.max(90, base?.cloudCoverMean ?? 90),
    mountainCloudCoverMean: 98,
    mountainFogRisk: true,
    isRainy: true,
    sunrise: base?.sunrise ?? '07:25',
    sunset: base?.sunset ?? '18:10',
  };
}
