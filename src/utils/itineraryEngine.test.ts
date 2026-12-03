import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { getActivePlaces, isPlaceTemporarilyClosed, TERCEIRA_PLACES } from '../data/terceiraPlaces';
import { getLocalizedTerceiraPlace } from '../data/terceiraPlacesEn';
import {
  addPlaceToItineraryDay,
  buildBatchRainPlanBUpdates,
  buildCustomizedPlanBDay,
  buildRainyDayPlanBPreview,
  computePathDistanceKm,
  createCustomItineraryWithPlace,
  generateTerceiraItinerary,
  getAvailablePlacesForItinerary,
  getClosedStopsInItinerary,
  getCompatiblePlaces,
  getDistanceBetweenPlacesKm,
  getPlaceCompatibility,
  moveStopWithinDay,
  orderPlacesByShortestPath,
  removeClosedStopsFromItinerary,
  removeStopFromItinerary,
  sortPlacesByProximityToDay,
  swapStopPlace,
  validatePreferences,
} from './itineraryEngine';

test('validatePreferences catches invalid days, budget, or empty interests', () => {
  assert.ok(
    validatePreferences({
      days: 0,
      budgetTier: 'balanced',
      maxTotalBudgetEur: 100,
      interests: ['volcanoes'],
      pace: 'moderate',
    })
  );

  assert.ok(
    validatePreferences({
      days: 3,
      budgetTier: 'balanced',
      maxTotalBudgetEur: 100,
      interests: [],
      pace: 'moderate',
    })
  );

  assert.equal(
    validatePreferences({
      days: 3,
      budgetTier: 'balanced',
      maxTotalBudgetEur: 120,
      interests: ['volcanoes', 'ocean'],
      pace: 'moderate',
    }),
    null
  );
});

test('generateTerceiraItinerary creates exact requested days and includes only Terceira places', () => {
  const itinerary = generateTerceiraItinerary({
    days: 3,
    budgetTier: 'balanced',
    maxTotalBudgetEur: 150,
    interests: ['volcanoes', 'ocean', 'viewpoints'],
    pace: 'moderate',
  });

  assert.equal(itinerary.days.length, 3);
  assert.equal(itinerary.totalStops, 9);
  const validIds = new Set(TERCEIRA_PLACES.map((p) => p.id));
  const seenIds = new Set<string>();
  for (const day of itinerary.days) {
    assert.ok(day.stops.length >= 1);
    assert.ok(day.estimatedTravelKm >= 0);
    for (const stop of day.stops) {
      assert.ok(validIds.has(stop.place.id));
      assert.equal(seenIds.has(stop.place.id), false);
      seenIds.add(stop.place.id);
    }
  }
});

test('generateTerceiraItinerary respects zero/ultra-low economic budget by prioritizing free places', () => {
  const itinerary = generateTerceiraItinerary({
    days: 2,
    budgetTier: 'economic',
    maxTotalBudgetEur: 0,
    interests: ['viewpoints', 'ocean', 'gastronomy'],
    pace: 'moderate',
  });

  assert.equal(itinerary.days.length, 2);
  assert.equal(itinerary.totalEstimatedCostEur, 0);
  assert.equal(itinerary.budgetStatus, 'within');
});

test('TERCEIRA_PLACES excludes restaurants, has 41 unique places, valid coordinates and real local photos', () => {
  assert.equal(TERCEIRA_PLACES.length, 41);
  const ids = new Set(TERCEIRA_PLACES.map((p) => p.id));
  assert.equal(ids.size, TERCEIRA_PLACES.length);
  assert.equal(ids.has('alcatra-tradicional'), false);
  assert.equal(ids.has('gruta-do-natal'), true);
  assert.equal(ids.has('miradouro-raminho'), true);
  assert.equal(ids.has('porto-martins'), true);
  assert.equal(ids.has('serra-santa-barbara'), true);
  assert.equal(ids.has('paul-praia-vitoria'), true);
  assert.equal(ids.has('igreja-da-misericordia'), true);
  assert.equal(ids.has('queijaria-vaquinha'), true);
  assert.equal(ids.has('mercado-duque-braganca'), true);

  for (const place of TERCEIRA_PLACES) {
    assert.equal(
      /tasca|restaurante/i.test(place.name),
      false,
      `Place "${place.name}" should not be a restaurant`
    );
    assert.ok(
      place.coordinates.lat >= 38.6 && place.coordinates.lat <= 38.85,
      `Invalid latitude for ${place.id}`
    );
    assert.ok(
      place.coordinates.lng >= -27.45 && place.coordinates.lng <= -27.0,
      `Invalid longitude for ${place.id}`
    );
    assert.ok(place.image.startsWith('/images/terceira/'), `Expected local image path for ${place.id}`);
    const filePath = path.resolve(process.cwd(), 'public', place.image.slice(1));
    assert.ok(fs.existsSync(filePath), `Missing image asset for ${place.id}: ${filePath}`);
    assert.ok(fs.statSync(filePath).size > 10000, `Image asset too small for ${place.id}`);
  }
});

