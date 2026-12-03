import assert from 'node:assert/strict';
import test from 'node:test';
import { TERCEIRA_PLACES } from '../data/terceiraPlaces';
import {
  buildCartoTileUrl,
  buildFallbackRouteSummary,
  buildGoogleMapsDirectionsToPlaceUrl,
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsPlaceSearchUrl,
  buildOpenStreetMapUrl,
  CARTO_BASEMAP_STYLES,
  computePopupPanOffset,
  findNearbyTerceiraAttractions,
  formatDistanceKm,
  formatDurationPt,
  getRouteCacheKey,
  parseOsrmRouteResponse,
} from './cartoMaps';

test('buildCartoTileUrl constructs CARTO raster URLs with optional API key for all styles', () => {
  for (const style of CARTO_BASEMAP_STYLES) {
    const withKey = buildCartoTileUrl(style.id, 'cb1_test_key');
    assert.ok(withKey.startsWith('https://{s}.basemaps.cartocdn.com/rastertiles/'));
    assert.ok(withKey.includes(style.rasterPath));
    assert.ok(withKey.endsWith('?key=cb1_test_key'));

    const withoutKey = buildCartoTileUrl(style.id);
    assert.equal(withoutKey.includes('?key='), false);
  }
});

test('formatDistanceKm and formatDurationPt format metrics cleanly in Portuguese', () => {
  assert.equal(formatDistanceKm(850), '850 m');
  assert.equal(formatDistanceKm(12430), '12,4 km');
  assert.equal(formatDurationPt(18 * 60000), '18 min');
  assert.equal(formatDurationPt(75 * 60000), '1 h 15 min');
});

test('external navigation URL builders produce valid Google Maps and OSM URLs', () => {
  const searchUrl = buildGoogleMapsPlaceSearchUrl('Algar do Carvão');
  assert.ok(searchUrl.startsWith('https://www.google.com/maps/search/?'));
  assert.ok(searchUrl.includes('Algar+do+Carv'));

  const toPlaceUrl = buildGoogleMapsDirectionsToPlaceUrl(
    'Serra do Cume',
    { lat: 38.704, lng: -27.105 },
    'driving'
  );
  assert.ok(toPlaceUrl.includes('destination=38.704%2C-27.105'));

  const multiStopUrl = buildGoogleMapsDirectionsUrl([
    { name: 'Serra do Cume', location: { lat: 38.704, lng: -27.105 } },
    { name: 'Algar do Carvão', location: { lat: 38.728, lng: -27.215 } },
    { name: 'Biscoitos', location: { lat: 38.802, lng: -27.258 } },
  ]);
  assert.ok(multiStopUrl.includes('waypoints=38.728%2C-27.215'));

  const osmUrl = buildOpenStreetMapUrl({ lat: 38.728, lng: -27.215 }, 15);
  assert.ok(osmUrl.includes('openstreetmap.org'));
  assert.ok(osmUrl.includes('38.72800'));
});

test('parseOsrmRouteResponse converts GeoJSON coordinates and adjusts walking durations', () => {
  const stops = TERCEIRA_PLACES.slice(0, 2).map((place) => ({
    place,
    location: place.coordinates,
  }));
  const mockOsrm = {
    code: 'Ok',
    routes: [
      {
        distance: 4400,
        duration: 360, // 6 min driving
        geometry: {
          coordinates: [
            [stops[0].location.lng, stops[0].location.lat],
            [-27.15, 38.715],
            [stops[1].location.lng, stops[1].location.lat],
          ] as Array<[number, number]>,
        },
        legs: [{ distance: 4400, duration: 360 }],
      },
    ],
  };

  const driving = parseOsrmRouteResponse(mockOsrm, stops, 'driving');
  const walking = parseOsrmRouteResponse(mockOsrm, stops, 'walking');
  assert.ok(driving && walking);
  assert.equal(driving.isApproximate, false);
  assert.equal(driving.totalDistanceMeters, 4400);
  assert.equal(driving.totalDurationMillis, 360000);
  assert.equal(driving.fullPath.length, 3);
  assert.ok(walking.totalDurationMillis > driving.totalDurationMillis * 5);
});

