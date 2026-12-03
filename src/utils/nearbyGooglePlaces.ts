import type { AppLanguage } from './settings.ts';

export type NearbyPlaceCategory = 'eat' | 'shop' | 'all';

export interface GoogleNearbyPlace {
  id: string;
  name: string;
  categoryLabel: string;
  primaryType: string;
  shortAddress: string;
  lat: number;
  lng: number;
  distanceMeters: number;
  rating: number | null;
  userRatingCount: number | null;
  priceLevel: string | null;
  openNow: boolean | null;
  businessStatus: string | null;
  googleMapsUri: string;
  directionsUri: string;
}

export interface NearbyPlacesResponse {
  category: NearbyPlaceCategory;
  radiusMeters: number;
  origin: { lat: number; lng: number };
  query?: string;
  places: GoogleNearbyPlace[];
  cached?: boolean;
}

interface RawGooglePlace {
  id?: string;
  displayName?: { text?: string; languageCode?: string };
  formattedAddress?: string;
  shortFormattedAddress?: string;
  primaryType?: string;
  primaryTypeDisplayName?: { text?: string; languageCode?: string };
  location?: { latitude?: number; longitude?: number };
  googleMapsUri?: string;
  googleMapsLinks?: {
    placeUri?: string;
    directionsUri?: string;
  };
  rating?: number;
  userRatingCount?: number;
  priceLevel?: string;
  currentOpeningHours?: { openNow?: boolean };
  businessStatus?: string;
}

export const GOOGLE_PLACES_FIELD_MASK = [
  'places.id',
  'places.displayName',
  'places.formattedAddress',
  'places.shortFormattedAddress',
  'places.primaryType',
  'places.primaryTypeDisplayName',
  'places.location',
  'places.googleMapsUri',
  'places.googleMapsLinks',
  'places.rating',
  'places.userRatingCount',
  'places.priceLevel',
  'places.currentOpeningHours.openNow',
  'places.businessStatus',
].join(',');

export const EAT_PRIMARY_TYPES = [
  'restaurant',
  'portuguese_restaurant',
  'seafood_restaurant',
  'steak_house',
  'cafe',
  'coffee_shop',
  'bakery',
  'pastry_shop',
  'ice_cream_shop',
  'bar',
  'wine_bar',
];

export const SHOP_PRIMARY_TYPES = [
  'gift_shop',
  'art_gallery',
  'market',
  'farmers_market',
  'flea_market',
  'book_store',
  'liquor_store',
  'tea_store',
  'jewelry_store',
  'shopping_mall',
];

export const EXCLUDED_PRIMARY_TYPES = [
  'supermarket',
  'grocery_store',
  'gas_station',
  'hardware_store',
  'car_dealer',
  'auto_parts_store',
];

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function formatGooglePriceLevel(priceLevel: string | null): string | null {
  switch (priceLevel) {
    case 'PRICE_LEVEL_FREE':
      return '0 €';
    case 'PRICE_LEVEL_INEXPENSIVE':
      return '€';
    case 'PRICE_LEVEL_MODERATE':
      return '€€';
    case 'PRICE_LEVEL_EXPENSIVE':
      return '€€€';
    case 'PRICE_LEVEL_VERY_EXPENSIVE':
      return '€€€€';
    default:
      return null;
  }
}

export function formatNearbyDistance(meters: number, language: AppLanguage): string {
  if (!Number.isFinite(meters) || meters < 0) return '';
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  const km = meters / 1000;
  return language === 'en'
    ? `${km.toFixed(1)} km`
    : `${km.toFixed(1).replace('.', ',')} km`;
}

export function buildFallbackGoogleMapsSearchUrl(
  lat: number,
  lng: number,
  category: NearbyPlaceCategory,
  language: AppLanguage,
  customQuery?: string
): string {
  const q = customQuery?.trim()
    ? customQuery.trim()
    : category === 'eat'
      ? language === 'en'
        ? 'restaurants cafes bakeries'
        : 'restaurantes cafés pastelarias'
      : category === 'shop'
        ? language === 'en'
          ? 'souvenirs gift shop local crafts'
          : 'souvenirs artesanato lembranças lojas'
        : language === 'en'
          ? 'restaurants gift shops'
          : 'restaurantes lojas souvenirs';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${q} near ${lat.toFixed(4)},${lng.toFixed(4)}`)}`;
}

export function normalizeGooglePlacesResponse(
  rawJson: unknown,
  origin: { lat: number; lng: number },
  maxDistanceMeters?: number
): GoogleNearbyPlace[] {
  if (!rawJson || typeof rawJson !== 'object') return [];
  const rawPlaces = (rawJson as { places?: RawGooglePlace[] }).places;
  if (!Array.isArray(rawPlaces)) return [];

  const results: GoogleNearbyPlace[] = [];
  for (const item of rawPlaces) {
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    const name = typeof item.displayName?.text === 'string' ? item.displayName.text.trim() : '';
    const lat = item.location?.latitude;
    const lng = item.location?.longitude;
    if (!id || !name || typeof lat !== 'number' || typeof lng !== 'number') {
      continue;
    }
    if (item.businessStatus === 'CLOSED_PERMANENTLY') {
      continue;
    }
    const distanceMeters = haversineMeters(origin.lat, origin.lng, lat, lng);
    if (
      typeof maxDistanceMeters === 'number' &&
      maxDistanceMeters > 0 &&
      distanceMeters > maxDistanceMeters * 1.35
    ) {
      continue;
    }

    const googleMapsUri =
      item.googleMapsUri ||
      item.googleMapsLinks?.placeUri ||
      `https://www.google.com/maps/search/?api=1&query=${lat},${lng}&query_place_id=${encodeURIComponent(id)}`;

    const directionsUri =
      item.googleMapsLinks?.directionsUri ||
      `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&destination_place_id=${encodeURIComponent(id)}`;

    results.push({
      id,
      name,
      categoryLabel:
        typeof item.primaryTypeDisplayName?.text === 'string'
          ? item.primaryTypeDisplayName.text.trim()
          : '',
      primaryType: typeof item.primaryType === 'string' ? item.primaryType : '',
      shortAddress:
        (typeof item.shortFormattedAddress === 'string' && item.shortFormattedAddress.trim()) ||
        (typeof item.formattedAddress === 'string' && item.formattedAddress.trim()) ||
        '',
      lat,
      lng,
      distanceMeters,
      rating: typeof item.rating === 'number' && Number.isFinite(item.rating) ? item.rating : null,
      userRatingCount:
        typeof item.userRatingCount === 'number' && Number.isFinite(item.userRatingCount)
          ? item.userRatingCount
          : null,
      priceLevel: typeof item.priceLevel === 'string' ? item.priceLevel : null,
      openNow:
        typeof item.currentOpeningHours?.openNow === 'boolean'
          ? item.currentOpeningHours.openNow
          : null,
      businessStatus: typeof item.businessStatus === 'string' ? item.businessStatus : null,
      googleMapsUri,
      directionsUri,
    });
  }

  return results.sort((a, b) => a.distanceMeters - b.distanceMeters);
}
