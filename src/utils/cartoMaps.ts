import { isPlaceTemporarilyClosed, TERCEIRA_PLACES } from '../data/terceiraPlaces';
import {
  getLocalizedTerceiraPlace,
  getPlaceTypeSingularLabel,
} from '../data/terceiraPlacesEn';
import { IslandZone, TerceiraPlace } from '../types/terceira';
import { calculateDistanceKm } from './itineraryEngine';
import type { AppLanguage } from './settings';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export type CartoBasemapStyle = 'voyager' | 'positron' | 'dark_matter';

export type NearbyCategoryId =
  | 'tourist_attraction'
  | 'nature_parks'
  | 'museums_heritage'
  | 'coast_marina';

export type RouteTravelMode = 'driving' | 'walking';

export interface NearbyPlaceResult {
  id: string;
  displayName: string;
  location: LatLngPoint;
  zone: IslandZone;
  categoryLabel: string;
  description: string;
  distanceMeters: number;
  terceiraPlace?: TerceiraPlace;
}

export interface RouteLegSummary {
  fromPlaceId: string;
  toPlaceId: string;
  fromName: string;
  toName: string;
  distanceMeters: number;
  durationMillis: number;
  path: LatLngPoint[];
}

export interface RouteSummaryState {
  totalDistanceMeters: number;
  totalDurationMillis: number;
  legs: RouteLegSummary[];
  fullPath: LatLngPoint[];
  isApproximate: boolean;
}

export const CARTO_BASEMAP_STYLES: {
  id: CartoBasemapStyle;
  label: string;
  rasterPath: string;
}[] = [
  { id: 'voyager', label: 'Voyager', rasterPath: 'voyager' },
  { id: 'positron', label: 'Positron', rasterPath: 'light_all' },
  { id: 'dark_matter', label: 'Dark Matter', rasterPath: 'dark_all' },
];

export const CARTO_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions" target="_blank" rel="noopener noreferrer">CARTO</a>';

export const TERCEIRA_MAP_CENTER: LatLngPoint = {
  lat: 38.722,
  lng: -27.22,
};

export const NEARBY_CATEGORIES: {
  id: NearbyCategoryId;
  label: string;
}[] = [
  { id: 'tourist_attraction', label: 'Miradouros & Faróis' },
  { id: 'museums_heritage', label: 'Museus, Castelos & Igrejas' },
  { id: 'nature_parks', label: 'Grutas, Trilhos & Lagoas' },
  { id: 'coast_marina', label: 'Piscinas & Praias' },
];

export const NEARBY_CATEGORIES_EN: {
  id: NearbyCategoryId;
  label: string;
}[] = [
  { id: 'tourist_attraction', label: 'Viewpoints & Lighthouses' },
  { id: 'museums_heritage', label: 'Museums, Castles & Churches' },
  { id: 'nature_parks', label: 'Caves, Trails & Lagoons' },
  { id: 'coast_marina', label: 'Pools & Beaches' },
];

export function getNearbyCategories(language: AppLanguage = 'pt') {
  return language === 'en' ? NEARBY_CATEGORIES_EN : NEARBY_CATEGORIES;
}

interface CuratedNearbyGem {
  id: string;
  displayName: string;
  location: LatLngPoint;
  zone: IslandZone;
  categoryId: NearbyCategoryId;
  categoryLabel: string;
  description: string;
}