test('buildFallbackRouteSummary computes approximate legs and distinct cache keys', () => {
  const stops = TERCEIRA_PLACES.slice(0, 3).map((place) => ({
    place,
    location: place.coordinates,
  }));
  const fallback = buildFallbackRouteSummary(stops, 'driving');
  assert.ok(fallback);
  assert.equal(fallback.isApproximate, true);
  assert.equal(fallback.legs.length, 2);
  assert.notEqual(
    getRouteCacheKey(
      stops.map((s) => ({ placeId: s.place.id, location: s.location })),
      'driving'
    ),
    getRouteCacheKey(
      stops.map((s) => ({ placeId: s.place.id, location: s.location })),
      'walking'
    )
  );
});

test('findNearbyTerceiraAttractions returns tourist-only spots sorted by distance and excludes itinerary stops and closed venues', () => {
  const angra = TERCEIRA_PLACES.find((p) => p.id === 'angra-do-heroismo')!;
  const results = findNearbyTerceiraAttractions(
    angra.coordinates,
    'museums_heritage',
    4000,
    ['angra-do-heroismo']
  );
  assert.ok(results.length > 0);
  assert.equal(
    results.some((r) => r.id === 'angra-do-heroismo'),
    false
  );
  assert.equal(
    results.some((r) => r.id === 'mercado-duque-braganca'),
    false
  );
  for (let i = 1; i < results.length; i++) {
    assert.ok(results[i - 1].distanceMeters <= results[i].distanceMeters);
  }
});

test('buildGoogleMapsPlaceSearchUrl embeds synced coordinates when provided and nearby gems reflect real distances', () => {
  const urlWithCoords = buildGoogleMapsPlaceSearchUrl('Serra do Cume', {
    lat: 38.7095,
    lng: -27.1124,
  });
  assert.ok(urlWithCoords.includes('38.709500%2C-27.112400'));

  const salga = TERCEIRA_PLACES.find((p) => p.id === 'baia-da-salga')!;
  const nearSalga = findNearbyTerceiraAttractions(salga.coordinates, 'nature_parks', 2500, [
    'baia-da-salga',
  ]);
  const grutaAgulhas = nearSalga.find((r) => r.id === 'gem-gruta-agulhas');
  assert.ok(grutaAgulhas, 'Gruta das Agulhas should be near Baía da Salga after coordinate sync');
  assert.ok(grutaAgulhas.distanceMeters < 2000);

  const lagoaPatas = TERCEIRA_PLACES.find((p) => p.id === 'lagoa-das-patas')!;
  const nearLagoa = findNearbyTerceiraAttractions(lagoaPatas.coordinates, 'museums_heritage', 4000, [
    'lagoa-das-patas',
  ]);
  const cisb = nearLagoa.find((r) => r.id === 'gem-cisb');
  assert.ok(cisb, 'CISB Serra de Santa Bárbara should be near Lagoa das Patas');
});

test('computePopupPanOffset returns exact pan offsets when Leaflet popup clips container edges', () => {
  const container = { left: 20, right: 370, top: 100, bottom: 530, width: 350, height: 430 };

  // Popup comfortably inside padding
  assert.deepEqual(
    computePopupPanOffset({ left: 60, right: 290, top: 130, bottom: 420, width: 230, height: 290 }, container, 14),
    { dx: 0, dy: 0 }
  );

  // Popup clipped at top and right edge on mobile
  assert.deepEqual(
    computePopupPanOffset({ left: 140, right: 382, top: 74, bottom: 390, width: 242, height: 316 }, container, 14),
    { dx: 26, dy: -40 }
  );
});