test('prioritizes selected interests such as gastronomy (wine/dairy heritage) and heritage while excluding closed venues', () => {
  const itinerary = generateTerceiraItinerary({
    days: 2,
    budgetTier: 'comfort',
    maxTotalBudgetEur: 200,
    interests: ['gastronomy', 'heritage'],
    pace: 'relaxed',
  });

  const includedIds = itinerary.days.flatMap((d) => d.stops.map((s) => s.place.id));
  const gastronomyIds = ['vinho-dos-biscoitos', 'queijaria-vaquinha'];
  assert.ok(includedIds.some((id) => gastronomyIds.includes(id)));
  assert.equal(includedIds.includes('mercado-duque-braganca'), false);
  assert.ok(includedIds.includes('angra-do-heroismo'));

  const threeDayWineAndSea = generateTerceiraItinerary({
    days: 3,
    budgetTier: 'comfort',
    maxTotalBudgetEur: 250,
    interests: ['gastronomy', 'ocean'],
    pace: 'moderate',
  });
  const wineTripIds = threeDayWineAndSea.days.flatMap((d) => d.stops.map((s) => s.place.id));
  assert.ok(wineTripIds.includes('vinho-dos-biscoitos'));
  assert.equal(wineTripIds.includes('mercado-duque-braganca'), false);
});

test('Mercado Duque de Bragança is marked temporarily_closed and excluded from active scheduling pools', () => {
  const mercado = TERCEIRA_PLACES.find((p) => p.id === 'mercado-duque-braganca')!;
  assert.equal(mercado.status, 'temporarily_closed');
  assert.equal(isPlaceTemporarilyClosed(mercado), true);
  assert.ok((mercado.closureNote ?? '').length > 10);

  const mercadoEn = getLocalizedTerceiraPlace(mercado, 'en');
  assert.ok((mercadoEn.closureNote ?? '').toLowerCase().includes('reconstruction'));

  const active = getActivePlaces(TERCEIRA_PLACES);
  assert.equal(active.length, TERCEIRA_PLACES.length - 1);
  assert.equal(active.some((p) => p.id === 'mercado-duque-braganca'), false);
  assert.equal(getPlaceCompatibility(mercado, []).compatible, false);
  assert.equal(
    getCompatiblePlaces(TERCEIRA_PLACES, []).some((p) => p.id === 'mercado-duque-braganca'),
    false
  );

  const baseTrip = generateTerceiraItinerary({
    days: 2,
    budgetTier: 'comfort',
    maxTotalBudgetEur: 200,
    interests: ['gastronomy', 'heritage'],
    pace: 'intense',
  });
  assert.equal(
    getAvailablePlacesForItinerary(baseTrip).some((p) => p.id === 'mercado-duque-braganca'),
    false
  );
  assert.equal(
    getAvailablePlacesForItinerary(baseTrip, TERCEIRA_PLACES, { includeClosed: true }).some(
      (p) => p.id === 'mercado-duque-braganca'
    ),
    true
  );

  // Manual addition of a closed stop is flagged by getClosedStopsInItinerary and cleaned by removeClosedStopsFromItinerary
  const withClosed = addPlaceToItineraryDay(baseTrip, 1, mercado);
  const closedRefs = getClosedStopsInItinerary(withClosed);
  assert.equal(closedRefs.length, 1);
  assert.equal(closedRefs[0].dayNumber, 1);
  assert.equal(closedRefs[0].stop.place.id, 'mercado-duque-braganca');

  const cleaned = removeClosedStopsFromItinerary(withClosed);
  assert.equal(getClosedStopsInItinerary(cleaned).length, 0);
  assert.equal(cleaned.totalStops, baseTrip.totalStops);
});

