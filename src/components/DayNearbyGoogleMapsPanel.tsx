import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import L from 'leaflet';
import {
  AlertCircle,
  Clock,
  ExternalLink,
  Layers,
  LocateFixed,
  MapPin,
  Navigation,
  RefreshCw,
  Search,
  ShoppingBag,
  Star,
  Utensils,
  X,
} from 'lucide-react';
import { getLocalizedTerceiraPlace } from '../data/terceiraPlacesEn';
import { ItineraryDay } from '../types/terceira';
import {
  buildCartoTileUrl,
  CARTO_ATTRIBUTION,
  CARTO_BASEMAP_STYLES,
  CartoBasemapStyle,
  computePopupPanOffset,
} from '../utils/cartoMaps';
import {
  buildFallbackGoogleMapsSearchUrl,
  formatGooglePriceLevel,
  formatNearbyDistance,
  GoogleNearbyPlace,
  NearbyPlaceCategory,
  NearbyPlacesResponse,
} from '../utils/nearbyGooglePlaces';
import { AppLanguage, AppTheme, getBasemapForTheme } from '../utils/settings';

interface DayNearbyGoogleMapsPanelProps {
  day: ItineraryDay;
  cartoApiKey: string;
  language: AppLanguage;
  theme: AppTheme;
  syncMapWithTheme: boolean;
}

interface AnchorOption {
  id: string;
  label: string;
  lat: number;
  lng: number;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function createDayStopDivIcon(stopIndex: number, name: string): L.DivIcon {
  return L.divIcon({
    className: 'terceira-div-icon',
    iconSize: [28, 34],
    iconAnchor: [14, 32],
    popupAnchor: [0, -28],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;" title="${escapeHtml(`${stopIndex}. ${name}`)}">
        <div style="width:26px;height:26px;border-radius:9999px;background:#0f172a;border:2px solid #ffffff;color:#ffffff;font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 8px rgba(15,23,42,0.32);">
          ${stopIndex}
        </div>
        <div style="width:0;height:0;border-left:4px solid transparent;border-right:4px solid transparent;border-top:5px solid #0f172a;margin-top:-1px;"></div>
      </div>
    `,
  });
}

function isShopPlace(place: GoogleNearbyPlace, category: NearbyPlaceCategory): boolean {
  return (
    category === 'shop' ||
    place.primaryType.includes('shop') ||
    place.primaryType.includes('store') ||
    place.primaryType.includes('market') ||
    place.primaryType.includes('gallery')
  );
}

function createNearbyDivIcon(
  place: GoogleNearbyPlace,
  category: NearbyPlaceCategory,
  isSelected: boolean
): L.DivIcon {
  const shop = isShopPlace(place, category);
  const bg = isSelected ? '#1d4ed8' : shop ? '#b45309' : '#0f766e';
  const ring = isSelected
    ? 'box-shadow:0 0 0 4px rgba(29,78,216,0.25),0 4px 10px rgba(15,23,42,0.32);'
    : 'box-shadow:0 3px 8px rgba(15,23,42,0.28);';

  return L.divIcon({
    className: 'terceira-div-icon',
    iconSize: [26, 32],
    iconAnchor: [13, 30],
    popupAnchor: [0, -28],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;cursor:pointer;" title="${escapeHtml(place.name)}">
        <div style="width:24px;height:24px;border-radius:9999px;background:${bg};border:2px solid #ffffff;display:flex;align-items:center;justify-content:center;${ring}transform:${isSelected ? 'scale(1.16)' : 'scale(1)'};transition:transform 140ms ease;">
          <span style="width:7px;height:7px;border-radius:9999px;background:#ffffff;"></span>
        </div>
        <div style="width:0;height:0;border-left:4px solid transparent;border-right:4px solid transparent;border-top:5px solid ${bg};margin-top:-1px;"></div>
      </div>
    `,
  });
}

function NearbyCartoMapCanvas({
  anchor,
  day,
  places,
  selectedPlaceId,
  category,
  radiusMeters,
  cartoApiKey,
  language,
  theme,
  syncMapWithTheme,
  onSelectPlace,
}: {
  anchor: AnchorOption;
  day: ItineraryDay;
  places: GoogleNearbyPlace[];
  selectedPlaceId: string | null;
  category: NearbyPlaceCategory;
  radiusMeters: number;
  cartoApiKey: string;
  language: AppLanguage;
  theme: AppTheme;
  syncMapWithTheme: boolean;
  onSelectPlace: (placeId: string | null) => void;
}) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const popupRef = useRef<L.Popup | null>(null);
  const popupContainerRef = useRef<HTMLDivElement | null>(null);
  const suppressNextPopupCloseRef = useRef(false);

