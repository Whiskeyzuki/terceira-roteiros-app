import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import L from 'leaflet';
import {
  Accessibility,
  AlertTriangle,
  Check,
  ExternalLink,
  Layers,
  LocateFixed,
  MapPin,
  Maximize2,
  Navigation,
  Plus,
} from 'lucide-react';
import { isPlaceTemporarilyClosed } from '../data/terceiraPlaces';
import {
  getLocalizedTerceiraPlace,
  getMobilityLevelLabel,
  getPlaceTypeSingularLabel,
  getZoneLabel,
} from '../data/terceiraPlacesEn';
import { IslandZone, TerceiraPlace } from '../types/terceira';
import {
  buildCartoTileUrl,
  buildGoogleMapsDirectionsToPlaceUrl,
  buildOpenStreetMapUrl,
  CARTO_ATTRIBUTION,
  CARTO_BASEMAP_STYLES,
  CartoBasemapStyle,
  computePopupPanOffset,
  LatLngPoint,
  TERCEIRA_MAP_CENTER,
} from '../utils/cartoMaps';
import { formatCurrencyEur, UI_TEXT } from '../utils/i18n';
import { AppLanguage, AppTheme, getBasemapForTheme } from '../utils/settings';
import { PlaceImage } from './PlaceImage';

interface ExploreCartoMapProps {
  places: TerceiraPlace[];
  placeDayAssignments: Record<string, number>;
  activeDayNumber: number;
  hasActiveItinerary: boolean;
  cartoApiKey: string;
  language: AppLanguage;
  theme: AppTheme;
  syncMapWithTheme: boolean;
  onInspectPhoto: (place: TerceiraPlace) => void;
  onAddPlaceToDay: (place: TerceiraPlace, dayNumber: number) => void;
}