test('prioritizes nearby places within each day so tourists do not cross the entire island needlessly', () => {
  // 1-day trip with broad coastal/viewpoint interests should stay compact in one region
  const oneDay = generateTerceiraItinerary({
    days: 1,
    budgetTier: 'balanced',
    maxTotalBudgetEur: 55,
    interests: ['viewpoints', 'ocean'],
    pace: 'moderate',
  });

  assert.equal(oneDay.days.length, 1);
  assert.equal(oneDay.days[0].stops.length, 3);
  assert.ok(
    oneDay.days[0].estimatedTravelKm <= 16,
    `Expected compact 1-day route <= 16 km, got ${oneDay.days[0].estimatedTravelKm} km`
  );

  // 3-day balanced trip should keep consecutive legs inside each day short
  const threeDays = generateTerceiraItinerary({
    days: 3,
    budgetTier: 'balanced',
    maxTotalBudgetEur: 165,
    interests: ['volcanoes', 'viewpoints', 'ocean'],
    pace: 'moderate',
  });

  for (const day of threeDays.days) {
    for (let i = 0; i < day.stops.length - 1; i++) {
      const legKm = getDistanceBetweenPlacesKm(day.stops[i].place, day.stops[i + 1].place);
      assert.ok(
        legKm <= 12,
        `Day ${day.dayNumber} leg ${day.stops[i].place.id} -> ${day.stops[i + 1].place.id} was ${legKm.toFixed(1)} km (too far)`
      );
    }
  }
});

test('orderPlacesByShortestPath eliminates cross-island backtracking', () => {
  const praia = TERCEIRA_PLACES.find((p) => p.id === 'praia-da-vitoria')!;
  const serreta = TERCEIRA_PLACES.find((p) => p.id === 'farol-da-serreta')!;
  const portoMartins = TERCEIRA_PLACES.find((p) => p.id === 'porto-martins')!;

  const zigzag = [praia, serreta, portoMartins];
  const optimized = orderPlacesByShortestPath(zigzag);
  const zigzagKm = computePathDistanceKm(zigzag);
  const optimizedKm = computePathDistanceKm(optimized);

  assert.ok(
    optimizedKm < zigzagKm - 10,
    `Expected optimized path (${optimizedKm.toFixed(1)} km) to beat zigzag (${zigzagKm.toFixed(1)} km)`
  );
  // Praia and Porto Martins must be consecutive, not split by Farol da Serreta
  const serretaIndex = optimized.findIndex((p) => p.id === 'farol-da-serreta');
  assert.notEqual(serretaIndex, 1);
});

test('sortPlacesByProximityToDay ranks nearby available places first', () => {
  const angra = TERCEIRA_PLACES.find((p) => p.id === 'angra-do-heroismo')!;
  const sorted = sortPlacesByProximityToDay(
    TERCEIRA_PLACES.filter((p) => p.id !== angra.id),
    [{ stopId: '1-angra', place: angra, slot: 'Manhã' }]
  );

  assert.ok(sorted.length > 0);
  // Nearest to Praça Velha (Angra) should be Jardim Duque da Terceira or Forte de São Sebastião (< 1 km)
  assert.ok((sorted[0].distanceKm ?? 99) < 1.0);
  for (let i = 0; i < sorted.length - 1; i++) {
    assert.ok((sorted[i].distanceKm ?? 0) <= (sorted[i + 1].distanceKm ?? 0));
  }
});