  if (!popupContainerRef.current && typeof document !== 'undefined') {
    popupContainerRef.current = document.createElement('div');
  }

  const [basemapStyle, setBasemapStyle] = useState<CartoBasemapStyle>(() =>
    syncMapWithTheme ? getBasemapForTheme(theme) : 'voyager'
  );

  useEffect(() => {
    if (syncMapWithTheme) {
      setBasemapStyle(getBasemapForTheme(theme));
    }
  }, [theme, syncMapWithTheme]);

  // Initialize Leaflet map with CARTO basemap
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapInstanceRef.current) return;

    const map = L.map(container, {
      center: [anchor.lat, anchor.lng],
      zoom: 13,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    const tileLayer = L.tileLayer(buildCartoTileUrl(basemapStyle, cartoApiKey), {
      attribution: CARTO_ATTRIBUTION,
      subdomains: 'abcd',
      maxZoom: 19,
      detectRetina: true,
    }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);

    const popup = L.popup({
      maxWidth: 256,
      minWidth: 205,
      offset: [0, -6],
      className: 'terceira-carto-popup',
      autoPan: false,
    });
    if (popupContainerRef.current) {
      popup.setContent(popupContainerRef.current);
    }

    map.on('popupclose', () => {
      if (suppressNextPopupCloseRef.current) {
        suppressNextPopupCloseRef.current = false;
        return;
      }
      onSelectPlace(null);
    });

    mapInstanceRef.current = map;
    tileLayerRef.current = tileLayer;
    markersLayerRef.current = markersLayer;
    popupRef.current = popup;

    const rafId = window.requestAnimationFrame(() => {
      map.invalidateSize();
    });
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        window.requestAnimationFrame(() => {
          mapInstanceRef.current?.invalidateSize();
        });
      });
      resizeObserver.observe(container);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
      popupRef.current = null;
    };
  }, []);

  // Update CARTO Basemap tiles on style or key change
  useEffect(() => {
    if (!tileLayerRef.current) return;
    tileLayerRef.current.setUrl(buildCartoTileUrl(basemapStyle, cartoApiKey));
  }, [basemapStyle, cartoApiKey]);

  const fitBoundsToResults = useCallback(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (places.length > 0) {
      const points: L.LatLngExpression[] = [
        [anchor.lat, anchor.lng],
        ...places.slice(0, 14).map((p) => [p.lat, p.lng] as L.LatLngExpression),
      ];
      const bounds = L.latLngBounds(points);
      map.fitBounds(bounds, { padding: [42, 42], maxZoom: 15 });
      return;
    }

    const fallbackZoom = radiusMeters >= 6000 ? 12 : radiusMeters >= 3000 ? 13 : 14;
    map.setView([anchor.lat, anchor.lng], fallbackZoom);
  }, [anchor.lat, anchor.lng, places, radiusMeters]);

  useEffect(() => {
    fitBoundsToResults();
  }, [fitBoundsToResults]);

  // Draw stop + nearby place markers
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    day.stops.forEach((stop, idx) => {
      const loc = getLocalizedTerceiraPlace(stop.place, language);
      const stopMarker = L.marker([stop.place.coordinates.lat, stop.place.coordinates.lng], {
        icon: createDayStopDivIcon(idx + 1, loc.name),
        zIndexOffset: 240,
      });
      stopMarker.bindTooltip(`${idx + 1}. ${loc.name}`, {
        direction: 'top',
        offset: [0, -28],
      });
      stopMarker.addTo(layer);
    });

    for (const place of places) {
      const isSelected = selectedPlaceId === place.id;
      const marker = L.marker([place.lat, place.lng], {
        icon: createNearbyDivIcon(place, category, isSelected),
        zIndexOffset: isSelected ? 1000 : 120,
      });
      marker.on('click', () => {
        onSelectPlace(place.id);
      });
      marker.addTo(layer);
    }
  }, [day.stops, places, selectedPlaceId, category, language, onSelectPlace]);

  const selectedPlace = useMemo(
    () => places.find((p) => p.id === selectedPlaceId) ?? null,
    [places, selectedPlaceId]
  );

  // Sync Leaflet popup & pan to selected place
  useEffect(() => {
    const map = mapInstanceRef.current;
    const popup = popupRef.current;
    if (!map || !popup) return;

    if (!selectedPlace) {
      if (map.hasLayer(popup)) {
        suppressNextPopupCloseRef.current = true;
        map.closePopup(popup);
      }
      return;
    }

    if (map.hasLayer(popup)) {
      suppressNextPopupCloseRef.current = true;
    }

    const currentZoom = map.getZoom();
    if (currentZoom < 14) {
      map.setView([selectedPlace.lat, selectedPlace.lng], 14, { animate: false });
    }

    popup.setLatLng([selectedPlace.lat, selectedPlace.lng]).openOn(map);

    const adjustPopupBounds = () => {
      const m = mapInstanceRef.current;
      const p = popupRef.current;
      if (!m || !p || !m.hasLayer(p)) return;
      p.update();
      const popupEl = p.getElement();
      const mapEl = m.getContainer();
      if (!popupEl || !mapEl) return;
      const { dx, dy } = computePopupPanOffset(
        popupEl.getBoundingClientRect(),
        mapEl.getBoundingClientRect(),
        14
      );
      if (dx !== 0 || dy !== 0) {
        m.panBy([dx, dy], { animate: false });
      }
    };

    let frame2 = 0;
    const frame1 = window.requestAnimationFrame(() => {
      adjustPopupBounds();
      frame2 = window.requestAnimationFrame(adjustPopupBounds);
    });
    const timer = window.setTimeout(adjustPopupBounds, 90);

    return () => {
      window.cancelAnimationFrame(frame1);
      if (frame2) window.cancelAnimationFrame(frame2);
      window.clearTimeout(timer);
    };
  }, [selectedPlace]);

  const isEn = language === 'en';

  return (
    <div className="space-y-2.5">
      {/* CARTO Map Controls & Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex flex-wrap items-center gap-3.5">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-900 dark:bg-slate-200 inline-block" aria-hidden="true" />
            <span>{isEn ? 'Day stop' : 'Paragem do dia'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-700 inline-block" aria-hidden="true" />
            <span>{isEn ? 'Eat & Drink' : 'Comer e beber'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-700 inline-block" aria-hidden="true" />
            <span>{isEn ? 'Souvenirs & Shops' : 'Souvenirs & lojas'}</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label={isEn ? 'CARTO map style' : 'Estilo do mapa CARTO'}
            className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg"
          >
            <Layers
              className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 ml-1 mr-0.5 hidden sm:inline"
              aria-hidden="true"
            />
            {CARTO_BASEMAP_STYLES.map((style) => (
              <button
                key={style.id}
                type="button"
                onClick={() => setBasemapStyle(style.id)}
                aria-pressed={basemapStyle === style.id}
                className={`px-2 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  basemapStyle === style.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {style.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={fitBoundsToResults}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            <LocateFixed className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
            <span>{isEn ? 'Recenter' : 'Recentrar'}</span>
          </button>
        </div>
      </div>

      {/* CARTO Basemaps + Leaflet Container */}
      <div className="h-[350px] sm:h-[360px] w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
        <div
          ref={mapContainerRef}
          data-testid={`nearby-carto-map-${day.dayNumber}`}
          className="w-full h-full"
        />
      </div>

      {/* Portal Popup Content rendered inside Leaflet Popup */}
      {popupContainerRef.current &&
        selectedPlace &&
        createPortal(
          <div className="w-[210px] sm:w-[228px] p-0.5 text-slate-900 dark:text-slate-100 space-y-1">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-tight">
              {selectedPlace.categoryLabel ? `${selectedPlace.categoryLabel} · ` : ''}
              <span className="font-mono tabular-nums">
                {formatNearbyDistance(selectedPlace.distanceMeters, language)}
              </span>
            </p>
            <p className="font-display font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-50 leading-snug">
              {selectedPlace.name}
            </p>
            {selectedPlace.rating !== null && (
              <p className="text-xs font-medium text-amber-700 dark:text-amber-400 font-mono tabular-nums">
                ★ {selectedPlace.rating.toFixed(1)}
                {selectedPlace.userRatingCount !== null
                  ? ` (${selectedPlace.userRatingCount})`
                  : ''}
              </p>
            )}
            {selectedPlace.shortAddress && (
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                {selectedPlace.shortAddress}
              </p>
            )}
            <div className="pt-1 flex items-center gap-3 text-xs font-semibold">
              <a
                href={selectedPlace.googleMapsUri}
                target="_blank"
                rel="noopener noreferrer"
                className="carto-popup-link-primary inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline"
              >
                <span>{isEn ? 'Open in Maps' : 'Ver no Maps'}</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
              <a
                href={selectedPlace.directionsUri}
                target="_blank"
                rel="noopener noreferrer"
                className="carto-popup-link-muted inline-flex items-center gap-1 text-slate-700 dark:text-slate-200 hover:underline"
              >
                <Navigation className="w-3 h-3" aria-hidden="true" />
                <span>{isEn ? 'Directions' : 'Direções'}</span>
              </a>
            </div>
          </div>,
          popupContainerRef.current
        )}
    </div>
  );
}