// Extra scenic Terceira stops for CARTO nearby radar (excluding spots already in TERCEIRA_PLACES and excluding restaurants/cafés/lodging)
const EXTRA_TERCEIRA_TOURIST_GEMS: CuratedNearbyGem[] = [
  {
    id: 'gem-gruta-agulhas',
    displayName: 'Gruta das Agulhas',
    location: { lat: 38.6443, lng: -27.1063 },
    zone: 'Praia da Vitória',
    categoryId: 'nature_parks',
    categoryLabel: 'Formação vulcânica',
    description: 'Tubo lávico costeiro na Ponta dos Coelhos (perto da Baía da Salga), esculpido até ao mar.',
  },
  {
    id: 'gem-cisb',
    displayName: 'Centro de Interpretação da Serra de Santa Bárbara',
    location: { lat: 38.7118, lng: -27.3245 },
    zone: 'Interior & Serra',
    categoryId: 'museums_heritage',
    categoryLabel: 'Centro de interpretação',
    description: 'Exposição acessível e moderna sobre a geologia e floresta endémica da ilha.',
  },
  {
    id: 'gem-mata-serreta',
    displayName: 'Reserva Florestal da Mata da Serreta',
    location: { lat: 38.7703, lng: -27.3547 },
    zone: 'Biscoitos & Norte',
    categoryId: 'nature_parks',
    categoryLabel: 'Reserva florestal',
    description: 'Bosque serrano sombreado com trilhos suaves, ribeiras e flora endémica.',
  },
  {
    id: 'gem-cascata-frechas',
    displayName: 'Cascata das Frechas (Agualva)',
    location: { lat: 38.7685, lng: -27.1837 },
    zone: 'Biscoitos & Norte',
    categoryId: 'nature_parks',
    categoryLabel: 'Cascata e merendas',
    description: 'Queda de água tranquila e parque de merendas em pedra num vale verdejante.',
  },
  {
    id: 'gem-serra-moriao',
    displayName: 'Miradouro da Serra do Morião (Nasce Água)',
    location: { lat: 38.6906, lng: -27.2074 },
    zone: 'Angra do Heroísmo',
    categoryId: 'tourist_attraction',
    categoryLabel: 'Miradouro interior',
    description: 'Panorâmica sobre o vale fértil acima de Angra do Heroísmo e o Monte Brasil.',
  },
  {
    id: 'gem-pico-cruzinhas',
    displayName: 'Miradouro do Pico das Cruzinhas',
    location: { lat: 38.6472, lng: -27.2253 },
    zone: 'Angra do Heroísmo',
    categoryId: 'tourist_attraction',
    categoryLabel: 'Miradouro no Monte Brasil',
    description: 'Panorâmica clássica sobre a Baía de Angra do Heroísmo com fácil acesso automóvel.',
  },
];

const EXTRA_GEM_EN: Record<
  string,
  { displayName: string; categoryLabel: string; description: string }
> = {
  'gem-gruta-agulhas': {
    displayName: 'Gruta das Agulhas Sea Cave',
    categoryLabel: 'Volcanic formation',
    description: 'Coastal lava tube at Ponta dos Coelhos near Baía da Salga opening onto Atlantic surf.',
  },
  'gem-cisb': {
    displayName: 'Serra de Santa Bárbara Interpretation Center',
    categoryLabel: 'Visitor center',
    description: 'Accessible modern exhibition covering Terceira’s geology and endemic forest.',
  },
  'gem-mata-serreta': {
    displayName: 'Mata da Serreta Forest Reserve',
    categoryLabel: 'Forest reserve',
    description: 'Shaded highland woodland with gentle walking paths, streams and native flora.',
  },
  'gem-cascata-frechas': {
    displayName: 'Cascata das Frechas Waterfall (Agualva)',
    categoryLabel: 'Woodland waterfall',
    description: 'Peaceful woodland waterfall and stone picnic park tucked into a green valley.',
  },
  'gem-serra-moriao': {
    displayName: 'Serra do Morião Viewpoint (Nasce Água)',
    categoryLabel: 'Highland viewpoint',
    description: 'Overlooks the lush green valley above Angra do Heroísmo and Monte Brasil.',
  },
  'gem-pico-cruzinhas': {
    displayName: 'Pico das Cruzinhas Viewpoint',
    categoryLabel: 'Monte Brasil lookout',
    description: 'Classic elevated panorama over Angra do Heroísmo Bay with easy car access.',
  },
};

export function buildCartoTileUrl(style: CartoBasemapStyle, apiKey?: string): string {
  const cfg = CARTO_BASEMAP_STYLES.find((s) => s.id === style) ?? CARTO_BASEMAP_STYLES[0];
  const base = `https://{s}.basemaps.cartocdn.com/rastertiles/${cfg.rasterPath}/{z}/{x}/{y}{r}.png`;
  const trimmedKey = (apiKey ?? '').trim();
  return trimmedKey ? `${base}?key=${encodeURIComponent(trimmedKey)}` : base;
}

export function calculateHaversineMeters(a: LatLngPoint, b: LatLngPoint): number {
  return Math.round(calculateDistanceKm(a, b) * 1000);
}

export function formatDistanceKm(meters: number, language: AppLanguage = 'pt'): string {
  if (!Number.isFinite(meters) || meters <= 0) return '0 m';
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  const km = meters / 1000;
  return language === 'en'
    ? `${km.toFixed(1)} km`
    : `${km.toFixed(1).replace('.', ',')} km`;
}

