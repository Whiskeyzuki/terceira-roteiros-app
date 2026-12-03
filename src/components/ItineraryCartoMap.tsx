import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import L from 'leaflet';
import {
  Accessibility,
  AlertTriangle,
  Car,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Footprints,
  Layers,
  Loader2,
  LocateFixed,
  MapPin,
  Maximize2,
  Navigation,
  Plus,
  Route,
  X,
} from 'lucide-react';
import { isPlaceTemporarilyClosed } from '../data/terceiraPlaces';
import {
  getLocalizedTerceiraPlace,
  getMobilityLevelLabel,
  getPlaceTypeSingularLabel,
  getSlotLabel,
} from '../data/terceiraPlacesEn';
import { ItineraryDay, TerceiraPlace, TimeOfDaySlot } from '../types/terceira';
import {
  buildCartoTileUrl,
  buildFallbackRouteSummary,
  buildGoogleMapsDirectionsToPlaceUrl,
  buildGoogleMapsDirectionsUrl,
  buildOpenStreetMapUrl,
  CARTO_ATTRIBUTION,
  CARTO_BASEMAP_STYLES,
  CartoBasemapStyle,
  computePopupPanOffset,
  fetchCartoOsrmRoute,
  findNearbyTerceiraAttractions,
  formatDistanceKm,
  formatDurationPt,
  getNearbyCategories,
  LatLngPoint,
  NearbyCategoryId,
  NearbyPlaceResult,
  RouteSummaryState,
  RouteTravelMode,
  TERCEIRA_MAP_CENTER,
} from '../utils/cartoMaps';
import { formatCurrencyEur, formatDecimalKm, UI_TEXT } from '../utils/i18n';
import { AppLanguage, AppTheme, getBasemapForTheme } from '../utils/settings';
import { PlaceImage } from './PlaceImage';

export interface FocusedStopRequest {
  dayNumber: number;
  placeId: string;
  nonce: number;
}

interface ItineraryCartoMapProps {
  days: ItineraryDay[];
  activeDayTab: number | 'all';
  focusedStopRequest: FocusedStopRequest | null;
  cartoApiKey: string;
  language: AppLanguage;
  theme: AppTheme;
  syncMapWithTheme: boolean;
  onSelectDayTab: (tab: number | 'all') => void;
  onInspectPhoto: (place: TerceiraPlace) => void;
  onAddPlaceToDay?: (place: TerceiraPlace, dayNumber: number) => void;
}

interface DisplayedMapStop {
  key: string;
  dayNumber: number;
  dayIndex: number;
  stopIndexInDay: number;
  slot: TimeOfDaySlot;
  place: TerceiraPlace;
  location: LatLngPoint;
}

const DAY_PIN_PALETTE: { bg: string; border: string; dotClass: string }[] = [
  { bg: '#1d4ed8', border: '#1e3a8a', dotClass: 'bg-blue-700' },
  { bg: '#047857', border: '#064e3b', dotClass: 'bg-emerald-700' },
  { bg: '#b45309', border: '#78350f', dotClass: 'bg-amber-700' },
  { bg: '#6d28d9', border: '#4c1d95', dotClass: 'bg-violet-700' },
  { bg: '#be185d', border: '#831843', dotClass: 'bg-pink-700' },
  { bg: '#0e7490', border: '#164e63', dotClass: 'bg-cyan-700' },
  { bg: '#334155', border: '#0f172a', dotClass: 'bg-slate-700' },
];

const NEARBY_RADIUS_VALUES = [2500, 5000, 10000];

