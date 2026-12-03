import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFallbackGoogleMapsSearchUrl,
  formatGooglePriceLevel,
  formatNearbyDistance,
  normalizeGooglePlacesResponse,
} from './nearbyGooglePlaces';

test('normalizeGooglePlacesResponse sorts by distance and filters permanently closed or far places', () => {
  const origin = { lat: 38.6558, lng: -27.2179 };
  const payload = {
    places: [
      {
        id: 'far-place',
        displayName: { text: 'Far Away Shop' },
        location: { latitude: 38.76, lng: -27.3 },
      },
      {
        id: 'closed-place',
        displayName: { text: 'Old Cafe' },
        location: { latitude: 38.656, longitude: -27.218 },
        businessStatus: 'CLOSED_PERMANENTLY',
      },
      {
        id: 'marina-souvenirs',
        displayName: { text: 'Marina Souvenirs' },
        primaryType: 'gift_shop',
        primaryTypeDisplayName: { text: 'Loja de lembranças' },
        shortFormattedAddress: 'Rua da Marina, Angra do Heroísmo',
        location: { latitude: 38.653, longitude: -27.219 },
        rating: 4.7,
        userRatingCount: 42,
        priceLevel: 'PRICE_LEVEL_MODERATE',
        currentOpeningHours: { openNow: true },
        googleMapsUri: 'https://maps.google.com/?cid=123',
      },
      {
        id: 'tasca-centro',
        displayName: { text: 'Tasca da Sé' },
        primaryType: 'portuguese_restaurant',
        primaryTypeDisplayName: { text: 'Restaurante português' },
        shortFormattedAddress: 'Rua da Sé, Angra do Heroísmo',
        location: { latitude: 38.6555, longitude: -27.2175 },
        rating: 4.8,
        userRatingCount: 210,
      },
    ],
  };

  const results = normalizeGooglePlacesResponse(payload, origin, 2000);
  assert.equal(results.length, 2);
  assert.equal(results[0].id, 'tasca-centro');
  assert.equal(results[1].id, 'marina-souvenirs');
  assert.equal(results[1].openNow, true);
  assert.equal(results[1].googleMapsUri, 'https://maps.google.com/?cid=123');
  assert.match(results[0].directionsUri, /destination_place_id=tasca-centro/);
});

test('formatNearbyDistance and formatGooglePriceLevel format PT/EN cleanly', () => {
  assert.equal(formatNearbyDistance(420, 'pt'), '420 m');
  assert.equal(formatNearbyDistance(1850, 'pt'), '1,9 km');
  assert.equal(formatNearbyDistance(1850, 'en'), '1.9 km');
  assert.equal(formatGooglePriceLevel('PRICE_LEVEL_INEXPENSIVE'), '€');
  assert.equal(formatGooglePriceLevel('PRICE_LEVEL_MODERATE'), '€€');
  assert.equal(formatGooglePriceLevel(null), null);
});

test('buildFallbackGoogleMapsSearchUrl encodes custom queries and coordinates', () => {
  const url = buildFallbackGoogleMapsSearchUrl(38.6558, -27.2179, 'shop', 'pt', 'artesanato');
  assert.match(url, /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/);
  assert.match(url, /artesanato/);
  assert.match(url, /38\.6558/);
});
