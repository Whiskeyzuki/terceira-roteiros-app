import assert from 'node:assert/strict';
import test from 'node:test';
import { TERCEIRA_PLACES } from '../data/terceiraPlaces';
import { generateTerceiraItinerary } from './itineraryEngine';
import { buildQuickJumpCatalog, filterQuickJumpItems } from './quickJump';

test('buildQuickJumpCatalog includes all sections, itinerary stops, and Terceira places', () => {
  const itinerary = generateTerceiraItinerary({
    days: 2,
    budgetTier: 'balanced',
    maxTotalBudgetEur: 120,
    interests: ['volcanoes', 'viewpoints'],
    pace: 'moderate',
  });

  const catalog = buildQuickJumpCatalog(itinerary, 'pt', TERCEIRA_PLACES);
  assert.ok(catalog.some((i) => i.target.kind === 'tab' && i.target.tab === 'itinerary'));
  assert.ok(catalog.some((i) => i.target.kind === 'itinerary_day' && i.target.dayNumber === 2));
  assert.ok(catalog.some((i) => i.target.kind === 'place_photo' && i.target.place.id === 'algar-do-carvao'));
});

test('filterQuickJumpItems matches accent-insensitively and prioritizes exact prefix hits', () => {
  const catalog = buildQuickJumpCatalog(null, 'pt', TERCEIRA_PLACES);

  const algarHits = filterQuickJumpItems(catalog, 'carvao');
  assert.ok(algarHits.length > 0);
  assert.equal(algarHits[0].target.kind, 'place_photo');
  if (algarHits[0].target.kind === 'place_photo') {
    assert.equal(algarHits[0].target.place.id, 'algar-do-carvao');
  }

  const rainHits = filterQuickJumpItems(catalog, 'plano b chuva');
  assert.ok(rainHits.some((h) => h.target.kind === 'tab' && h.target.tab === 'itinerary'));

  const festivalHits = filterQuickJumpItems(catalog, 'festas locais');
  assert.equal(festivalHits.length, 0);

  const emptyHits = filterQuickJumpItems(catalog, '');
  assert.ok(emptyHits.every((h) => h.group !== 'place'));
});