const ZONE_QUICK_VIEW_COORDS: {
  id: IslandZone | 'all';
  center?: LatLngPoint;
  zoom?: number;
}[] = [
  { id: 'all' },
  { id: 'Angra do Heroísmo', center: { lat: 38.655, lng: -27.222 }, zoom: 14 },
  { id: 'Interior & Serra', center: { lat: 38.729, lng: -27.265 }, zoom: 12 },
  { id: 'Biscoitos & Norte', center: { lat: 38.785, lng: -27.275 }, zoom: 12 },
  { id: 'Praia da Vitória', center: { lat: 38.695, lng: -27.08 }, zoom: 12 },
];

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function createExploreDivIcon(
  placeName: string,
  assignedDay: number | undefined,
  isSelected: boolean,
  isClosed: boolean
): L.DivIcon {
  const bg = isSelected
    ? '#0f172a'
    : isClosed
      ? '#64748b'
      : assignedDay
        ? '#047857'
        : '#1d4ed8';
  const ring = isSelected
    ? 'box-shadow:0 0 0 4px rgba(15,23,42,0.25),0 4px 10px rgba(15,23,42,0.3);'
    : 'box-shadow:0 3px 8px rgba(15,23,42,0.28);';
  const sizeStyle = assignedDay
    ? 'padding:0 7px;height:28px;font-size:10px;'
    : 'width:28px;height:28px;';
  const inner = isClosed
    ? `<span style="font-size:12px;line-height:1;">!</span>`
    : assignedDay
      ? `D${assignedDay}`
      : `<span style="width:7px;height:7px;border-radius:9999px;background:#ffffff;"></span>`;

  return L.divIcon({
    className: 'terceira-div-icon',
    iconSize: [assignedDay ? 36 : 28, 34],
    iconAnchor: [assignedDay ? 18 : 14, 32],
    popupAnchor: [0, -30],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;cursor:pointer;" title="${escapeHtml(placeName)}">
        <div style="display:flex;align-items:center;justify-content:center;${sizeStyle}border-radius:9999px;background:${bg};border:2px solid ${isClosed ? '#fbbf24' : '#ffffff'};color:#ffffff;font-family:'JetBrains Mono',monospace;font-weight:700;${ring}transform:${isSelected ? 'scale(1.14)' : 'scale(1)'};transition:transform 140ms ease;">
          ${inner}
        </div>
        <div style="width:0;height:0;border-left:4px solid transparent;border-right:4px solid transparent;border-top:5px solid ${bg};margin-top:-1px;"></div>
      </div>
    `,
  });
}

export function ExploreCartoMap({
  places,
  placeDayAssignments,
  activeDayNumber,
  hasActiveItinerary,
  cartoApiKey,
  language,
  theme,
  syncMapWithTheme,
  onInspectPhoto,
  onAddPlaceToDay,
}: ExploreCartoMapProps) {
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
  const [activeZoneJump, setActiveZoneJump] = useState<IslandZone | 'all'>('all');
  const [selectedPlace, setSelectedPlace] = useState<TerceiraPlace | null>(null);

  const copy = UI_TEXT[language].maps;
  const carLabel = UI_TEXT[language].itinerary.carAccess;

  const zoneQuickViews = useMemo(
    () =>
      ZONE_QUICK_VIEW_COORDS.map((z) => ({
        ...z,
        label:
          z.id === 'all'
            ? copy.allIsland
            : z.id === 'Angra do Heroísmo'
              ? 'Angra'
              : getZoneLabel(z.id, language),
      })),
    [copy.allIsland, language]
  );

  // Automatically sync CARTO basemap when theme or sync preference changes
  useEffect(() => {
    if (syncMapWithTheme) {
      setBasemapStyle(getBasemapForTheme(theme));
    }
  }, [theme, syncMapWithTheme]);

  const placesKey = useMemo(() => places.map((p) => p.id).join(','), [places]);

  useEffect(() => {
    setSelectedPlace(null);
    setActiveZoneJump('all');
  }, [placesKey]);

  // Initialize Leaflet Map once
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
      setSelectedPlace(null);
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

  // Update CARTO Basemap style seamlessly
  useEffect(() => {
    if (!tileLayerRef.current) return;
    tileLayerRef.current.setUrl(buildCartoTileUrl(basemapStyle, cartoApiKey));
  }, [basemapStyle, cartoApiKey]);

  const fitBoundsToPlaces = useCallback(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (places.length === 0) {
      map.setView([TERCEIRA_MAP_CENTER.lat, TERCEIRA_MAP_CENTER.lng], 11);
      return;
    }
    if (places.length === 1) {
      map.setView([places[0].coordinates.lat, places[0].coordinates.lng], 13);
      return;
    }
    const bounds = L.latLngBounds(
      places.map((p) => [p.coordinates.lat, p.coordinates.lng] as L.LatLngExpression)
    );
    map.fitBounds(bounds, { padding: [44, 44], maxZoom: 14 });
  }, [places]);

  useEffect(() => {
    fitBoundsToPlaces();
  }, [placesKey, fitBoundsToPlaces]);

  // Draw markers
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    for (const place of places) {
      const localized = getLocalizedTerceiraPlace(place, language);
      const isSelected = selectedPlace?.id === place.id;
      const assignedDay = placeDayAssignments[place.id];
      const isClosed = isPlaceTemporarilyClosed(place);
      const marker = L.marker([place.coordinates.lat, place.coordinates.lng], {
        icon: createExploreDivIcon(localized.name, assignedDay, isSelected, isClosed),
        zIndexOffset: isSelected ? 1000 : assignedDay ? 220 : isClosed ? 40 : 100,
      });

      marker.on('click', () => {
        setSelectedPlace(place);
      });

      marker.addTo(layer);
    }
  }, [places, placeDayAssignments, selectedPlace, language]);

  // Sync Popup with selectedPlace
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
    popup
      .setLatLng([selectedPlace.coordinates.lat, selectedPlace.coordinates.lng])
      .openOn(map);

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
  }, [selectedPlace, language]);

  const handleFocusDirectoryItem = (place: TerceiraPlace) => {
    const map = mapInstanceRef.current;
    if (map) {
      map.setView([place.coordinates.lat, place.coordinates.lng], Math.max(map.getZoom(), 13), {
        animate: false,
      });
    }
    setSelectedPlace(place);
  };

  const handleZoneJump = (zone: (typeof zoneQuickViews)[number]) => {
    setActiveZoneJump(zone.id);
    const map = mapInstanceRef.current;
    if (!map) return;
    if (zone.id === 'all' || !zone.center) {
      fitBoundsToPlaces();
      return;
    }
    map.setView([zone.center.lat, zone.center.lng], zone.zoom ?? 13, { animate: true });
  };

  const localizedSelected = selectedPlace
    ? getLocalizedTerceiraPlace(selectedPlace, language)
    : null;

  return (
    <div
      data-testid="explore-carto-map-section"
      className="mt-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5"
    >
      {/* Legend, CARTO Style Switcher & Recenter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-700 inline-block" aria-hidden="true" />
            <span>{copy.exploreLegendPlace}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full bg-emerald-700 inline-block"
              aria-hidden="true"
            />
            <span>{copy.exploreLegendIncluded}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full bg-slate-500 ring-1 ring-amber-400 inline-block"
              aria-hidden="true"
            />
            <span>{copy.exploreLegendClosed}</span>
          </span>
          <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            {copy.explorePointsCount(places.length)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label={language === 'en' ? 'CARTO map style' : 'Estilo do mapa CARTO'}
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
            onClick={() => handleZoneJump(zoneQuickViews[0])}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            <LocateFixed
              className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400"
              aria-hidden="true"
            />
            <span>{copy.centerIsland}</span>
          </button>
        </div>
      </div>

      {/* Quick Zone Focus Strip */}
      <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mr-1 whitespace-nowrap">
          {copy.zoomZone}
        </span>
        {zoneQuickViews.map((zone) => {
          const active = activeZoneJump === zone.id;
          return (
            <button
              key={zone.id}
              type="button"
              onClick={() => handleZoneJump(zone)}
              aria-pressed={active}
              className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600'
                  : 'bg-white dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {zone.label}
            </button>
          );
        })}
      </div>

      <div className="mt-3 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 h-[430px] sm:h-[520px] w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800">
          <div
            ref={mapContainerRef}
            data-testid="carto-explore-canvas"
            className="w-full h-full"
          />
        </div>

        {/* Synchronized Scrollable Island Stop Directory */}
        <div className="lg:col-span-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-3 flex flex-col gap-2.5 lg:h-[520px]">
          <div className="px-1 flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5">
              <MapPin
                className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400"
                aria-hidden="true"
              />
              <span>{copy.placesOnMap(places.length)}</span>
            </p>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {copy.tapToFocus}
            </span>
          </div>

          <ul
            aria-label={copy.placesOnMap(places.length)}
            className="space-y-2 overflow-y-auto pr-1 flex-1 max-h-[320px] lg:max-h-none"
          >
            {places.map((place) => {
              const localized = getLocalizedTerceiraPlace(place, language);
              const isSelected = selectedPlace?.id === place.id;
              const assignedDay = placeDayAssignments[place.id];
              const isClosed = isPlaceTemporarilyClosed(place);

              return (
                <li key={place.id}>
                  <button
                    type="button"
                    onClick={() => handleFocusDirectoryItem(place)}
                    className={`w-full text-left p-2.5 rounded-lg border transition-colors flex items-start gap-2.5 cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900 dark:bg-blue-600 border-slate-900 dark:border-blue-500 text-white'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    <div className="w-12 h-12 rounded-md overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                      <PlaceImage
                        src={localized.image}
                        alt={localized.imageAlt}
                        title={localized.name}
                        language={language}
                        className={`w-full h-full object-cover ${isClosed ? 'opacity-70 grayscale-[25%]' : ''}`}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs font-semibold leading-snug truncate ${
                          isSelected ? 'text-white' : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {localized.name}
                      </p>
                      <p
                        className={`text-[11px] mt-0.5 truncate ${
                          isSelected ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {getZoneLabel(localized.zone, language)} ·{' '}
                        {getPlaceTypeSingularLabel(
                          localized.placeType,
                          language,
                          localized.category
                        )}
                      </p>
                      <div className="mt-1 flex items-center justify-between text-[11px] font-mono tabular-nums">
                        <span
                          className={
                            isSelected ? 'text-slate-100' : 'text-slate-600 dark:text-slate-300'
                          }
                        >
                          {formatCurrencyEur(localized.estimatedCostEur, language)}
                        </span>
                        {isClosed ? (
                          <span
                            className={`font-sans font-semibold text-[10px] ${
                              isSelected ? 'text-amber-200' : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {copy.closedBtn}
                          </span>
                        ) : assignedDay ? (
                          <span
                            className={`font-sans font-medium ${
                              isSelected
                                ? 'text-emerald-200'
                                : 'text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            {UI_TEXT[language].explore.inDay(assignedDay)}
                          </span>
                        ) : (
                          <span
                            className={`font-sans text-[10px] ${
                              isSelected ? 'text-slate-200' : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {getMobilityLevelLabel(
                              localized.accessibility.mobilityLevel,
                              language
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Portal Popup Content rendered natively inside Leaflet Popup */}
      {popupContainerRef.current &&
        selectedPlace &&
        localizedSelected &&
        createPortal(
          <div className="w-[224px] sm:w-[248px] p-0.5 text-slate-900 dark:text-slate-100">
            <div className="h-16 sm:h-24 w-full rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 relative mb-1.5 sm:mb-2">
              <PlaceImage
                src={localizedSelected.image}
                alt={localizedSelected.imageAlt}
                title={localizedSelected.name}
                language={language}
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-1 left-1 sm:bottom-1.5 sm:left-1.5 px-1.5 sm:px-2 py-0.5 rounded bg-slate-950/80 text-white text-[10px] font-mono">
                {formatCurrencyEur(localizedSelected.estimatedCostEur, language)} ·{' '}
                {localizedSelected.durationHours} h
              </span>
            </div>

            <p className="text-[11px] font-medium text-blue-700 dark:text-blue-400 leading-tight">
              {getZoneLabel(localizedSelected.zone, language)} ·{' '}
              {getPlaceTypeSingularLabel(
                localizedSelected.placeType,
                language,
                localizedSelected.category
              )}
            </p>

            <h3 className="font-display font-bold text-[13px] sm:text-sm text-slate-900 dark:text-slate-50 mt-0.5 leading-snug">
              {localizedSelected.name}
            </h3>

            {isPlaceTemporarilyClosed(selectedPlace) && (
              <p className="mt-1 sm:mt-1.5 inline-flex items-start gap-1 text-[11px] font-medium text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 rounded px-2 py-0.5 sm:py-1 leading-snug">
                <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{localizedSelected.closureNote ?? copy.closedBtn}</span>
              </p>
            )}

            <p className="mt-0.5 sm:mt-1 text-[11px] text-slate-600 dark:text-slate-300 inline-flex items-center gap-1 leading-snug">
              <Accessibility
                className="w-3 h-3 text-blue-700 dark:text-blue-400 shrink-0"
                aria-hidden="true"
              />
              <span>
                {getMobilityLevelLabel(localizedSelected.accessibility.mobilityLevel, language)}
                {localizedSelected.accessibility.carAccessToView ? ` · ${carLabel}` : ''}
              </span>
            </p>

            <div className="mt-1.5 sm:mt-2.5 flex flex-wrap items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                onClick={() => onInspectPhoto(selectedPlace)}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-slate-900 dark:bg-slate-700 text-white rounded hover:bg-slate-800 dark:hover:bg-slate-600 cursor-pointer"
              >
                <Maximize2 className="w-3 h-3" aria-hidden="true" />
                <span>{copy.viewPhoto}</span>
              </button>

              {placeDayAssignments[selectedPlace.id] ? (
                <span className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 rounded">
                  <Check className="w-3 h-3" aria-hidden="true" />
                  {copy.dayLabel(placeDayAssignments[selectedPlace.id])}
                </span>
              ) : isPlaceTemporarilyClosed(selectedPlace) ? (
                <button
                  type="button"
                  onClick={() => onAddPlaceToDay(selectedPlace, activeDayNumber)}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-amber-950 dark:text-amber-100 bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/80 dark:hover:bg-amber-900/80 border border-amber-400 dark:border-amber-600 rounded cursor-pointer"
                >
                  <AlertTriangle className="w-3 h-3 text-amber-700 dark:text-amber-300" aria-hidden="true" />
                  <span>{UI_TEXT[language].explore.addClosedWithWarning}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onAddPlaceToDay(selectedPlace, activeDayNumber)}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded cursor-pointer"
                >
                  <Plus className="w-3 h-3" aria-hidden="true" />
                  <span>
                    {hasActiveItinerary ? copy.dayLabel(activeDayNumber) : copy.startBtn}
                  </span>
                </button>
              )}

              <a
                href={buildGoogleMapsDirectionsToPlaceUrl(
                  localizedSelected.name,
                  localizedSelected.coordinates
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="carto-popup-link-primary inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded"
              >
                <Navigation className="w-3 h-3" aria-hidden="true" />
                <span>{copy.directions}</span>
              </a>

              <a
                href={buildOpenStreetMapUrl(localizedSelected.coordinates)}
                target="_blank"
                rel="noopener noreferrer"
                className="carto-popup-link-muted inline-flex items-center gap-0.5 px-1.5 py-1 text-[11px] font-medium hover:text-blue-700 dark:hover:text-blue-400 underline"
              >
                <span>OSM</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
          </div>,
          popupContainerRef.current
        )}
    </div>
  );
}