function getDayColor(dayNumber: number) {
  return DAY_PIN_PALETTE[(dayNumber - 1) % DAY_PIN_PALETTE.length];
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function createStopDivIcon(
  label: string,
  placeName: string,
  color: string,
  isSelected: boolean,
  isOverview: boolean
): L.DivIcon {
  const bg = isSelected ? '#0f172a' : color;
  const ring = isSelected
    ? 'box-shadow:0 0 0 4px rgba(15,23,42,0.25),0 4px 10px rgba(15,23,42,0.3);'
    : 'box-shadow:0 3px 8px rgba(15,23,42,0.28);';
  const pillWidth = isOverview
    ? 'padding:0 7px;height:28px;font-size:11px;'
    : 'width:32px;height:32px;font-size:12px;';

  return L.divIcon({
    className: 'terceira-div-icon',
    iconSize: [isOverview ? 42 : 32, 38],
    iconAnchor: [isOverview ? 21 : 16, 36],
    popupAnchor: [0, -34],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;cursor:pointer;" title="${escapeHtml(placeName)}">
        <div style="display:flex;align-items:center;justify-content:center;${pillWidth}border-radius:9999px;background:${bg};border:2px solid #ffffff;color:#ffffff;font-family:'JetBrains Mono',monospace;font-weight:700;${ring}transform:${isSelected ? 'scale(1.12)' : 'scale(1)'};transition:transform 140ms ease;">
          ${escapeHtml(label)}
        </div>
        <div style="width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:6px solid ${bg};margin-top:-1px;"></div>
      </div>
    `,
  });
}

function createNearbyDivIcon(name: string, isSelected: boolean): L.DivIcon {
  const bg = isSelected ? '#134e4a' : '#0d9488';
  const ring = isSelected
    ? 'box-shadow:0 0 0 4px rgba(13,148,136,0.28),0 3px 8px rgba(15,23,42,0.25);'
    : 'box-shadow:0 2px 6px rgba(15,23,42,0.25);';
  return L.divIcon({
    className: 'terceira-div-icon',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -14],
    html: `
      <div style="display:flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:9999px;background:${bg};border:2px solid #ffffff;${ring}cursor:pointer;transform:${isSelected ? 'scale(1.18)' : 'scale(1)'};" title="${escapeHtml(name)}">
        <span style="width:7px;height:7px;border-radius:9999px;background:#ffffff;"></span>
      </div>
    `,
  });
}

export function ItineraryCartoMap({
  days,
  activeDayTab,
  focusedStopRequest,
  cartoApiKey,
  language,
  theme,
  syncMapWithTheme,
  onSelectDayTab,
  onInspectPhoto,
  onAddPlaceToDay,
}: ItineraryCartoMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routesLayerRef = useRef<L.LayerGroup | null>(null);
  const popupRef = useRef<L.Popup | null>(null);
  const popupContainerRef = useRef<HTMLDivElement | null>(null);
  const suppressNextPopupCloseRef = useRef(false);
  const pendingFocusRef = useRef<FocusedStopRequest | null>(null);
  const suppressAutoFitRef = useRef(false);

  if (!popupContainerRef.current && typeof document !== 'undefined') {
    popupContainerRef.current = document.createElement('div');
  }

  const [mapScope, setMapScope] = useState<'overview' | number>(() =>
    activeDayTab === 'all' && days.length > 1 ? 'overview' : (days[0]?.dayNumber ?? 1)
  );
  const [basemapStyle, setBasemapStyle] = useState<CartoBasemapStyle>(() =>
    syncMapWithTheme ? getBasemapForTheme(theme) : 'voyager'
  );
  const [travelMode, setTravelMode] = useState<RouteTravelMode>('driving');

  const [routeSummary, setRouteSummary] = useState<RouteSummaryState | null>(null);
  const [overviewPaths, setOverviewPaths] = useState<Record<number, LatLngPoint[]>>({});
  const [routeLoading, setRouteLoading] = useState(false);
  const [selectedLegIndex, setSelectedLegIndex] = useState<number | null>(null);

  const [nearbyFocusPlaceId, setNearbyFocusPlaceId] = useState<string>('');
  const [nearbyCategory, setNearbyCategory] = useState<NearbyCategoryId>('tourist_attraction');
  const [nearbyRadiusMeters, setNearbyRadiusMeters] = useState<number>(5000);
  const [nearbyResults, setNearbyResults] = useState<NearbyPlaceResult[]>([]);
  const [nearbyHasSearched, setNearbyHasSearched] = useState(false);

  const [selectedInfo, setSelectedInfo] = useState<
    | { kind: 'stop'; item: DisplayedMapStop }
    | { kind: 'nearby'; nearby: NearbyPlaceResult }
    | null
  >(null);

  const copy = UI_TEXT[language].maps;
  const itCopy = UI_TEXT[language].itinerary;
  const nearbyCategories = useMemo(() => getNearbyCategories(language), [language]);

  // Automatically sync CARTO basemap when theme or sync preference changes
  useEffect(() => {
    if (syncMapWithTheme) {
      setBasemapStyle(getBasemapForTheme(theme));
    }
  }, [theme, syncMapWithTheme]);

  useEffect(() => {
    if (activeDayTab === 'all') {
      setMapScope(days.length > 1 ? 'overview' : (days[0]?.dayNumber ?? 1));
    } else {
      setMapScope(activeDayTab);
    }
  }, [activeDayTab, days.length]);

  useEffect(() => {
    if (typeof mapScope === 'number' && !days.some((d) => d.dayNumber === mapScope)) {
      setMapScope(days[0]?.dayNumber ?? 1);
    }
  }, [days, mapScope]);

  const isOverviewMode = mapScope === 'overview' && days.length > 1;
  const activeDay =
    typeof mapScope === 'number'
      ? (days.find((d) => d.dayNumber === mapScope) ?? days[0] ?? null)
      : (days[0] ?? null);

  const scopeStopsFlat: DisplayedMapStop[] = useMemo(() => {
    if (isOverviewMode) {
      return days.flatMap((d, dIdx) =>
        d.stops.map((s, sIdx) => ({
          key: s.stopId,
          dayNumber: d.dayNumber,
          dayIndex: dIdx,
          stopIndexInDay: sIdx,
          slot: s.slot,
          place: s.place,
          location: s.place.coordinates,
        }))
      );
    }
    if (!activeDay) return [];
    const dIdx = days.findIndex((d) => d.dayNumber === activeDay.dayNumber);
    return activeDay.stops.map((s, sIdx) => ({
      key: s.stopId,
      dayNumber: activeDay.dayNumber,
      dayIndex: Math.max(0, dIdx),
      stopIndexInDay: sIdx,
      slot: s.slot,
      place: s.place,
      location: s.place.coordinates,
    }));
  }, [isOverviewMode, days, activeDay]);

  const targetPlacesKey = scopeStopsFlat.map((s) => `${s.dayNumber}:${s.place.id}`).join(',');
  const allItineraryPlaceIds = useMemo(
    () => days.flatMap((d) => d.stops.map((s) => s.place.id)),
    [days]
  );

  useEffect(() => {
    setSelectedInfo(null);
    setSelectedLegIndex(null);
    setNearbyResults([]);
    setNearbyHasSearched(false);
    if (scopeStopsFlat.length > 0) {
      setNearbyFocusPlaceId((prev) =>
        scopeStopsFlat.some((s) => s.place.id === prev) ? prev : scopeStopsFlat[0].place.id
      );
    } else {
      setNearbyFocusPlaceId('');
    }
  }, [mapScope, targetPlacesKey]);

  // Re-localize active nearby attractions when language switches
  useEffect(() => {
    if (!nearbyHasSearched || !nearbyFocusPlaceId) return;
    const targetStop = scopeStopsFlat.find((s) => s.place.id === nearbyFocusPlaceId);
    if (!targetStop) return;
    const updated = findNearbyTerceiraAttractions(
      targetStop.location,
      nearbyCategory,
      nearbyRadiusMeters,
      allItineraryPlaceIds,
      language
    );
    setNearbyResults(updated);
    setSelectedInfo((prev) => {
      if (prev?.kind !== 'nearby') return prev;
      const matched = updated.find((u) => u.id === prev.nearby.id);
      return matched ? { kind: 'nearby', nearby: matched } : prev;
    });
  }, [language]);

  // Initialize Leaflet Map instance once
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapInstanceRef.current) return;

    const map = L.map(container, {
      center: [TERCEIRA_MAP_CENTER.lat, TERCEIRA_MAP_CENTER.lng],
      zoom: 11,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    const tileLayer = L.tileLayer(buildCartoTileUrl(basemapStyle, cartoApiKey), {
      attribution: CARTO_ATTRIBUTION,
      subdomains: 'abcd',
      maxZoom: 19,
      detectRetina: true,
    }).addTo(map);

    const routesLayer = L.layerGroup().addTo(map);
    const markersLayer = L.layerGroup().addTo(map);

    const popup = L.popup({
      maxWidth: 268,
      minWidth: 210,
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
      setSelectedInfo(null);
    });

    mapInstanceRef.current = map;
    tileLayerRef.current = tileLayer;
    routesLayerRef.current = routesLayer;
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
      routesLayerRef.current = null;
      markersLayerRef.current = null;
      popupRef.current = null;
    };
  }, []);

  // Update CARTO Basemap style seamlessly
  useEffect(() => {
    if (!tileLayerRef.current) return;
    tileLayerRef.current.setUrl(buildCartoTileUrl(basemapStyle, cartoApiKey));
  }, [basemapStyle, cartoApiKey]);

  const fitBoundsToStops = useCallback(
    (extraPoints: LatLngPoint[] = []) => {
      const map = mapInstanceRef.current;
      if (!map) return;
      const pts = [...scopeStopsFlat.map((s) => s.location), ...extraPoints];
      if (pts.length === 0) {
        map.setView([TERCEIRA_MAP_CENTER.lat, TERCEIRA_MAP_CENTER.lng], 11);
        return;
      }
      if (pts.length === 1) {
        map.setView([pts[0].lat, pts[0].lng], 13);
        return;
      }
      const bounds = L.latLngBounds(pts.map((p) => [p.lat, p.lng] as L.LatLngExpression));
      map.fitBounds(bounds, { padding: [44, 44], maxZoom: 14 });
    },
    [scopeStopsFlat]
  );

  // Compute routes via OSRM (or Haversine fallback)
  useEffect(() => {
    const controller = new AbortController();

    if (isOverviewMode) {
      setRouteSummary(null);
      setRouteLoading(false);

      const loadAllDays = async () => {
        const nextPaths: Record<number, LatLngPoint[]> = {};
        for (const day of days) {
          if (day.stops.length < 2) continue;
          const dayStops = day.stops.map((s) => ({
            place: s.place,
            location: s.place.coordinates,
          }));
          const res = await fetchCartoOsrmRoute(dayStops, 'driving', controller.signal);
          if (controller.signal.aborted) return;
          if (res && res.fullPath.length >= 2) {
            nextPaths[day.dayNumber] = res.fullPath;
          }
        }
        if (!controller.signal.aborted) {
          setOverviewPaths(nextPaths);
        }
      };

      void loadAllDays();
      if (!suppressAutoFitRef.current && !pendingFocusRef.current) {
        fitBoundsToStops();
      }
      suppressAutoFitRef.current = false;

      return () => controller.abort();
    }

    if (scopeStopsFlat.length < 2) {
      setRouteSummary(null);
      setRouteLoading(false);
      if (!suppressAutoFitRef.current && !pendingFocusRef.current) {
        fitBoundsToStops();
      }
      suppressAutoFitRef.current = false;
      return () => controller.abort();
    }

    setRouteLoading(true);
    const stopInputs = scopeStopsFlat.map((s) => ({
      place: s.place,
      location: s.location,
    }));

    fetchCartoOsrmRoute(stopInputs, travelMode, controller.signal)
      .then((summary) => {
        if (controller.signal.aborted) return;
        setRouteLoading(false);
        setRouteSummary(summary ?? buildFallbackRouteSummary(stopInputs, travelMode));
        const skipFit = suppressAutoFitRef.current || Boolean(pendingFocusRef.current);
        suppressAutoFitRef.current = false;
        if (!skipFit) {
          fitBoundsToStops();
        }
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setRouteLoading(false);
        setRouteSummary(buildFallbackRouteSummary(stopInputs, travelMode));
        const skipFit = suppressAutoFitRef.current || Boolean(pendingFocusRef.current);
        suppressAutoFitRef.current = false;
        if (!skipFit) {
          fitBoundsToStops();
        }
      });

    return () => controller.abort();
  }, [isOverviewMode, targetPlacesKey, travelMode]);

  // Draw route polylines, leg highlight, and nearby connector line
  useEffect(() => {
    const layer = routesLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    const isDark = basemapStyle === 'dark_matter';
    const casingColor = isDark ? '#020617' : '#ffffff';

    if (isOverviewMode) {
      for (const day of days) {
        if (day.stops.length < 2) continue;
        const palette = getDayColor(day.dayNumber);
        const roadPath = overviewPaths[day.dayNumber];
        const coords = (roadPath ?? day.stops.map((s) => s.place.coordinates)).map(
          (p) => [p.lat, p.lng] as L.LatLngExpression
        );
        L.polyline(coords, {
          color: casingColor,
          weight: roadPath ? 7 : 5,
          opacity: 0.65,
        }).addTo(layer);
        L.polyline(coords, {
          color: palette.bg,
          weight: roadPath ? 4 : 3,
          opacity: roadPath ? 0.92 : 0.72,
          dashArray: roadPath ? undefined : '7, 7',
        }).addTo(layer);
      }
    } else if (routeSummary && routeSummary.fullPath.length >= 2) {
      const strokeColor =
        travelMode === 'walking'
          ? isDark
            ? '#34d399'
            : '#047857'
          : isDark
            ? '#60a5fa'
            : '#1d4ed8';
      const pathLatLngs = routeSummary.fullPath.map(
        (p) => [p.lat, p.lng] as L.LatLngExpression
      );
      L.polyline(pathLatLngs, {
        color: casingColor,
        weight: travelMode === 'walking' ? 7 : 8,
        opacity: 0.75,
      }).addTo(layer);
      L.polyline(pathLatLngs, {
        color: strokeColor,
        weight: travelMode === 'walking' ? 4 : 5,
        opacity: 0.94,
        dashArray: routeSummary.isApproximate ? '8, 7' : undefined,
      }).addTo(layer);

      if (
        selectedLegIndex !== null &&
        routeSummary.legs[selectedLegIndex] &&
        routeSummary.legs[selectedLegIndex].path.length >= 2
      ) {
        const legPath = routeSummary.legs[selectedLegIndex].path;
        L.polyline(
          legPath.map((p) => [p.lat, p.lng] as L.LatLngExpression),
          {
            color: '#f59e0b',
            weight: 7,
            opacity: 0.96,
          }
        ).addTo(layer);
      }
    }

    if (selectedInfo?.kind === 'nearby') {
      const refStop = scopeStopsFlat.find((s) => s.place.id === nearbyFocusPlaceId);
      if (refStop) {
        L.polyline(
          [
            [refStop.location.lat, refStop.location.lng],
            [selectedInfo.nearby.location.lat, selectedInfo.nearby.location.lng],
          ],
          {
            color: isDark ? '#2dd4bf' : '#0f766e',
            weight: 3,
            opacity: 0.9,
            dashArray: '6, 6',
          }
        ).addTo(layer);
      }
    }
  }, [
    isOverviewMode,
    days,
    overviewPaths,
    routeSummary,
    travelMode,
    selectedLegIndex,
    selectedInfo,
    scopeStopsFlat,
    nearbyFocusPlaceId,
    basemapStyle,
  ]);

  // Draw stop and nearby markers
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    for (const item of scopeStopsFlat) {
      const localized = getLocalizedTerceiraPlace(item.place, language);
      const palette = getDayColor(item.dayNumber);
      const isSelected =
        selectedInfo?.kind === 'stop' && selectedInfo.item.place.id === item.place.id;
      const badgeLabel = isOverviewMode
        ? `D${item.dayNumber}·${item.stopIndexInDay + 1}`
        : String(item.stopIndexInDay + 1);

      const marker = L.marker([item.location.lat, item.location.lng], {
        icon: createStopDivIcon(
          badgeLabel,
          localized.name,
          palette.bg,
          isSelected,
          isOverviewMode
        ),
        zIndexOffset: isSelected ? 1000 : 200 + item.stopIndexInDay,
      });

      marker.on('click', () => {
        setNearbyFocusPlaceId(item.place.id);
        setSelectedInfo({ kind: 'stop', item });
      });

      marker.addTo(layer);
    }

    for (const nearby of nearbyResults) {
      const isSelected =
        selectedInfo?.kind === 'nearby' && selectedInfo.nearby.id === nearby.id;
      const marker = L.marker([nearby.location.lat, nearby.location.lng], {
        icon: createNearbyDivIcon(nearby.displayName, isSelected),
        zIndexOffset: isSelected ? 950 : 100,
      });

      marker.on('click', () => {
        setSelectedInfo({ kind: 'nearby', nearby });
      });

      marker.addTo(layer);
    }
  }, [scopeStopsFlat, nearbyResults, selectedInfo, isOverviewMode, language]);

  // Sync Leaflet Popup with React selectedInfo state
  useEffect(() => {
    const map = mapInstanceRef.current;
    const popup = popupRef.current;
    if (!map || !popup) return;

    if (!selectedInfo) {
      if (map.hasLayer(popup)) {
        suppressNextPopupCloseRef.current = true;
        map.closePopup(popup);
      }
      return;
    }

    const loc =
      selectedInfo.kind === 'stop'
        ? selectedInfo.item.location
        : selectedInfo.nearby.location;

    if (map.hasLayer(popup)) {
      suppressNextPopupCloseRef.current = true;
    }
    popup.setLatLng([loc.lat, loc.lng]).openOn(map);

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
  }, [selectedInfo, nearbyResults, language]);

  const focusStopById = useCallback(
    (placeId: string) => {
      const target = scopeStopsFlat.find((s) => s.place.id === placeId);
      const map = mapInstanceRef.current;
      if (!target) return false;
      if (map) {
        map.setView([target.location.lat, target.location.lng], Math.max(map.getZoom(), 13), {
          animate: false,
        });
      }
      setNearbyFocusPlaceId(placeId);
      setSelectedInfo({ kind: 'stop', item: target });
      return true;
    },
    [scopeStopsFlat]
  );

  useEffect(() => {
    if (!focusedStopRequest) return;
    pendingFocusRef.current = focusedStopRequest;
    suppressAutoFitRef.current = true;
    if (mapScope !== focusedStopRequest.dayNumber) {
      setMapScope(focusedStopRequest.dayNumber);
    } else if (focusStopById(focusedStopRequest.placeId)) {
      pendingFocusRef.current = null;
    }
  }, [focusedStopRequest]);

  useEffect(() => {
    const pending = pendingFocusRef.current;
    if (!pending || mapScope !== pending.dayNumber) return;
    if (focusStopById(pending.placeId)) {
      pendingFocusRef.current = null;
    }
  }, [scopeStopsFlat, mapScope, focusStopById]);

  const handleSearchNearby = useCallback(
    (
      categoryOverride?: NearbyCategoryId,
      focusPlaceIdOverride?: string,
      radiusOverride?: number
    ) => {
      const targetCategory = categoryOverride ?? nearbyCategory;
      const targetPlaceId = focusPlaceIdOverride ?? nearbyFocusPlaceId;
      const targetRadius = radiusOverride ?? nearbyRadiusMeters;
      const targetStop = scopeStopsFlat.find((s) => s.place.id === targetPlaceId);
      if (!targetStop) return;

      setNearbyCategory(targetCategory);
      setNearbyFocusPlaceId(targetPlaceId);
      setNearbyRadiusMeters(targetRadius);
      setNearbyHasSearched(true);

      const results = findNearbyTerceiraAttractions(
        targetStop.location,
        targetCategory,
        targetRadius,
        allItineraryPlaceIds,
        language
      );
      setNearbyResults(results);
      fitBoundsToStops(results.map((r) => r.location));
    },
    [
      nearbyCategory,
      nearbyFocusPlaceId,
      nearbyRadiusMeters,
      scopeStopsFlat,
      allItineraryPlaceIds,
      fitBoundsToStops,
      language,
    ]
  );

  const handleClearNearby = () => {
    setNearbyResults([]);
    setNearbyHasSearched(false);
    if (selectedInfo?.kind === 'nearby') {
      setSelectedInfo(null);
    }
    fitBoundsToStops();
  };

  const handleFocusLeg = (idx: number) => {
    const nextIdx = selectedLegIndex === idx ? null : idx;
    setSelectedLegIndex(nextIdx);
    const map = mapInstanceRef.current;
    if (nextIdx !== null && map && scopeStopsFlat[idx] && scopeStopsFlat[idx + 1]) {
      const a = scopeStopsFlat[idx].location;
      const b = scopeStopsFlat[idx + 1].location;
      map.fitBounds(
        L.latLngBounds([
          [a.lat, a.lng],
          [b.lat, b.lng],
        ]),
        { padding: [64, 64], maxZoom: 14 }
      );
    }
  };

  const externalDirectionsUrl = useMemo(() => {
    const stopsForUrl = isOverviewMode
      ? days.flatMap((d) => d.stops)
      : (activeDay?.stops ?? []);
    if (stopsForUrl.length === 0) {
      return buildGoogleMapsDirectionsUrl([], travelMode);
    }
    return buildGoogleMapsDirectionsUrl(
      stopsForUrl.slice(0, 10).map((s) => ({
        name: getLocalizedTerceiraPlace(s.place, language).name,
        location: s.place.coordinates,
      })),
      travelMode
    );
  }, [isOverviewMode, days, activeDay, travelMode, language]);

  const selectedStopIndex = useMemo(() => {
    if (selectedInfo?.kind !== 'stop') return -1;
    return scopeStopsFlat.findIndex((s) => s.place.id === selectedInfo.item.place.id);
  }, [selectedInfo, scopeStopsFlat]);

  if (days.length === 0) return null;

  const localizedPopupStopPlace =
    selectedInfo?.kind === 'stop'
      ? getLocalizedTerceiraPlace(selectedInfo.item.place, language)
      : null;

  return (
    <div
      id="mapa-roteiro"
      data-testid="itinerary-carto-map-section"
      className="scroll-mt-20 mt-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 print:hidden"
    >
      {/* Top Bar: Title + Day Switcher + External Navigation */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400 inline-flex items-center gap-1.5">
            <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{copy.kicker}</span>
          </p>
          <h3 className="mt-0.5 font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50">
            {isOverviewMode
              ? copy.overviewTitle(days.length)
              : copy.dayTitle(activeDay?.dayNumber ?? 1)}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {days.length > 1 && (
            <div
              role="group"
              aria-label={language === 'en' ? 'Select map view' : 'Selecionar visualização do mapa'}
              className="flex flex-wrap items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg"
            >
              <button
                type="button"
                onClick={() => {
                  setMapScope('overview');
                  onSelectDayTab('all');
                }}
                aria-pressed={isOverviewMode}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  isOverviewMode
                    ? 'bg-slate-900 dark:bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {copy.allDays}
              </button>
              {days.map((d) => {
                const isSelected = !isOverviewMode && d.dayNumber === activeDay?.dayNumber;
                return (
                  <button
                    key={d.dayNumber}
                    type="button"
                    onClick={() => {
                      setMapScope(d.dayNumber);
                      if (typeof activeDayTab === 'number') {
                        onSelectDayTab(d.dayNumber);
                      }
                    }}
                    aria-pressed={isSelected}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-700 dark:bg-blue-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {copy.dayLabel(d.dayNumber)}
                  </button>
                );
              })}
            </div>
          )}

          <a
            href={externalDirectionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <span>{copy.openGps}</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* CARTO Style Switcher, Travel Mode & Recenter Toolbar */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label={language === 'en' ? 'CARTO map style' : 'Estilo do mapa CARTO'}
            className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg"
          >
            <Layers
              className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 ml-1.5 mr-0.5 hidden sm:inline"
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

          {!isOverviewMode && (
            <div
              role="group"
              aria-label={language === 'en' ? 'Travel mode' : 'Modo de deslocação'}
              className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg"
            >
              <button
                type="button"
                onClick={() => setTravelMode('driving')}
                aria-pressed={travelMode === 'driving'}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  travelMode === 'driving'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Car className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{copy.driving}</span>
              </button>
              <button
                type="button"
                onClick={() => setTravelMode('walking')}
                aria-pressed={travelMode === 'walking'}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  travelMode === 'walking'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Footprints className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{copy.walking}</span>
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setSelectedLegIndex(null);
            fitBoundsToStops(nearbyResults.map((r) => r.location));
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer"
        >
          <LocateFixed
            className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400"
            aria-hidden="true"
          />
          <span>{copy.recenter}</span>
        </button>
      </div>

      {/* Route / Overview Status Strip */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
        {isOverviewMode ? (
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-medium text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5">
              <Route className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
              <span>{copy.overviewLegend}</span>
            </span>
            {days.map((d) => {
              const palette = getDayColor(d.dayNumber);
              return (
                <button
                  key={d.dayNumber}
                  type="button"
                  onClick={() => setMapScope(d.dayNumber)}
                  className="inline-flex items-center gap-1.5 hover:text-slate-950 dark:hover:text-white font-medium cursor-pointer"
                >
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${palette.dotClass} inline-block`}
                    aria-hidden="true"
                  />
                  <span>
                    {copy.dayLabel(d.dayNumber)} ({d.stops.length})
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3">
              {routeLoading ? (
                <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                  <Loader2
                    className="w-3.5 h-3.5 animate-spin text-blue-700 dark:text-blue-400"
                    aria-hidden="true"
                  />
                  <span>
                    {travelMode === 'walking' ? copy.calculatingWalking : copy.calculatingDriving}
                  </span>
                </span>
              ) : routeSummary ? (
                <span className="inline-flex flex-wrap items-center gap-2 font-medium text-slate-900 dark:text-slate-100">
                  {travelMode === 'walking' ? (
                    <Footprints
                      className="w-4 h-4 text-emerald-700 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <Car className="w-4 h-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                  )}
                  <span className="font-mono tabular-nums">
                    {formatDistanceKm(routeSummary.totalDistanceMeters, language)} ·{' '}
                    {formatDurationPt(routeSummary.totalDurationMillis, language)}{' '}
                    {travelMode === 'walking' ? copy.walkingSuffix : copy.drivingSuffix}
                  </span>
                  {routeSummary.isApproximate && (
                    <span className="px-2 py-0.5 text-[11px] font-normal bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800 rounded">
                      {copy.approxEstimate}
                    </span>
                  )}
                </span>
              ) : (activeDay?.stops.length ?? 0) === 1 ? (
                <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                  <MapPin
                    className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400"
                    aria-hidden="true"
                  />
                  <span>{copy.addOneMoreStop}</span>
                </span>
              ) : (
                <span>{copy.clickMarkersHint}</span>
              )}
            </div>

            {routeSummary && routeSummary.legs.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {routeSummary.legs.map((leg, idx) => {
                  const activeLeg = selectedLegIndex === idx;
                  return (
                    <button
                      key={`${leg.fromPlaceId}-${idx}`}
                      type="button"
                      onClick={() => handleFocusLeg(idx)}
                      title={`${leg.fromName} → ${leg.toName}`}
                      className={`px-2.5 py-1 text-[11px] font-mono rounded-md tabular-nums transition-colors cursor-pointer ${
                        activeLeg
                          ? 'bg-amber-500 text-white font-semibold'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {idx + 1}→{idx + 2}: {formatDistanceKm(leg.distanceMeters, language)} (
                      {formatDurationPt(leg.durationMillis, language)})
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Quick Clickable Stop Sequence Strip */}
      {scopeStopsFlat.length > 0 && (
        <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
          {scopeStopsFlat.map((item) => {
            const localized = getLocalizedTerceiraPlace(item.place, language);
            const isSelected =
              selectedInfo?.kind === 'stop' && selectedInfo.item.place.id === item.place.id;
            const isClosed = isPlaceTemporarilyClosed(item.place);
            const palette = getDayColor(item.dayNumber);
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => focusStopById(item.place.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'border-slate-900 dark:border-blue-500 bg-slate-900 dark:bg-blue-600 text-white'
                    : isClosed
                      ? 'border-amber-500 dark:border-amber-500/80 bg-amber-50 dark:bg-amber-950/70 text-amber-950 dark:text-amber-100 hover:bg-amber-100 dark:hover:bg-amber-900/70'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {isClosed ? (
                  <AlertTriangle
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isSelected ? 'text-amber-300' : 'text-amber-600 dark:text-amber-400'
                    }`}
                    aria-hidden="true"
                  />
                ) : (
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      isSelected ? 'bg-white' : palette.dotClass
                    }`}
                    aria-hidden="true"
                  />
                )}
                <span className="font-mono text-[11px] opacity-80">
                  {isOverviewMode
                    ? `D${item.dayNumber}.${item.stopIndexInDay + 1}`
                    : `${item.stopIndexInDay + 1}.`}
                </span>
                <span className="font-medium">{localized.name}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Main CARTO Map + Nearby Tourist Attractions */}
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 h-[430px] sm:h-[500px] w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 relative">
          <div
            ref={mapContainerRef}
            data-testid="carto-itinerary-canvas"
            className="w-full h-full"
          />
        </div>

        {/* Right Panel: Tourist-Only Nearby Discovery */}
        <div className="lg:col-span-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-4 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5">
                <Compass
                  className="w-4 h-4 text-teal-700 dark:text-teal-400"
                  aria-hidden="true"
                />
                <span>{copy.nearbyTitle}</span>
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{copy.nearbyDesc}</p>
            </div>
            {nearbyResults.length > 0 && (
              <button
                type="button"
                onClick={handleClearNearby}
                aria-label={
                  language === 'en'
                    ? 'Clear nearby map suggestions'
                    : 'Limpar sugestões próximas do mapa'
                }
                className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {scopeStopsFlat.length > 0 && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-8">
                  <label
                    htmlFor="nearby-stop-select"
                    className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1"
                  >
                    {copy.refStop}
                  </label>
                  <select
                    id="nearby-stop-select"
                    value={nearbyFocusPlaceId}
                    onChange={(e) => {
                      setNearbyFocusPlaceId(e.target.value);
                      focusStopById(e.target.value);
                    }}
                    className="w-full text-xs border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-2 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  >
                    {scopeStopsFlat.map((stop) => {
                      const stopName = getLocalizedTerceiraPlace(stop.place, language).name;
                      return (
                        <option key={stop.key} value={stop.place.id}>
                          {isOverviewMode
                            ? `${copy.dayLabel(stop.dayNumber)} · ${stopName}`
                            : `${stop.stopIndexInDay + 1}. ${stopName}`}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="sm:col-span-4">
                  <label
                    htmlFor="nearby-radius-select"
                    className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1"
                  >
                    {copy.radius}
                  </label>
                  <select
                    id="nearby-radius-select"
                    value={nearbyRadiusMeters}
                    onChange={(e) => {
                      const radius = Number(e.target.value);
                      setNearbyRadiusMeters(radius);
                      if (nearbyHasSearched) {
                        handleSearchNearby(nearbyCategory, nearbyFocusPlaceId, radius);
                      }
                    }}
                    className="w-full text-xs border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-2 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  >
                    {NEARBY_RADIUS_VALUES.map((meters) => (
                      <option key={meters} value={meters}>
                        {formatDecimalKm(meters / 1000, language)} km
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {nearbyCategories.map((cat) => {
                  const isActive = nearbyHasSearched && nearbyCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      disabled={!nearbyFocusPlaceId}
                      onClick={() => handleSearchNearby(cat.id)}
                      className={`px-2.5 py-2 text-xs font-medium rounded-lg border text-left transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        isActive
                          ? 'bg-teal-700 text-white border-teal-700'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {nearbyHasSearched && nearbyResults.length === 0 && (
            <div className="text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3 space-y-2">
              <p>{copy.noNearbyFound}</p>
              {nearbyRadiusMeters < 10000 && (
                <button
                  type="button"
                  onClick={() =>
                    handleSearchNearby(nearbyCategory, nearbyFocusPlaceId, 10000)
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-teal-200 dark:border-teal-800 rounded-md transition-colors cursor-pointer"
                >
                  {copy.expandRadius}
                </button>
              )}
            </div>
          )}

          {nearbyResults.length > 0 && (
            <ul className="space-y-2 max-h-[290px] overflow-y-auto pr-1">
              {nearbyResults.map((item) => {
                const isSelected =
                  selectedInfo?.kind === 'nearby' && selectedInfo.nearby.id === item.id;
                return (
                  <li
                    key={item.id}
                    className={`bg-white dark:bg-slate-900 border rounded-lg p-2.5 text-xs transition-colors ${
                      isSelected
                        ? 'border-teal-700 dark:border-teal-500 bg-teal-50/40 dark:bg-teal-950/40'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {item.terceiraPlace && (
                        <div className="w-12 h-12 rounded-md overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                          <PlaceImage
                            src={item.terceiraPlace.image}
                            alt={item.terceiraPlace.imageAlt}
                            title={item.displayName}
                            language={language}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => {
                            const map = mapInstanceRef.current;
                            if (map) {
                              map.setView([item.location.lat, item.location.lng], 14, {
                                animate: true,
                              });
                            }
                            setSelectedInfo({ kind: 'nearby', nearby: item });
                          }}
                          className="text-left font-semibold text-slate-900 dark:text-slate-100 hover:text-teal-700 dark:hover:text-teal-400 leading-snug cursor-pointer"
                        >
                          {item.displayName}
                        </button>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                          {item.description}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] text-teal-700 dark:text-teal-400 font-medium">
                            {item.categoryLabel} · {formatDistanceKm(item.distanceMeters, language)}
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            {item.terceiraPlace && onAddPlaceToDay && activeDay && (
                              <button
                                type="button"
                                onClick={() =>
                                  onAddPlaceToDay(item.terceiraPlace!, activeDay.dayNumber)
                                }
                                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                              >
                                <Plus className="w-3 h-3" aria-hidden="true" />
                                <span>{copy.dayLabel(activeDay.dayNumber)}</span>
                              </button>
                            )}
                            <a
                              href={buildGoogleMapsDirectionsToPlaceUrl(
                                item.displayName,
                                item.location,
                                travelMode
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
                            >
                              {copy.directions}
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Portal Popup Content rendered natively inside Leaflet Popup */}
      {popupContainerRef.current &&
        selectedInfo &&
        createPortal(
          selectedInfo.kind === 'stop' && localizedPopupStopPlace ? (
            <div className="w-[224px] sm:w-[248px] p-0.5 text-slate-900 dark:text-slate-100">
              <div className="h-16 sm:h-24 w-full rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 relative mb-1.5 sm:mb-2">
                <PlaceImage
                  src={localizedPopupStopPlace.image}
                  alt={localizedPopupStopPlace.imageAlt}
                  title={localizedPopupStopPlace.name}
                  language={language}
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-1 left-1 sm:bottom-1.5 sm:left-1.5 px-1.5 sm:px-2 py-0.5 rounded bg-slate-950/80 text-white text-[10px] font-mono">
                  {formatCurrencyEur(localizedPopupStopPlace.estimatedCostEur, language)} ·{' '}
                  {localizedPopupStopPlace.durationHours} h
                </span>
              </div>

              <p className="text-[11px] font-medium text-blue-700 dark:text-blue-400 leading-tight">
                {copy.dayLabel(selectedInfo.item.dayNumber)} ·{' '}
                {getSlotLabel(selectedInfo.item.slot, language)} ·{' '}
                {getPlaceTypeSingularLabel(
                  localizedPopupStopPlace.placeType,
                  language,
                  localizedPopupStopPlace.category
                )}
              </p>

              <h4 className="font-display font-bold text-[13px] sm:text-sm leading-snug text-slate-900 dark:text-slate-50 mt-0.5">
                {localizedPopupStopPlace.name}
              </h4>

              <p className="mt-0.5 sm:mt-1 text-[11px] text-slate-600 dark:text-slate-300 inline-flex items-center gap-1 leading-snug">
                <Accessibility
                  className="w-3 h-3 text-blue-700 dark:text-blue-400 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  {getMobilityLevelLabel(
                    localizedPopupStopPlace.accessibility.mobilityLevel,
                    language
                  )}
                  {localizedPopupStopPlace.accessibility.hasNearbyRestrooms ? ' · WC' : ''}
                  {localizedPopupStopPlace.accessibility.carAccessToView
                    ? ` · ${itCopy.carAccess}`
                    : ''}
                </span>
              </p>

              <div className="mt-1.5 sm:mt-2.5 flex flex-wrap items-center gap-1 sm:gap-1.5">
                <button
                  type="button"
                  onClick={() => onInspectPhoto(selectedInfo.item.place)}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-slate-900 dark:bg-slate-700 text-white rounded hover:bg-slate-800 dark:hover:bg-slate-600 cursor-pointer"
                >
                  <Maximize2 className="w-3 h-3" aria-hidden="true" />
                  <span>{copy.viewPhoto}</span>
                </button>

                <a
                  href={buildGoogleMapsDirectionsToPlaceUrl(
                    localizedPopupStopPlace.name,
                    selectedInfo.item.location,
                    travelMode
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="carto-popup-link-primary inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-blue-50 dark:bg-blue-950/60 rounded hover:bg-blue-100 dark:hover:bg-blue-900/60"
                >
                  <Navigation className="w-3 h-3" aria-hidden="true" />
                  <span>{copy.directions}</span>
                </a>

                <button
                  type="button"
                  onClick={() =>
                    handleSearchNearby(nearbyCategory, selectedInfo.item.place.id)
                  }
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 rounded hover:bg-teal-100 dark:hover:bg-teal-900/60 cursor-pointer"
                >
                  <Compass className="w-3 h-3" aria-hidden="true" />
                  <span>{copy.nearbyBtn}</span>
                </button>

                <a
                  href={buildOpenStreetMapUrl(selectedInfo.item.location)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="carto-popup-link-muted inline-flex items-center gap-0.5 px-1.5 py-1 text-[11px] font-medium hover:text-blue-700 dark:hover:text-blue-400 underline"
                >
                  <span>OSM</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              </div>

              {scopeStopsFlat.length > 1 && selectedStopIndex >= 0 && (
                <div className="mt-1.5 pt-1.5 sm:mt-2.5 sm:pt-2 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between text-[11px]">
                  <button
                    type="button"
                    disabled={selectedStopIndex === 0}
                    onClick={() => {
                      const prev = scopeStopsFlat[selectedStopIndex - 1];
                      if (prev) focusStopById(prev.place.id);
                    }}
                    className="inline-flex items-center gap-0.5 text-slate-700 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-400 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{copy.previous}</span>
                  </button>
                  <span className="font-mono text-slate-400 dark:text-slate-500">
                    {selectedStopIndex + 1} / {scopeStopsFlat.length}
                  </span>
                  <button
                    type="button"
                    disabled={selectedStopIndex >= scopeStopsFlat.length - 1}
                    onClick={() => {
                      const next = scopeStopsFlat[selectedStopIndex + 1];
                      if (next) focusStopById(next.place.id);
                    }}
                    className="inline-flex items-center gap-0.5 text-slate-700 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-400 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span>{copy.next}</span>
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          ) : selectedInfo.kind === 'nearby' ? (
            <div className="w-[220px] sm:w-[242px] p-0.5 text-slate-900 dark:text-slate-100">
              {selectedInfo.nearby.terceiraPlace && (
                <div className="h-16 sm:h-22 w-full rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 mb-1.5 sm:mb-2">
                  <PlaceImage
                    src={selectedInfo.nearby.terceiraPlace.image}
                    alt={selectedInfo.nearby.terceiraPlace.imageAlt}
                    title={selectedInfo.nearby.displayName}
                    language={language}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-medium text-teal-700 dark:text-teal-400">
                  {selectedInfo.nearby.categoryLabel}
                </p>
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  {formatDistanceKm(selectedInfo.nearby.distanceMeters, language)}
                </span>
              </div>
              <h4 className="font-display font-bold text-sm text-slate-900 dark:text-slate-50 mt-0.5">
                {selectedInfo.nearby.displayName}
              </h4>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-snug">
                {selectedInfo.nearby.description}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {selectedInfo.nearby.terceiraPlace && (
                  <button
                    type="button"
                    onClick={() => onInspectPhoto(selectedInfo.nearby.terceiraPlace!)}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-slate-900 dark:bg-slate-700 text-white rounded hover:bg-slate-800 dark:hover:bg-slate-600 cursor-pointer"
                  >
                    <Maximize2 className="w-3 h-3" aria-hidden="true" />
                    <span>{copy.viewPhoto}</span>
                  </button>
                )}
                {selectedInfo.nearby.terceiraPlace && onAddPlaceToDay && activeDay && (
                  <button
                    type="button"
                    onClick={() =>
                      onAddPlaceToDay(
                        selectedInfo.nearby.terceiraPlace!,
                        activeDay.dayNumber
                      )
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 rounded hover:bg-emerald-100 dark:hover:bg-emerald-900/60 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" aria-hidden="true" />
                    <span>{copy.dayLabel(activeDay.dayNumber)}</span>
                  </button>
                )}
                <a
                  href={buildGoogleMapsDirectionsToPlaceUrl(
                    selectedInfo.nearby.displayName,
                    selectedInfo.nearby.location,
                    travelMode
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="carto-popup-link-primary inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-blue-50 dark:bg-blue-950/60 rounded hover:bg-blue-100 dark:hover:bg-blue-900/60"
                >
                  <Navigation className="w-3 h-3" aria-hidden="true" />
                  <span>{copy.directions}</span>
                </a>
                <a
                  href={buildOpenStreetMapUrl(selectedInfo.nearby.location)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="carto-popup-link-muted inline-flex items-center gap-0.5 text-[11px] font-medium hover:text-blue-700 dark:hover:text-blue-400 underline"
                >
                  <span>OSM</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          ) : null,
          popupContainerRef.current
        )}
    </div>
  );
}