export function formatDurationPt(millis: number, language: AppLanguage = 'pt'): string {
  if (!Number.isFinite(millis) || millis <= 0) return '1 min';
  const totalMinutes = Math.max(1, Math.round(millis / 60000));
  if (totalMinutes < 60) {
    return `${totalMinutes} min`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (language === 'en') {
    return mins === 0 ? `${hours} h` : `${hours} h ${mins} min`;
  }
  return mins === 0 ? `${hours} h` : `${hours} h ${mins} min`;
}

export function buildGoogleMapsPlaceSearchUrl(
  placeName: string,
  location?: LatLngPoint
): string {
  const params = new URLSearchParams({
    api: '1',
    query: location
      ? `${location.lat.toFixed(6)},${location.lng.toFixed(6)}`
      : `${placeName}, Ilha Terceira, Açores, Portugal`,
  });
  return `https://www.google.com/maps/search/?${params.toString()}`;
}

export function buildGoogleMapsDirectionsToPlaceUrl(
  placeName: string,
  location?: LatLngPoint,
  travelMode: RouteTravelMode = 'driving'
): string {
  const destination = location
    ? `${location.lat},${location.lng}`
    : `${placeName}, Ilha Terceira, Açores, Portugal`;
  const params = new URLSearchParams({
    api: '1',
    destination,
    travelmode: travelMode,
  });
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function buildGoogleMapsDirectionsUrl(
  stops: { name: string; location?: LatLngPoint }[],
  travelMode: RouteTravelMode = 'driving'
): string {
  if (stops.length === 0) {
    return 'https://www.google.com/maps/search/?api=1&query=Ilha+Terceira,+A%C3%A7ores';
  }
  const formatStop = (s: { name: string; location?: LatLngPoint }) =>
    s.location ? `${s.location.lat},${s.location.lng}` : `${s.name}, Ilha Terceira, Açores`;

  if (stops.length === 1) {
    return buildGoogleMapsDirectionsToPlaceUrl(
      stops[0].name,
      stops[0].location,
      travelMode
    );
  }

  const origin = formatStop(stops[0]);
  const destination = formatStop(stops[stops.length - 1]);
  const params = new URLSearchParams({
    api: '1',
    origin,
    destination,
    travelmode: travelMode,
  });
  if (stops.length > 2) {
    params.set(
      'waypoints',
      stops
        .slice(1, -1)
        .map(formatStop)
        .join('|')
    );
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function buildOpenStreetMapUrl(location: LatLngPoint, zoom = 15): string {
  return `https://www.openstreetmap.org/?mlat=${location.lat.toFixed(5)}&mlon=${location.lng.toFixed(5)}#map=${zoom}/${location.lat.toFixed(5)}/${location.lng.toFixed(5)}`;
}

export function getRouteCacheKey(
  stops: { placeId: string; location: LatLngPoint }[],
  travelMode: RouteTravelMode
): string {
  const sig = stops
    .map((s) => `${s.placeId}:${s.location.lat.toFixed(4)},${s.location.lng.toFixed(4)}`)
    .join('|');
  return `${travelMode}::${sig}`;
}

export function buildFallbackRouteSummary(
  stops: { place: TerceiraPlace; location: LatLngPoint }[],
  travelMode: RouteTravelMode
): RouteSummaryState | null {
  if (stops.length < 2) return null;

  const roadFactor = travelMode === 'walking' ? 1.25 : 1.32;
  const avgSpeedMetersPerSec = travelMode === 'walking' ? 1.22 : 11.5;

  const legs: RouteLegSummary[] = [];
  let totalDistanceMeters = 0;
  let totalDurationMillis = 0;

  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    const straightMeters = calculateHaversineMeters(a.location, b.location);
    const estMeters = Math.max(150, Math.round(straightMeters * roadFactor));
    const estMillis = Math.max(60000, Math.round((estMeters / avgSpeedMetersPerSec) * 1000));

    totalDistanceMeters += estMeters;
    totalDurationMillis += estMillis;

    legs.push({
      fromPlaceId: a.place.id,
      toPlaceId: b.place.id,
      fromName: a.place.name,
      toName: b.place.name,
      distanceMeters: estMeters,
      durationMillis: estMillis,
      path: [a.location, b.location],
    });
  }

  return {
    totalDistanceMeters,
    totalDurationMillis,
    legs,
    fullPath: stops.map((s) => s.location),
    isApproximate: true,
  };
}

interface OsrmRouteApiResponse {
  code?: string;
  routes?: Array<{
    distance?: number;
    duration?: number;
    geometry?: {
      coordinates?: Array<[number, number]>;
    };
    legs?: Array<{
      distance?: number;
      duration?: number;
    }>;
  }>;
}

export function parseOsrmRouteResponse(
  data: OsrmRouteApiResponse,
  stops: { place: TerceiraPlace; location: LatLngPoint }[],
  travelMode: RouteTravelMode
): RouteSummaryState | null {
  if (!data || data.code !== 'Ok' || !data.routes || data.routes.length === 0) {
    return null;
  }
  const route = data.routes[0];
  const rawCoords = route.geometry?.coordinates ?? [];
  const fullPath: LatLngPoint[] = rawCoords
    .filter((c) => Array.isArray(c) && c.length >= 2 && Number.isFinite(c[0]) && Number.isFinite(c[1]))
    .map(([lng, lat]) => ({ lat, lng }));

  if (fullPath.length < 2) {
    return null;
  }

  const rawLegs = route.legs ?? [];
  const legs: RouteLegSummary[] = [];

  // Map each leg's start/end index along fullPath via closest coordinate match
  let searchFromIdx = 0;
  for (let i = 0; i < stops.length - 1; i++) {
    const startStop = stops[i];
    const endStop = stops[i + 1];

    const startIdx = i === 0 ? 0 : findClosestCoordIndex(fullPath, startStop.location, searchFromIdx);
    const endIdx =
      i === stops.length - 2
        ? fullPath.length - 1
        : Math.max(startIdx + 1, findClosestCoordIndex(fullPath, endStop.location, startIdx));
    searchFromIdx = endIdx;

    const legDistance = Math.round(
      rawLegs[i]?.distance ?? calculateHaversineMeters(startStop.location, endStop.location) * 1.25
    );
    const legDurationMillis =
      travelMode === 'walking'
        ? Math.max(60000, Math.round((legDistance / 1.22) * 1000)) // ~4.4 km/h pedestrian pace
        : Math.max(60000, Math.round((rawLegs[i]?.duration ?? legDistance / 11.5) * 1000));

    legs.push({
      fromPlaceId: startStop.place.id,
      toPlaceId: endStop.place.id,
      fromName: startStop.place.name,
      toName: endStop.place.name,
      distanceMeters: legDistance,
      durationMillis: legDurationMillis,
      path: fullPath.slice(startIdx, endIdx + 1),
    });
  }

  const totalDistanceMeters = Math.round(
    route.distance ?? legs.reduce((sum, l) => sum + l.distanceMeters, 0)
  );
  const totalDurationMillis =
    travelMode === 'walking'
      ? legs.reduce((sum, l) => sum + l.durationMillis, 0)
      : Math.max(60000, Math.round((route.duration ?? 0) * 1000)) ||
        legs.reduce((sum, l) => sum + l.durationMillis, 0);

  return {
    totalDistanceMeters,
    totalDurationMillis,
    legs,
    fullPath,
    isApproximate: false,
  };
}

function findClosestCoordIndex(
  path: LatLngPoint[],
  target: LatLngPoint,
  startIdx: number
): number {
  let bestIdx = Math.min(startIdx, path.length - 1);
  let bestDist = Infinity;
  for (let i = startIdx; i < path.length; i++) {
    const dLat = path[i].lat - target.lat;
    const dLng = path[i].lng - target.lng;
    const d2 = dLat * dLat + dLng * dLng;
    if (d2 < bestDist) {
      bestDist = d2;
      bestIdx = i;
    }
  }
  return bestIdx;
}

const sessionRouteCache: Record<string, RouteSummaryState> = {};

export async function fetchCartoOsrmRoute(
  stops: { place: TerceiraPlace; location: LatLngPoint }[],
  travelMode: RouteTravelMode,
  signal?: AbortSignal
): Promise<RouteSummaryState | null> {
  if (stops.length < 2) return null;
  const cacheKey = getRouteCacheKey(
    stops.map((s) => ({ placeId: s.place.id, location: s.location })),
    travelMode
  );
  const cached = sessionRouteCache[cacheKey];
  if (cached) {
    return cached;
  }

  const profile = travelMode === 'walking' ? 'foot' : 'driving';
  const coordStr = stops
    .map((s) => `${s.location.lng.toFixed(6)},${s.location.lat.toFixed(6)}`)
    .join(';');
  const url = `https://router.project-osrm.org/route/v1/${profile}/${coordStr}?overview=full&geometries=geojson&steps=false`;

  try {
    const response = await fetch(url, { signal });
    if (!response.ok) {
      return buildFallbackRouteSummary(stops, travelMode);
    }
    const json = (await response.json()) as OsrmRouteApiResponse;
    const parsed = parseOsrmRouteResponse(json, stops, travelMode);
    if (parsed) {
      sessionRouteCache[cacheKey] = parsed;
      return parsed;
    }
    return buildFallbackRouteSummary(stops, travelMode);
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') {
      return null;
    }
    return buildFallbackRouteSummary(stops, travelMode);
  }
}

function mapPlaceCategoryToNearbyId(place: TerceiraPlace): NearbyCategoryId {
  switch (place.placeType) {
    case 'pools_beaches':
      return 'coast_marina';
    case 'museums':
    case 'castles_forts':
    case 'monuments_heritage':
      return 'museums_heritage';
    case 'caves_volcanoes':
    case 'gardens_lagoons':
    case 'trails_lighthouses':
      return 'nature_parks';
    case 'viewpoints':
    default:
      return 'tourist_attraction';
  }
}

export function findNearbyTerceiraAttractions(
  center: LatLngPoint,
  categoryId: NearbyCategoryId,
  radiusMeters = 4000,
  excludedPlaceIds: string[] = [],
  language: AppLanguage = 'pt'
): NearbyPlaceResult[] {
  const excludedSet = new Set(excludedPlaceIds);

  const fromMainPlaces: NearbyPlaceResult[] = TERCEIRA_PLACES.filter(
    (p) => !isPlaceTemporarilyClosed(p) && !excludedSet.has(p.id)
  )
    .filter((p) => {
      const mappedCat = mapPlaceCategoryToNearbyId(p);
      if (mappedCat === categoryId) return true;
      if (categoryId === 'tourist_attraction' && p.placeType === 'trails_lighthouses') {
        return p.id.includes('farol');
      }
      return p.secondaryCategories.some((sec) => {
        if (categoryId === 'coast_marina') return sec === 'ocean';
        if (categoryId === 'museums_heritage') return sec === 'heritage' || sec === 'gastronomy';
        if (categoryId === 'nature_parks') return sec === 'volcanoes';
        return sec === 'viewpoints';
      });
    })
    .map((rawPlace) => {
      const p = getLocalizedTerceiraPlace(rawPlace, language);
      return {
        id: p.id,
        displayName: p.name,
        location: p.coordinates,
        zone: p.zone,
        categoryLabel: getPlaceTypeSingularLabel(p.placeType, language, p.category),
        description: p.shortSummary,
        distanceMeters: calculateHaversineMeters(center, p.coordinates),
        terceiraPlace: p,
      };
    });

  const fromExtraGems: NearbyPlaceResult[] = EXTRA_TERCEIRA_TOURIST_GEMS.filter(
    (g) => g.categoryId === categoryId
  ).map((g) => {
    const tr = language === 'en' ? EXTRA_GEM_EN[g.id] : undefined;
    return {
      id: g.id,
      displayName: tr?.displayName ?? g.displayName,
      location: g.location,
      zone: g.zone,
      categoryLabel: tr?.categoryLabel ?? g.categoryLabel,
      description: tr?.description ?? g.description,
      distanceMeters: calculateHaversineMeters(center, g.location),
    };
  });

  const combined = [...fromMainPlaces, ...fromExtraGems]
    .filter((item) => item.distanceMeters > 40 && item.distanceMeters <= radiusMeters)
    .sort((a, b) => a.distanceMeters - b.distanceMeters);

  return combined.slice(0, 8);
}

export interface ViewportRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

export function computePopupPanOffset(
  popupRect: ViewportRect,
  containerRect: ViewportRect,
  padding = 14
): { dx: number; dy: number } {
  if (
    popupRect.width <= 0 ||
    popupRect.height <= 0 ||
    containerRect.width <= 0 ||
    containerRect.height <= 0
  ) {
    return { dx: 0, dy: 0 };
  }

  let dx = 0;
  let dy = 0;

  if (popupRect.left < containerRect.left + padding) {
    dx = popupRect.left - (containerRect.left + padding);
  } else if (popupRect.right > containerRect.right - padding) {
    dx = popupRect.right - (containerRect.right - padding);
  }

  if (popupRect.top < containerRect.top + padding) {
    dy = popupRect.top - (containerRect.top + padding);
  } else if (popupRect.bottom > containerRect.bottom - padding) {
    dy = popupRect.bottom - (containerRect.bottom - padding);
  }

  return {
    dx: Math.abs(dx) >= 1 ? Math.round(dx) : 0,
    dy: Math.abs(dy) >= 1 ? Math.round(dy) : 0,
  };
}