test('editing helpers remove, add, swap, and reorder stops with accurate recalculation', () => {
  const itinerary = generateTerceiraItinerary({
    days: 2,
    budgetTier: 'balanced',
    maxTotalBudgetEur: 150,
    interests: ['volcanoes', 'viewpoints'],
    pace: 'relaxed',
  });

  const initialStops = itinerary.totalStops;
  const firstDay = itinerary.days[0];
  const firstStop = firstDay.stops[0];

  // Reorder down then up
  const reordered = moveStopWithinDay(itinerary, firstDay.dayNumber, firstStop.stopId, 'down');
  assert.equal(reordered.days[0].stops[1].place.id, firstStop.place.id);

  // Swap stop
  const available = getAvailablePlacesForItinerary(itinerary);
  assert.ok(available.length > 0);
  const replacement = available[0];
  const swapped = swapStopPlace(itinerary, firstDay.dayNumber, firstStop.stopId, replacement);
  assert.equal(swapped.days[0].stops[0].place.id, replacement.id);

  // Remove stop
  const removed = removeStopFromItinerary(itinerary, firstDay.dayNumber, firstStop.stopId);
  assert.equal(removed.totalStops, initialStops - 1);

  // Add stop back
  const added = addPlaceToItineraryDay(removed, firstDay.dayNumber, firstStop.place);
  assert.equal(added.totalStops, initialStops);

  // Create custom itinerary from a single place
  const custom = createCustomItineraryWithPlace(TERCEIRA_PLACES[0]);
  assert.equal(custom.days.length, 1);
  assert.equal(custom.totalStops, 1);
  assert.equal(custom.days[0].stops[0].place.id, TERCEIRA_PLACES[0].id);
});

test('accessibility and health filters exclude sulfur vents, enclosed caves, and steep trails', () => {
  const algar = TERCEIRA_PLACES.find((p) => p.id === 'algar-do-carvao')!;
  const furnas = TERCEIRA_PLACES.find((p) => p.id === 'furnas-do-enxofre')!;
  const praia = TERCEIRA_PLACES.find((p) => p.id === 'praia-da-vitoria')!;
  const misterios = TERCEIRA_PLACES.find((p) => p.id === 'misterios-negros')!;

  assert.equal(getPlaceCompatibility(furnas, ['respiratory']).compatible, false);
  assert.equal(getPlaceCompatibility(algar, ['no_enclosed_spaces']).compatible, false);
  assert.equal(getPlaceCompatibility(algar, ['reduced_mobility']).compatible, false);
  assert.equal(getPlaceCompatibility(misterios, ['avoid_stairs']).compatible, false);
  assert.equal(getPlaceCompatibility(praia, ['reduced_mobility', 'respiratory', 'low_exertion']).compatible, true);

  // Even when volcanoes is the main interest, respiratory + claustrophobia excludes caves and sulfur vents
  const respiratoryItinerary = generateTerceiraItinerary({
    days: 2,
    budgetTier: 'comfort',
    maxTotalBudgetEur: 200,
    interests: ['volcanoes', 'viewpoints'],
    pace: 'moderate',
    accessibilityNeeds: ['respiratory', 'no_enclosed_spaces'],
  });

  const ids = respiratoryItinerary.days.flatMap((d) => d.stops.map((s) => s.place.id));
  assert.equal(ids.includes('furnas-do-enxofre'), false);
  assert.equal(ids.includes('algar-do-carvao'), false);
  assert.equal(ids.includes('gruta-do-natal'), false);
  assert.ok((respiratoryItinerary.excludedByAccessibilityCount ?? 0) >= 3);
});

test('all accessibility and health constraints combined still leave enough accessible Terceira places for multi-day trips', () => {
  const allNeeds = [
    'reduced_mobility',
    'avoid_stairs',
    'low_exertion',
    'respiratory',
    'no_enclosed_spaces',
    'visual_support',
    'frequent_rest_wc',
    'sun_heat_sensitive',
  ] as const;

  const compatible = getCompatiblePlaces(TERCEIRA_PLACES, [...allNeeds]);
  assert.ok(compatible.length >= 9, `Expected >= 9 fully accessible places, got ${compatible.length}`);

  const itinerary = generateTerceiraItinerary({
    days: 3,
    budgetTier: 'balanced',
    maxTotalBudgetEur: 165,
    interests: ['viewpoints', 'ocean', 'heritage'],
    pace: 'moderate',
    accessibilityNeeds: [...allNeeds],
  });

  assert.equal(itinerary.days.length, 3);
  assert.equal(itinerary.totalStops, 9);
  for (const day of itinerary.days) {
    for (const stop of day.stops) {
      assert.equal(
        getPlaceCompatibility(stop.place, [...allNeeds]).compatible,
        true,
        `Stop ${stop.place.id} should be compatible with all needs`
      );
    }
  }
});