export function DayNearbyGoogleMapsPanel({
  day,
  cartoApiKey,
  language,
  theme,
  syncMapWithTheme,
}: DayNearbyGoogleMapsPanelProps) {
  const anchorOptions = useMemo<AnchorOption[]>(() => {
    if (day.stops.length === 0) {
      return [
        {
          id: 'angra-default',
          label: 'Angra do Heroísmo (Centro)',
          lat: 38.6559,
          lng: -27.2186,
        },
      ];
    }

    const stopsOpts: AnchorOption[] = day.stops.map((stop, idx) => {
      const loc = getLocalizedTerceiraPlace(stop.place, language);
      return {
        id: stop.place.id,
        label: `${idx + 1}. ${loc.name}`,
        lat: stop.place.coordinates.lat,
        lng: stop.place.coordinates.lng,
      };
    });

    if (day.stops.length > 1) {
      const avgLat =
        day.stops.reduce((sum, s) => sum + s.place.coordinates.lat, 0) /
        day.stops.length;
      const avgLng =
        day.stops.reduce((sum, s) => sum + s.place.coordinates.lng, 0) /
        day.stops.length;
      stopsOpts.unshift({
        id: 'day-center',
        label:
          language === 'en'
            ? `Day ${day.dayNumber} central area`
            : `Zona central do Dia ${day.dayNumber}`,
        lat: avgLat,
        lng: avgLng,
      });
    }

    return stopsOpts;
  }, [day.dayNumber, day.stops, language]);

  const [selectedAnchorId, setSelectedAnchorId] = useState<string>(
    () => anchorOptions[0]?.id ?? 'angra-default'
  );
  const [category, setCategory] = useState<NearbyPlaceCategory>('eat');
  const [radiusMeters, setRadiusMeters] = useState<number>(3000);
  const [queryInput, setQueryInput] = useState<string>('');
  const [submittedQuery, setSubmittedQuery] = useState<string>('');
  const [places, setPlaces] = useState<GoogleNearbyPlace[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const fetchSeqRef = useRef(0);

  useEffect(() => {
    if (!anchorOptions.some((opt) => opt.id === selectedAnchorId)) {
      setSelectedAnchorId(anchorOptions[0]?.id ?? 'angra-default');
    }
  }, [anchorOptions, selectedAnchorId]);

  const activeAnchor =
    anchorOptions.find((opt) => opt.id === selectedAnchorId) ?? anchorOptions[0];

  const fetchNearby = useCallback(
    async (forceRefresh = false, signal?: AbortSignal) => {
      if (!activeAnchor) return;
      const reqId = ++fetchSeqRef.current;
      setLoading(true);
      setErrorMsg(null);
      try {
        const params = new URLSearchParams({
          lat: String(activeAnchor.lat),
          lng: String(activeAnchor.lng),
          radius: String(radiusMeters),
          category,
          lang: language,
        });
        if (submittedQuery.trim()) {
          params.set('q', submittedQuery.trim());
        }
        if (forceRefresh) {
          params.set('refresh', '1');
        }
        const res = await fetch(`/api/nearby-places?${params.toString()}`, {
          signal: signal ?? AbortSignal.timeout(9000),
        });
        const json = (await res.json()) as NearbyPlacesResponse & { error?: string };
        if (reqId !== fetchSeqRef.current || signal?.aborted) return;
        if (!res.ok) {
          setPlaces([]);
          setErrorMsg(
            json.error ||
              (language === 'en'
                ? 'Unable to load nearby places right now.'
                : 'Não foi possível carregar locais próximos neste momento.')
          );
          return;
        }
        setPlaces(Array.isArray(json.places) ? json.places : []);
        setSelectedPlaceId(null);
      } catch (err) {
        if (reqId !== fetchSeqRef.current || signal?.aborted || (err as Error)?.name === 'AbortError') {
          return;
        }
        setPlaces([]);
        setErrorMsg(
          language === 'en'
            ? 'Unable to load nearby places right now. Please check your network or API quota.'
            : 'Não foi possível carregar locais próximos neste momento. Verifique a ligação ou a quota da API.'
        );
      } finally {
        if (reqId === fetchSeqRef.current && !signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [activeAnchor, radiusMeters, category, language, submittedQuery]
  );

  useEffect(() => {
    const controller = new AbortController();
    void fetchNearby(false, controller.signal);
    return () => controller.abort();
  }, [fetchNearby]);

  const fallbackGoogleUrl = buildFallbackGoogleMapsSearchUrl(
    activeAnchor.lat,
    activeAnchor.lng,
    category,
    language,
    submittedQuery
  );

  const isEn = language === 'en';

  return (
    <div
      data-testid={`day-nearby-panel-${day.dayNumber}`}
      className="mt-4 space-y-4 print:hidden"
    >
      {/* Controls Bar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Category Switcher */}
          <div
            role="group"
            aria-label={isEn ? 'Nearby place category' : 'Tipo de local próximo'}
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg self-start"
          >
            <button
              type="button"
              aria-pressed={category === 'eat'}
              onClick={() => setCategory('eat')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                category === 'eat'
                  ? 'bg-teal-700 dark:bg-teal-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Utensils className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isEn ? 'Eat & Drink' : 'Comer e Beber'}</span>
            </button>
            <button
              type="button"
              aria-pressed={category === 'shop'}
              onClick={() => setCategory('shop')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                category === 'shop'
                  ? 'bg-amber-700 dark:bg-amber-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isEn ? 'Souvenirs & Shopping' : 'Compras & Souvenirs'}</span>
            </button>
            <button
              type="button"
              aria-pressed={category === 'all'}
              onClick={() => setCategory('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                category === 'all'
                  ? 'bg-slate-900 dark:bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>{isEn ? 'All' : 'Tudo'}</span>
            </button>
          </div>

          {/* Anchor & Radius */}
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
              <span className="sr-only">{isEn ? 'Near stop' : 'Perto de'}</span>
              <select
                value={selectedAnchorId}
                onChange={(e) => setSelectedAnchorId(e.target.value)}
                aria-label={isEn ? 'Search near stop' : 'Pesquisar perto da paragem'}
                className="text-xs border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 max-w-[230px]"
              >
                {anchorOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <div
              role="group"
              aria-label={isEn ? 'Search radius' : 'Raio de pesquisa'}
              className="inline-flex items-center gap-1 p-0.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
            >
              {[1500, 3000, 6000].map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={radiusMeters === r}
                  onClick={() => setRadiusMeters(r)}
                  className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded-md transition-colors cursor-pointer ${
                    radiusMeters === r
                      ? 'bg-blue-700 dark:bg-blue-600 text-white font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {r === 1500 ? (isEn ? '1.5 km' : '1,5 km') : `${r / 1000} km`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Custom Google Places Text Search Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSubmittedQuery(queryInput.trim());
          }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
        >
          <div className="relative flex-1">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder={
                isEn
                  ? 'Optional search (e.g. alcatra, souvenirs, crafts, bakery)...'
                  : 'Pesquisa opcional (ex.: alcatra, artesanato, souvenirs, pastelaria)...'
              }
              className="w-full text-xs pl-8 pr-8 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
            {queryInput && (
              <button
                type="button"
                aria-label={isEn ? 'Clear search' : 'Limpar pesquisa'}
                onClick={() => {
                  setQueryInput('');
                  setSubmittedQuery('');
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isEn ? 'Search places' : 'Procurar locais'}</span>
            </button>
            <button
              type="button"
              onClick={() => void fetchNearby(true)}
              disabled={loading}
              aria-label={isEn ? 'Refresh nearby places' : 'Atualizar locais próximos'}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
            <a
              href={fallbackGoogleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <span>Google Maps</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          </div>
        </form>
      </div>

      {/* Interactive CARTO Basemaps + Leaflet Map */}
      <NearbyCartoMapCanvas
        anchor={activeAnchor}
        day={day}
        places={places}
        selectedPlaceId={selectedPlaceId}
        category={category}
        radiusMeters={radiusMeters}
        cartoApiKey={cartoApiKey}
        language={language}
        theme={theme}
        syncMapWithTheme={syncMapWithTheme}
        onSelectPlace={setSelectedPlaceId}
      />

      {/* States: Loading / Error / Empty / Results */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((skeleton) => (
            <div
              key={skeleton}
              className="h-28 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-800/40 animate-pulse"
            />
          ))}
        </div>
      ) : errorMsg ? (
        <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 text-xs text-amber-950 dark:text-amber-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <p>{errorMsg}</p>
          </div>
          <a
            href={fallbackGoogleUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-900 dark:bg-amber-500 text-white dark:text-slate-950 font-semibold whitespace-nowrap self-start sm:self-center"
          >
            <span>{isEn ? 'Open in Google Maps' : 'Abrir no Google Maps'}</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      ) : places.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center text-xs text-slate-600 dark:text-slate-300 space-y-3">
          <p>
            {isEn
              ? 'No places found in this radius around the selected stop.'
              : 'Não foram encontrados locais neste raio junto à paragem selecionada.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {radiusMeters < 6000 && (
              <button
                type="button"
                onClick={() => setRadiusMeters(6000)}
                className="px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold cursor-pointer"
              >
                {isEn ? 'Expand search to 6 km' : 'Alargar pesquisa para 6 km'}
              </button>
            )}
            <a
              href={fallbackGoogleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium"
            >
              <span>{isEn ? 'Search directly on Google Maps' : 'Pesquisar diretamente no Google Maps'}</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono tabular-nums">
              {isEn
                ? `${places.length} places found near ${activeAnchor.label}`
                : `${places.length} locais encontrados perto de ${activeAnchor.label}`}
            </span>
            <span>
              {isEn
                ? 'CARTO Basemaps · Powered by Google Places API'
                : 'CARTO Basemaps · Dados Google Places API'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {places.map((place) => {
              const isSelected = selectedPlaceId === place.id;
              const price = formatGooglePriceLevel(place.priceLevel);
              return (
                <article
                  key={place.id}
                  className={`rounded-xl border p-4 transition-colors flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'border-blue-600 dark:border-blue-500 bg-blue-50/40 dark:bg-blue-950/30'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
                          {place.categoryLabel && <span>{place.categoryLabel}</span>}
                          {place.categoryLabel && <span aria-hidden="true">·</span>}
                          <span className="font-mono tabular-nums">
                            {formatNearbyDistance(place.distanceMeters, language)}
                          </span>
                          {price && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">{price}</span>
                            </>
                          )}
                        </p>
                        <h5 className="mt-1 font-display text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50 leading-snug">
                          <button
                            type="button"
                            onClick={() => setSelectedPlaceId(place.id)}
                            className="text-left hover:text-blue-700 dark:hover:text-blue-400 transition-colors cursor-pointer"
                          >
                            {place.name}
                          </button>
                        </h5>
                      </div>

                      {place.rating !== null && (
                        <div className="inline-flex items-center gap-1 text-xs font-mono tabular-nums font-semibold text-amber-700 dark:text-amber-400 shrink-0">
                          <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                          <span>{place.rating.toFixed(1)}</span>
                          {place.userRatingCount !== null && (
                            <span className="text-slate-500 dark:text-slate-400 font-normal">
                              ({place.userRatingCount})
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {place.shortAddress && (
                      <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {place.shortAddress}
                      </p>
                    )}

                    {place.openNow !== null && (
                      <p
                        className={`mt-2 inline-flex items-center gap-1 text-[11px] font-medium ${
                          place.openNow
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        <span>
                          {place.openNow
                            ? isEn
                              ? 'Open now'
                              : 'Aberto agora'
                            : isEn
                              ? 'Closed now'
                              : 'Fechado agora'}
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setSelectedPlaceId(place.id)}
                      className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer"
                    >
                      <MapPin className="w-3 h-3" aria-hidden="true" />
                      <span>{isEn ? 'Pin on map' : 'Ver no mapa'}</span>
                    </button>
                    <a
                      href={place.googleMapsUri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline"
                    >
                      <span>{isEn ? 'View on Google Maps' : 'Ver no Google Maps'}</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                    <a
                      href={place.directionsUri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200 hover:underline"
                    >
                      <Navigation className="w-3 h-3" aria-hidden="true" />
                      <span>{isEn ? 'Directions' : 'Direções'}</span>
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