test('custom itinerary creation preserves startDate, out-of-range day falls back, and reorder normalizes slots', () => {
  const angra = TERCEIRA_PLACES.find((p) => p.id === 'angra-do-heroismo')!;
  const se = TERCEIRA_PLACES.find((p) => p.id === 'se-catedral-angra')!;
  const jardim = TERCEIRA_PLACES.find((p) => p.id === 'jardim-duque-terceira')!;

  const custom = createCustomItineraryWithPlace(angra, {
    days: 2,
    startDate: '2026-07-15',
    budgetTier: 'balanced',
    maxTotalBudgetEur: 120,
    interests: ['heritage'],
    pace: 'moderate',
  });
  assert.equal(custom.preferences.startDate, '2026-07-15');

  const withFallbackDay = addPlaceToItineraryDay(custom, 99, se);
  assert.equal(withFallbackDay.days[0].stops.length, 2);

  const threeStops = addPlaceToItineraryDay(withFallbackDay, 1, jardim);
  assert.equal(threeStops.days[0].stops.length, 3);

  const reordered = moveStopWithinDay(threeStops, 1, threeStops.days[0].stops[0].stopId, 'down');
  assert.equal(reordered.days[0].stops[0].slot, 'Manhã');
  assert.equal(reordered.days[0].stops[1].slot, 'Tarde');
  assert.equal(reordered.days[0].stops[2].slot, 'Fim de tarde');
});

test('Google Maps / CARTO coordinate audit fixes are in place for key Terceira landmarks', () => {
  const salgueiros = TERCEIRA_PLACES.find((p) => p.id === 'zona-balnear-salgueiros')!;
  assert.equal(salgueiros.zone, 'Praia da Vitória');
  assert.ok(salgueiros.coordinates.lng > -27.1, 'Salgueiros should be in São Sebastião east coast');

  const serraCume = TERCEIRA_PLACES.find((p) => p.id === 'serra-do-cume')!;
  assert.ok(Math.abs(serraCume.coordinates.lat - 38.7095) < 0.002);
  assert.ok(Math.abs(serraCume.coordinates.lng - -27.1124) < 0.002);

  const cruzCanario = TERCEIRA_PLACES.find((p) => p.id === 'cruz-do-canario')!;
  assert.ok(Math.abs(cruzCanario.coordinates.lat - 38.6444) < 0.002);
  assert.ok(Math.abs(cruzCanario.coordinates.lng - -27.1316) < 0.002);

  const mercado = TERCEIRA_PLACES.find((p) => p.id === 'mercado-duque-braganca')!;
  assert.ok(Math.abs(mercado.coordinates.lng - -27.2221) < 0.002);
});

test('Rain Plan B provides alternative sheltered choices, supports selective overrides, and avoids cross-day duplicates in batch mode', () => {
  const itinerary = generateTerceiraItinerary({
    days: 3,
    budgetTier: 'comfort',
    maxTotalBudgetEur: 200,
    interests: ['viewpoints', 'ocean', 'volcanoes'],
    pace: 'moderate',
  });

  const preview = buildRainyDayPlanBPreview(itinerary, 1, { isRainy: true, mountainFogRisk: true });
  assert.ok(preview && preview.replacements.length > 0);
  const firstRep = preview.replacements[0];
  assert.ok(Array.isArray(firstRep.alternativeOptions));

  // Keep first replacement as original (null) and swap second if present
  const selection: Record<string, typeof firstRep.toPlace | null> = {};
  selection[firstRep.stopId] = null;
  if (preview.replacements[1]) {
    const r2 = preview.replacements[1];
    selection[r2.stopId] = r2.alternativeOptions[0] ?? r2.toPlace;
  }
  const customized = buildCustomizedPlanBDay(itinerary, 1, selection);
  assert.ok(customized);
  assert.ok(customized.stops.some((s) => s.place.id === firstRep.fromPlace.id));

  // Batch Plan B across Days 1 and 2 must never pick duplicate places across days
  const batch = buildBatchRainPlanBUpdates(itinerary, {
    1: { isRainy: true, mountainFogRisk: true },
    2: { isRainy: true, mountainFogRisk: true },
  });
  assert.ok(batch.updatedDays.length >= 1);
  assert.ok(batch.totalReplacements >= 1);
  const batchDayMap = new Map(batch.updatedDays.map((d) => [d.dayNumber, d]));
  const combinedIds = itinerary.days.flatMap((d) =>
    (batchDayMap.get(d.dayNumber) ?? d).stops.map((s) => s.place.id)
  );
  assert.equal(new Set(combinedIds).size, combinedIds.length);
});


