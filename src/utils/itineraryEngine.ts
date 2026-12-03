import {
  BUDGET_TIER_CONFIG,
  getActivePlaces,
  isPlaceTemporarilyClosed,
  TERCEIRA_PLACES,
} from '../data/terceiraPlaces';
import {
  AccessibilityNeed,
  GeneratedItinerary,
  InterestCategory,
  IslandZone,
  ItineraryDay,
  ItineraryPreferences,
  ItineraryStop,
  TerceiraPlace,
  TimeOfDaySlot,
  TravelPace,
} from '../types/terceira';
import type { AppLanguage } from './settings';

const PACE_STOPS_PER_DAY: Record<TravelPace, number> = {
  relaxed: 2,
  moderate: 3,
  intense: 4,
};

const SLOT_ORDER: TimeOfDaySlot[] = ['Manhã', 'Tarde', 'Fim de tarde'];
const TERCEIRA_FALLBACK_COORDS = { lat: 38.722, lng: -27.22 };

const PLACE_COORDS_BY_ID = new Map(
  TERCEIRA_PLACES.map((place) => [place.id, place.coordinates] as const)
);

export function getPlaceCoordinates(place: TerceiraPlace): { lat: number; lng: number } {
  if (
    place.coordinates &&
    Number.isFinite(place.coordinates.lat) &&
    Number.isFinite(place.coordinates.lng)
  ) {
    return place.coordinates;
  }
  return PLACE_COORDS_BY_ID.get(place.id) ?? TERCEIRA_FALLBACK_COORDS;
}

export function calculateDistanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;

  return 2 * earthRadiusKm * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function getDistanceBetweenPlacesKm(a: TerceiraPlace, b: TerceiraPlace): number {
  return calculateDistanceKm(getPlaceCoordinates(a), getPlaceCoordinates(b));
}

export function computePathDistanceKm(places: TerceiraPlace[]): number {
  if (places.length <= 1) return 0;
  let total = 0;
  for (let i = 0; i < places.length - 1; i++) {
    total += getDistanceBetweenPlacesKm(places[i], places[i + 1]);
  }
  return total;
}

function getCentroid(places: TerceiraPlace[]): { lat: number; lng: number } {
  if (places.length === 0) return TERCEIRA_FALLBACK_COORDS;
  let sumLat = 0;
  let sumLng = 0;
  for (const place of places) {
    const coords = getPlaceCoordinates(place);
    sumLat += coords.lat;
    sumLng += coords.lng;
  }
  return {
    lat: sumLat / places.length,
    lng: sumLng / places.length,
  };
}

function computeSlotInversionPenalty(places: TerceiraPlace[]): number {
  let inversions = 0;
  for (let i = 0; i < places.length; i++) {
    const slotA = SLOT_ORDER.indexOf(places[i].bestTimeOfDay);
    for (let j = i + 1; j < places.length; j++) {
      const slotB = SLOT_ORDER.indexOf(places[j].bestTimeOfDay);
      if (slotA > slotB) {
        inversions += slotA - slotB;
      }
    }
  }
  return inversions;
}

export function orderPlacesByShortestPath(places: TerceiraPlace[]): TerceiraPlace[] {
  if (places.length <= 1) return [...places];

  if (places.length <= 6) {
    let bestOrder = [...places];
    let bestCost = Infinity;

    const used = new Array<boolean>(places.length).fill(false);
    const current: TerceiraPlace[] = [];

    const permute = () => {
      if (current.length === places.length) {
        const dist = computePathDistanceKm(current);
        // Tiny tie-breaker (0.04 km per time-of-day inversion) picks forward vs reverse
        // path cleanly when total distances are practically equal, without ever adding detours.
        const cost = dist + computeSlotInversionPenalty(current) * 0.04;
        if (cost < bestCost) {
          bestCost = cost;
          bestOrder = [...current];
        }
        return;
      }
      for (let i = 0; i < places.length; i++) {
        if (used[i]) continue;
        used[i] = true;
        current.push(places[i]);
        permute();
        current.pop();
        used[i] = false;
      }
    };

    permute();
    return bestOrder;
  }

  // Greedy nearest-neighbor from every possible start for larger sets
  let bestOrder = [...places];
  let bestCost = Infinity;

  for (let startIdx = 0; startIdx < places.length; startIdx++) {
    const remaining = [...places];
    const ordered: TerceiraPlace[] = [remaining.splice(startIdx, 1)[0]];
    while (remaining.length > 0) {
      const last = ordered[ordered.length - 1];
      let nearestIdx = 0;
      let nearestDist = Infinity;
      for (let i = 0; i < remaining.length; i++) {
        const d = getDistanceBetweenPlacesKm(last, remaining[i]);
        if (d < nearestDist) {
          nearestDist = d;
          nearestIdx = i;
        }
      }
      ordered.push(remaining.splice(nearestIdx, 1)[0]);
    }
    const cost = computePathDistanceKm(ordered) + computeSlotInversionPenalty(ordered) * 0.04;
    if (cost < bestCost) {
      bestCost = cost;
      bestOrder = ordered;
    }
  }

  return bestOrder;
}

function getSlotForSequence(index: number, totalStops: number, place: TerceiraPlace): TimeOfDaySlot {
  if (totalStops <= 1) return place.bestTimeOfDay;
  if (totalStops === 2) {
    return index === 0 ? 'Manhã' : 'Tarde';
  }
  if (totalStops === 3) {
    return SLOT_ORDER[index] ?? 'Fim de tarde';
  }
  if (index === 0) return 'Manhã';
  if (index === totalStops - 1) return 'Fim de tarde';
  return 'Tarde';
}

function getSlotForIndex(index: number): TimeOfDaySlot {
  if (index === 0) return 'Manhã';
  if (index === 1) return 'Tarde';
  return 'Fim de tarde';
}

export interface PlaceCompatibilityResult {
  compatible: boolean;
  blockers: string[];
  cautions: string[];
  warnings: string[];
}

export function getPlaceCompatibility(
  place: TerceiraPlace,
  needs: AccessibilityNeed[] = [],
  language: AppLanguage = 'pt'
): PlaceCompatibilityResult {
  const isEn = language === 'en';
  if (isPlaceTemporarilyClosed(place)) {
    const reason =
      place.closureNote ??
      (isEn
        ? 'Temporarily closed for reconstruction works'
        : 'Encerrado temporariamente para obras de reconstrução');
    return {
      compatible: false,
      blockers: [reason],
      cautions: [],
      warnings: [reason],
    };
  }

  if (!needs || needs.length === 0) {
    return { compatible: true, blockers: [], cautions: [], warnings: [] };
  }

  const a = place.accessibility;
  const blockers: string[] = [];
  const cautions: string[] = [];

  if (needs.includes('reduced_mobility')) {
    if (!a.stepFreeAccess || a.hasStairsOrSteepSlope || a.unevenTerrain || a.highPhysicalExertion) {
      blockers.push(
        isEn
          ? 'Includes stairs, uneven ground or limited wheelchair access'
          : 'Contém escadas, piso irregular ou acesso limitado para cadeira de rodas'
      );
    }
  }

  if (needs.includes('avoid_stairs')) {
    if (a.hasStairsOrSteepSlope || a.highPhysicalExertion) {
      blockers.push(
        isEn
          ? 'Includes staircases, steep slopes or joint strain'
          : 'Inclui escadarias, declives acentuados ou esforço articular'
      );
    }
  }

  if (needs.includes('low_exertion')) {
    if (a.highPhysicalExertion || a.hasStairsOrSteepSlope) {
      blockers.push(
        isEn
          ? 'Requires sustained physical effort or steep climbs'
          : 'Exige esforço físico prolongado ou subidas acentuadas'
      );
    }
  }

  if (needs.includes('respiratory')) {
    if (a.sulfurOrHumidity || a.enclosedSpace) {
      blockers.push(
        isEn
          ? 'Sulfur steam vents or damp underground air'
          : 'Presença de vapores de enxofre ou ambiente subterrâneo húmido'
      );
    }
  }

  if (needs.includes('no_enclosed_spaces')) {
    if (a.enclosedSpace) {
      blockers.push(
        isEn
          ? 'Subterranean or enclosed cave/lava tunnel environment'
          : 'Ambiente subterrâneo ou fechado (gruta/túnel)'
      );
    }
  }

  if (needs.includes('visual_support')) {
    if (a.lowLightArea || a.unevenTerrain || a.highPhysicalExertion) {
      blockers.push(
        isEn
          ? 'Low lighting or demanding uneven terrain'
          : 'Iluminação reduzida ou terreno irregular exigente'
      );
    }
  }

  if (needs.includes('frequent_rest_wc')) {
    if (a.highPhysicalExertion || a.enclosedSpace) {
      blockers.push(
        isEn
          ? 'Long or enclosed route without immediate rest stops'
          : 'Percurso longo ou fechado sem pontos de pausa imediatos'
      );
    } else if (!a.hasNearbyRestrooms) {
      cautions.push(
        isEn ? 'No immediate public restroom on site' : 'Sem WC público imediato no local'
      );
    }
  }

  if (needs.includes('sun_heat_sensitive')) {
    if (a.highPhysicalExertion) {
      blockers.push(
        isEn
          ? 'Demanding outdoor hike with prolonged sun exposure'
          : 'Caminhada exigente com exposição prolongada ao ar livre'
      );
    } else if (!a.hasSeatingOrShade) {
      cautions.push(
        isEn ? 'Open area with little natural shade' : 'Área aberta com pouca sombra natural'
      );
    }
  }

  const warnings = [...blockers, ...cautions];
  return {
    compatible: blockers.length === 0,
    blockers,
    cautions,
    warnings,
  };
}

export function getCompatiblePlaces(
  places: TerceiraPlace[],
  needs: AccessibilityNeed[] = []
): TerceiraPlace[] {
  const activePlaces = getActivePlaces(places);
  if (!needs || needs.length === 0) return activePlaces;
  return activePlaces.filter((place) => getPlaceCompatibility(place, needs).compatible);
}

function scorePlace(
  place: TerceiraPlace,
  interests: InterestCategory[],
  remainingBudget: number,
  dailyCap: number,
  accessibilityNeeds: AccessibilityNeed[] = []
): number {
  let score = 0;

  // Primary category match carries highest priority
  if (interests.includes(place.category)) {
    score += 50;
  }

  // Secondary category overlap adds relevance
  for (const sec of place.secondaryCategories) {
    if (interests.includes(sec)) {
      score += 18;
    }
  }

  // Budget fit bonus / penalty
  if (place.estimatedCostEur === 0) {
    score += remainingBudget < 20 ? 22 : 8;
  } else if (place.estimatedCostEur <= dailyCap * 0.6 && place.estimatedCostEur <= remainingBudget) {
    score += 10;
  } else if (place.estimatedCostEur > remainingBudget) {
    score -= 200;
  }

  // Accessibility & health profile bonuses
  if (accessibilityNeeds.length > 0) {
    const a = place.accessibility;
    if (accessibilityNeeds.includes('reduced_mobility')) {
      if (a.carAccessToView) score += 16;
      if (a.stepFreeAccess) score += 14;
    }
    if (accessibilityNeeds.includes('low_exertion')) {
      if (a.carAccessToView) score += 18;
      if (a.hasSeatingOrShade) score += 14;
      if (place.durationHours <= 1.5) score += 12;
    }
    if (accessibilityNeeds.includes('frequent_rest_wc')) {
      if (a.hasNearbyRestrooms) score += 45;
      else score -= 35;
      if (a.hasSeatingOrShade) score += 16;
    }
    if (accessibilityNeeds.includes('sun_heat_sensitive')) {
      if (a.hasSeatingOrShade) score += 28;
      else score -= 18;
    }
  }

  return score;
}

function computeProximityScore(distKm: number): number {
  // Strongly rewards places within 0.2–6 km and penalizes cross-island hops (>9 km)
  return 62 * Math.exp(-distKm / 5.5) - Math.max(0, distKm - 9) * 3.0;
}

function buildDayTitle(dayNumber: number, zone: IslandZone): string {
  switch (zone) {
    case 'Angra do Heroísmo':
      return `Dia ${dayNumber} · Angra do Heroísmo e Costa Sul`;
    case 'Interior & Serra':
      return `Dia ${dayNumber} · Vulcões e Lagoas do Interior`;
    case 'Biscoitos & Norte':
      return `Dia ${dayNumber} · Costa Norte, Piscinas e Vinhas`;
    case 'Praia da Vitória':
      return `Dia ${dayNumber} · Serra do Cume e Baía da Praia`;
  }
}

function inferPrimaryZone(stops: ItineraryStop[], fallbackZone: IslandZone): IslandZone {
  if (stops.length === 0) return fallbackZone;
  const counts = new Map<IslandZone, number>();
  for (const s of stops) {
    counts.set(s.place.zone, (counts.get(s.place.zone) ?? 0) + 1);
  }
  let best = fallbackZone;
  let maxCount = -1;
  for (const [zone, count] of counts.entries()) {
    if (count > maxCount) {
      maxCount = count;
      best = zone;
    }
  }
  return best;
}

export function recalculateItineraryMetrics(days: ItineraryDay[], maxTotalBudgetEur: number) {
  let totalEstimatedCostEur = 0;
  let totalStops = 0;

  const updatedDays: ItineraryDay[] = days.map((day, idx) => {
    const dayNumber = idx + 1;
    const primaryZone = inferPrimaryZone(day.stops, day.primaryZone);
    const estimatedDayCostEur = day.stops.reduce(
      (sum, stop) => sum + stop.place.estimatedCostEur,
      0
    );
    const estimatedHours = Number(
      day.stops.reduce((sum, stop) => sum + stop.place.durationHours, 0).toFixed(1)
    );
    const estimatedTravelKm = Number(
      computePathDistanceKm(day.stops.map((s) => s.place)).toFixed(1)
    );
    totalEstimatedCostEur += estimatedDayCostEur;
    totalStops += day.stops.length;

    return {
      ...day,
      dayNumber,
      primaryZone,
      title: buildDayTitle(dayNumber, primaryZone),
      estimatedDayCostEur,
      estimatedHours,
      estimatedTravelKm,
    };
  });

  let budgetStatus: 'within' | 'tight' | 'over' = 'within';
  let budgetNote = `Dentro do orçamento definido (${totalEstimatedCostEur} € de ${maxTotalBudgetEur} €).`;

  if (totalEstimatedCostEur > maxTotalBudgetEur) {
    budgetStatus = 'over';
    budgetNote = `O custo estimado (${totalEstimatedCostEur} €) excede o limite de ${maxTotalBudgetEur} €. Pode remover ou trocar paragens pagas.`;
  } else if (maxTotalBudgetEur > 0 && totalEstimatedCostEur >= maxTotalBudgetEur * 0.85) {
    budgetStatus = 'tight';
    budgetNote = `Orçamento otimizado (${totalEstimatedCostEur} € de ${maxTotalBudgetEur} €), equilibrando visitas pagas e natureza gratuita.`;
  }

  return {
    days: updatedDays,
    totalEstimatedCostEur,
    totalStops,
    budgetStatus,
    budgetNote,
  };
}

export function validatePreferences(
  prefs: ItineraryPreferences,
  language: AppLanguage = 'pt'
): string | null {
  const isEn = language === 'en';
  if (!Number.isFinite(prefs.days) || prefs.days < 1 || prefs.days > 7) {
    return isEn
      ? 'Choose a trip duration between 1 and 7 days on Terceira Island.'
      : 'Escolha uma duração entre 1 e 7 dias na Ilha Terceira.';
  }
  if (!Number.isFinite(prefs.maxTotalBudgetEur) || prefs.maxTotalBudgetEur < 0) {
    return isEn
      ? 'Enter a valid budget amount in euros.'
      : 'Indique um orçamento válido em euros.';
  }
  if (prefs.interests.length === 0) {
    return isEn
      ? 'Select at least one interest to personalize your itinerary.'
      : 'Selecione pelo menos um interesse para personalizar o seu roteiro.';
  }
  return null;
}

export function generateTerceiraItinerary(
  preferences: ItineraryPreferences,
  placesCatalog: TerceiraPlace[] = TERCEIRA_PLACES
): GeneratedItinerary {
  const daysCount = Math.max(1, Math.min(7, Math.round(preferences.days)));
  const maxTotalBudgetEur = Math.max(0, Math.round(preferences.maxTotalBudgetEur));
  const targetStopsPerDay = PACE_STOPS_PER_DAY[preferences.pace];
  const dailyCap = BUDGET_TIER_CONFIG[preferences.budgetTier].dailyCapEur;
  const accessibilityNeeds = preferences.accessibilityNeeds ?? [];

  const activeCatalog = getActivePlaces(placesCatalog);
  const compatiblePool = getCompatiblePlaces(activeCatalog, accessibilityNeeds);
  const effectiveCatalog = compatiblePool.length > 0 ? compatiblePool : activeCatalog;
  const excludedByAccessibilityCount = Math.max(0, activeCatalog.length - compatiblePool.length);

  const remainingPool = [...effectiveCatalog];
  const dayBuckets: TerceiraPlace[][] = Array.from({ length: daysCount }, () => []);
  const chosenAnchors: TerceiraPlace[] = [];
  const coveredPrimaryInterests = new Set<InterestCategory>();
  let runningCost = 0;

  for (let d = 0; d < daysCount; d++) {
    if (remainingPool.length === 0) break;

    const reservedForLaterDays = Math.max(0, daysCount - 1 - d);
    const remainingBudget = Math.max(0, maxTotalBudgetEur - runningCost);

    const affordablePool = remainingPool.filter(
      (p) => runningCost + p.estimatedCostEur <= maxTotalBudgetEur
    );
    const anchorCandidates = affordablePool.length > 0 ? affordablePool : remainingPool;

    // Pick best anchor considering relevance, uncovered selected interests, and dense nearby cluster
    let bestAnchor = anchorCandidates[0];
    let bestAnchorScore = -Infinity;

    for (const candidate of anchorCandidates) {
      let anchorScore = scorePlace(
        candidate,
        preferences.interests,
        remainingBudget,
        dailyCap,
        accessibilityNeeds
      );

      // Ensure chosen interests not yet represented get anchor priority
      if (
        preferences.interests.includes(candidate.category) &&
        !coveredPrimaryInterests.has(candidate.category)
      ) {
        anchorScore += 18;
      }

      // Bonus for having other affordable, relevant places nearby so this day stays compact
      const neighbors = anchorCandidates
        .filter((other) => other.id !== candidate.id)
        .map((other) => {
          const distKm = getDistanceBetweenPlacesKm(candidate, other);
          const rel = scorePlace(
            other,
            preferences.interests,
            remainingBudget,
            dailyCap,
            accessibilityNeeds
          );
          return rel * 0.3 + computeProximityScore(distKm) * 0.45;
        })
        .sort((a, b) => b - a);

      const companionsNeeded = Math.max(0, targetStopsPerDay - 1);
      for (let i = 0; i < Math.min(companionsNeeded, neighbors.length); i++) {
        anchorScore += Math.max(0, neighbors[i]) * 0.35;
      }

      // On multi-day trips, nudge subsequent days toward distinct zones/areas when scores are close
      if (chosenAnchors.length > 0) {
        const minDistToPriorAnchor = Math.min(
          ...chosenAnchors.map((a) => getDistanceBetweenPlacesKm(candidate, a))
        );
        if (minDistToPriorAnchor >= 5) {
          anchorScore += 6;
        }
        if (chosenAnchors.every((a) => a.zone !== candidate.zone)) {
          anchorScore += 4;
        }
      }

      if (
        anchorScore > bestAnchorScore ||
        (anchorScore === bestAnchorScore && candidate.estimatedCostEur < bestAnchor.estimatedCostEur)
      ) {
        bestAnchorScore = anchorScore;
        bestAnchor = candidate;
      }
    }

    const anchorIndex = remainingPool.findIndex((p) => p.id === bestAnchor.id);
    if (anchorIndex >= 0) {
      remainingPool.splice(anchorIndex, 1);
    }

    // If budget would be exceeded and no affordable places remain (and we still can't afford it),
    // only accept if it's the day's sole stop and there is no free stop left.
    dayBuckets[d].push(bestAnchor);
    chosenAnchors.push(bestAnchor);
    coveredPrimaryInterests.add(bestAnchor.category);
    runningCost += bestAnchor.estimatedCostEur;

    // Fill remaining slots for Day d prioritizing places physically close to Day d's stops
    while (
      dayBuckets[d].length < targetStopsPerDay &&
      remainingPool.length > reservedForLaterDays
    ) {
      const budgetLeft = Math.max(0, maxTotalBudgetEur - runningCost);
      const affordableCompanions = remainingPool.filter(
        (p) => runningCost + p.estimatedCostEur <= maxTotalBudgetEur
      );
      if (affordableCompanions.length === 0) {
        break;
      }

      const centroid = getCentroid(dayBuckets[d]);
      let bestCompanion = affordableCompanions[0];
      let bestCompanionScore = -Infinity;

      for (const candidate of affordableCompanions) {
        const minDistKm = Math.min(
          ...dayBuckets[d].map((existing) => getDistanceBetweenPlacesKm(existing, candidate))
        );
        const centroidDistKm = calculateDistanceKm(centroid, getPlaceCoordinates(candidate));
        const effectiveDistKm = 0.65 * minDistKm + 0.35 * centroidDistKm;

        const baseRelevance = scorePlace(
          candidate,
          preferences.interests,
          budgetLeft,
          dailyCap,
          accessibilityNeeds
        );
        const proximityBonus = computeProximityScore(effectiveDistKm);
        const sameZoneBonus = candidate.zone === bestAnchor.zone ? 10 : 0;

        const totalScore = baseRelevance + proximityBonus + sameZoneBonus;
        if (
          totalScore > bestCompanionScore ||
          (totalScore === bestCompanionScore && candidate.estimatedCostEur < bestCompanion.estimatedCostEur)
        ) {
          bestCompanionScore = totalScore;
          bestCompanion = candidate;
        }
      }

      const pickIdx = remainingPool.findIndex((p) => p.id === bestCompanion.id);
      if (pickIdx >= 0) {
        remainingPool.splice(pickIdx, 1);
      }
      dayBuckets[d].push(bestCompanion);
      coveredPrimaryInterests.add(bestCompanion.category);
      runningCost += bestCompanion.estimatedCostEur;
    }
  }

  // Order multi-day clusters smoothly by nearest cluster centroid (starting from Day 1)
  const nonEmptyBuckets = dayBuckets.filter((b) => b.length > 0);
  const orderedDayBuckets: TerceiraPlace[][] = [];
  if (nonEmptyBuckets.length > 0) {
    const remainingDays = [...nonEmptyBuckets];
    orderedDayBuckets.push(remainingDays.shift()!);
    while (remainingDays.length > 0) {
      const prevCentroid = getCentroid(orderedDayBuckets[orderedDayBuckets.length - 1]);
      let nearestDayIdx = 0;
      let nearestDayDist = Infinity;
      for (let i = 0; i < remainingDays.length; i++) {
        const d = calculateDistanceKm(prevCentroid, getCentroid(remainingDays[i]));
        if (d < nearestDayDist) {
          nearestDayDist = d;
          nearestDayIdx = i;
        }
      }
      orderedDayBuckets.push(remainingDays.splice(nearestDayIdx, 1)[0]);
    }
  }

  // Pad empty buckets if catalog was smaller than daysCount
  while (orderedDayBuckets.length < daysCount) {
    orderedDayBuckets.push([]);
  }

  // Order stops inside each day by shortest non-backtracking geographic path
  const rawDays: ItineraryDay[] = orderedDayBuckets.map((places, idx) => {
    const orderedPlaces = orderPlacesByShortestPath(places);
    const stops: ItineraryStop[] = orderedPlaces.map((place, stopIdx) => ({
      stopId: `${idx + 1}-${place.id}`,
      place,
      slot: getSlotForSequence(stopIdx, orderedPlaces.length, place),
    }));
    const fallbackZone = orderedPlaces[0]?.zone ?? 'Angra do Heroísmo';
    const primaryZone = inferPrimaryZone(stops, fallbackZone);
    return {
      dayNumber: idx + 1,
      title: buildDayTitle(idx + 1, primaryZone),
      primaryZone,
      stops,
      estimatedDayCostEur: 0,
      estimatedHours: 0,
      estimatedTravelKm: 0,
    };
  });

  const metrics = recalculateItineraryMetrics(rawDays, maxTotalBudgetEur);

  return {
    id: `terceira-${Date.now()}`,
    title: `Ilha Terceira em ${daysCount} ${daysCount === 1 ? 'Dia' : 'Dias'}`,
    createdAt: new Date().toISOString(),
    preferences: {
      ...preferences,
      days: daysCount,
      maxTotalBudgetEur,
      accessibilityNeeds,
    },
    days: metrics.days,
    totalEstimatedCostEur: metrics.totalEstimatedCostEur,
    totalStops: metrics.totalStops,
    budgetStatus: metrics.budgetStatus,
    budgetNote: metrics.budgetNote,
    excludedByAccessibilityCount,
  };
}

export function sortPlacesByProximityToDay(
  availablePlaces: TerceiraPlace[],
  dayStops: ItineraryStop[]
): { place: TerceiraPlace; distanceKm: number | null }[] {
  if (dayStops.length === 0) {
    return availablePlaces.map((place) => ({ place, distanceKm: null }));
  }

  const dayPlaces = dayStops.map((s) => s.place);
  return availablePlaces
    .map((place) => {
      const minDist = Math.min(
        ...dayPlaces.map((dp) => getDistanceBetweenPlacesKm(dp, place))
      );
      return { place, distanceKm: Number(minDist.toFixed(1)) };
    })
    .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
}

export function removeStopFromItinerary(
  itinerary: GeneratedItinerary,
  dayNumber: number,
  stopId: string
): GeneratedItinerary {
  const nextDays = itinerary.days.map((day) => {
    if (day.dayNumber !== dayNumber) return day;
    return {
      ...day,
      stops: day.stops.filter((s) => s.stopId !== stopId),
    };
  });
  const metrics = recalculateItineraryMetrics(
    nextDays,
    itinerary.preferences.maxTotalBudgetEur
  );
  return {
    ...itinerary,
    ...metrics,
  };
}

export function createCustomItineraryWithPlace(
  place: TerceiraPlace,
  preferences?: Partial<ItineraryPreferences>
): GeneratedItinerary {
  const daysCount = Math.max(1, Math.min(7, Math.round(preferences?.days ?? 1)));
  const maxTotalBudgetEur = Math.max(0, Math.round(preferences?.maxTotalBudgetEur ?? 55));
  const stop: ItineraryStop = {
    stopId: `1-${place.id}-${Date.now()}`,
    place,
    slot: place.bestTimeOfDay,
  };

  const rawDays: ItineraryDay[] = Array.from({ length: daysCount }, (_, idx) => {
    const dayNumber = idx + 1;
    const stops = dayNumber === 1 ? [stop] : [];
    const primaryZone = dayNumber === 1 ? place.zone : 'Angra do Heroísmo';
    return {
      dayNumber,
      title: buildDayTitle(dayNumber, primaryZone),
      primaryZone,
      stops,
      estimatedDayCostEur: 0,
      estimatedHours: 0,
      estimatedTravelKm: 0,
    };
  });

  const metrics = recalculateItineraryMetrics(rawDays, maxTotalBudgetEur);

  return {
    id: `terceira-custom-${Date.now()}`,
    title: `Ilha Terceira em ${daysCount} ${daysCount === 1 ? 'Dia' : 'Dias'}`,
    createdAt: new Date().toISOString(),
    preferences: {
      days: daysCount,
      startDate: preferences?.startDate,
      budgetTier: preferences?.budgetTier ?? 'balanced',
      maxTotalBudgetEur,
      interests: preferences?.interests?.length ? preferences.interests : [place.category],
      pace: preferences?.pace ?? 'moderate',
      accessibilityNeeds: preferences?.accessibilityNeeds ?? [],
    },
    days: metrics.days,
    totalEstimatedCostEur: metrics.totalEstimatedCostEur,
    totalStops: metrics.totalStops,
    budgetStatus: metrics.budgetStatus,
    budgetNote: metrics.budgetNote,
  };
}

export function addPlaceToItineraryDay(
  itinerary: GeneratedItinerary,
  dayNumber: number,
  place: TerceiraPlace
): GeneratedItinerary {
  const alreadyExists = itinerary.days.some((d) =>
    d.stops.some((s) => s.place.id === place.id)
  );
  if (alreadyExists) return itinerary;

  const resolvedDayNumber = itinerary.days.some((d) => d.dayNumber === dayNumber)
    ? dayNumber
    : (itinerary.days[0]?.dayNumber ?? 1);

  const nextDays = itinerary.days.map((day) => {
    if (day.dayNumber !== resolvedDayNumber) return day;
    const newStop: ItineraryStop = {
      stopId: `${resolvedDayNumber}-${place.id}-${Date.now()}`,
      place,
      slot: place.bestTimeOfDay,
    };
    return {
      ...day,
      stops: [...day.stops, newStop],
    };
  });

  const metrics = recalculateItineraryMetrics(
    nextDays,
    itinerary.preferences.maxTotalBudgetEur
  );
  return {
    ...itinerary,
    ...metrics,
  };
}

export function swapStopPlace(
  itinerary: GeneratedItinerary,
  dayNumber: number,
  stopId: string,
  newPlace: TerceiraPlace
): GeneratedItinerary {
  const nextDays = itinerary.days.map((day) => {
    if (day.dayNumber !== dayNumber) return day;
    return {
      ...day,
      stops: day.stops.map((s) =>
        s.stopId === stopId
          ? {
              stopId: `${dayNumber}-${newPlace.id}-${Date.now()}`,
              place: newPlace,
              slot: s.slot,
            }
          : s
      ),
    };
  });
  const metrics = recalculateItineraryMetrics(
    nextDays,
    itinerary.preferences.maxTotalBudgetEur
  );
  return {
    ...itinerary,
    ...metrics,
  };
}

export function moveStopWithinDay(
  itinerary: GeneratedItinerary,
  dayNumber: number,
  stopId: string,
  direction: 'up' | 'down'
): GeneratedItinerary {
  const nextDays = itinerary.days.map((day) => {
    if (day.dayNumber !== dayNumber) return day;
    const index = day.stops.findIndex((s) => s.stopId === stopId);
    if (index < 0) return day;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= day.stops.length) return day;
    const reordered = [...day.stops];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    return {
      ...day,
      stops: reordered.map((s, idx) => ({
        ...s,
        slot: getSlotForSequence(idx, reordered.length, s.place),
      })),
    };
  });

  const metrics = recalculateItineraryMetrics(
    nextDays,
    itinerary.preferences.maxTotalBudgetEur
  );
  return {
    ...itinerary,
    ...metrics,
  };
}

export interface ClosedStopReference {
  dayNumber: number;
  stop: ItineraryStop;
}

export function getClosedStopsInItinerary(
  itinerary: GeneratedItinerary | null | undefined
): ClosedStopReference[] {
  if (!itinerary) return [];
  const closedStops: ClosedStopReference[] = [];
  for (const day of itinerary.days) {
    for (const stop of day.stops) {
      if (isPlaceTemporarilyClosed(stop.place)) {
        closedStops.push({ dayNumber: day.dayNumber, stop });
      }
    }
  }
  return closedStops;
}

export function removeClosedStopsFromItinerary(
  itinerary: GeneratedItinerary
): GeneratedItinerary {
  const nextDays = itinerary.days.map((day) => ({
    ...day,
    stops: day.stops.filter((stop) => !isPlaceTemporarilyClosed(stop.place)),
  }));
  const metrics = recalculateItineraryMetrics(
    nextDays,
    itinerary.preferences.maxTotalBudgetEur
  );
  return {
    ...itinerary,
    ...metrics,
  };
}

export function getAvailablePlacesForItinerary(
  itinerary: GeneratedItinerary,
  placesCatalog: TerceiraPlace[] = TERCEIRA_PLACES,
  options?: { includeClosed?: boolean }
): TerceiraPlace[] {
  const includeClosed = options?.includeClosed ?? false;
  const usedIds = new Set<string>();
  for (const day of itinerary.days) {
    for (const stop of day.stops) {
      usedIds.add(stop.place.id);
    }
  }
  return placesCatalog.filter(
    (p) => (includeClosed || !isPlaceTemporarilyClosed(p)) && !usedIds.has(p.id)
  );
}

export type PlaceRainSuitability = 'indoor' | 'sheltered' | 'outdoor_exposed';

const INDOOR_RAIN_PLACE_IDS = new Set<string>([
  'museu-angra-heroismo',
  'palacio-capitaes-generais',
  'vinho-dos-biscoitos',
  'se-catedral-angra',
  'igreja-da-misericordia',
  'queijaria-vaquinha',
  'gruta-do-natal',
  'algar-do-carvao',
]);

const SHELTERED_RAIN_PLACE_IDS = new Set<string>([
  'angra-do-heroismo',
  'praia-da-vitoria',
  'forte-sao-sebastiao',
  'imperio-da-caridade',
  'imperio-sao-sebastiao',
  'porto-sao-mateus',
]);

const HIGH_ALTITUDE_FOG_PLACE_IDS = new Set<string>([
  'serra-do-cume',
  'serra-santa-barbara',
  'miradouro-pico-alto',
]);

export function getPlaceRainSuitability(place: TerceiraPlace): PlaceRainSuitability {
  if (INDOOR_RAIN_PLACE_IDS.has(place.id) || place.placeType === 'museums') {
    return 'indoor';
  }
  if (SHELTERED_RAIN_PLACE_IDS.has(place.id)) {
    return 'sheltered';
  }
  return 'outdoor_exposed';
}

export function isHighAltitudeFogSensitive(place: TerceiraPlace): boolean {
  return (
    HIGH_ALTITUDE_FOG_PLACE_IDS.has(place.id) ||
    (place.zone === 'Interior & Serra' && place.placeType === 'viewpoints')
  );
}

export interface RainPlanBReplacement {
  stopId: string;
  fromPlace: TerceiraPlace;
  toPlace: TerceiraPlace;
  reason: 'rain' | 'fog' | 'closed';
  alternativeOptions: TerceiraPlace[];
}

export interface RainPlanBPreview {
  dayNumber: number;
  mode: 'rain' | 'fog';
  keptPlaces: TerceiraPlace[];
  replacements: RainPlanBReplacement[];
  unreplacedPlaces: TerceiraPlace[];
  originalDayCostEur: number;
  projectedDayCostEur: number;
  updatedDay: ItineraryDay;
}

export function buildRainyDayPlanBPreview(
  itinerary: GeneratedItinerary,
  dayNumber: number,
  options: { isRainy?: boolean; mountainFogRisk?: boolean } = {},
  placesCatalog: TerceiraPlace[] = TERCEIRA_PLACES
): RainPlanBPreview | null {
  const targetDay = itinerary.days.find((d) => d.dayNumber === dayNumber);
  if (!targetDay || targetDay.stops.length === 0) return null;

  const isRainy = options.isRainy ?? true;
  const mountainFogRisk = options.mountainFogRisk ?? isRainy;
  if (!isRainy && !mountainFogRisk) return null;

  const accessibilityNeeds = itinerary.preferences.accessibilityNeeds ?? [];
  const usedInOtherDays = new Set<string>();
  let otherDaysCostEur = 0;

  for (const day of itinerary.days) {
    if (day.dayNumber === dayNumber) continue;
    for (const stop of day.stops) {
      usedInOtherDays.add(stop.place.id);
      otherDaysCostEur += stop.place.estimatedCostEur;
    }
  }

  const keptStops: ItineraryStop[] = [];
  const stopsToReplace: { stop: ItineraryStop; reason: 'rain' | 'fog' | 'closed' }[] = [];

  for (const stop of targetDay.stops) {
    if (isPlaceTemporarilyClosed(stop.place)) {
      stopsToReplace.push({ stop, reason: 'closed' });
      continue;
    }
    const suitability = getPlaceRainSuitability(stop.place);
    if (isRainy) {
      if (suitability === 'outdoor_exposed') {
        stopsToReplace.push({
          stop,
          reason: isHighAltitudeFogSensitive(stop.place) && mountainFogRisk ? 'fog' : 'rain',
        });
      } else {
        keptStops.push(stop);
      }
    } else if (mountainFogRisk && isHighAltitudeFogSensitive(stop.place)) {
      stopsToReplace.push({ stop, reason: 'fog' });
    } else {
      keptStops.push(stop);
    }
  }

  const usedIds = new Set<string>(usedInOtherDays);
  for (const s of keptStops) {
    usedIds.add(s.place.id);
  }

  const activeCompatiblePool = getCompatiblePlaces(
    placesCatalog.filter((p) => !isPlaceTemporarilyClosed(p)),
    accessibilityNeeds
  );

  const candidatesPool = activeCompatiblePool.filter((place) => {
    if (usedIds.has(place.id)) return false;
    const suit = getPlaceRainSuitability(place);
    if (isRainy) {
      return suit === 'indoor' || suit === 'sheltered';
    }
    // Fog-only mode: avoid high-altitude viewpoints, allow indoor/sheltered/coastal spots
    return !isHighAltitudeFogSensitive(place);
  });

  const replacements: RainPlanBReplacement[] = [];
  const unreplacedPlaces: TerceiraPlace[] = [];
  const chosenPlaces: TerceiraPlace[] = keptStops.map((s) => s.place);

  let runningDayCostEur = keptStops.reduce(
    (sum, s) => sum + s.place.estimatedCostEur,
    0
  );
  const maxBudgetEur = itinerary.preferences.maxTotalBudgetEur;
  const remainingPool = [...candidatesPool];

  const scoreCandidateForStop = (
    candidate: TerceiraPlace,
    stop: ItineraryStop,
    anchorPoint: { lat: number; lng: number },
    remainingBudget: number
  ): number => {
    const suit = getPlaceRainSuitability(candidate);
    let s = 0;

    if (isRainy) {
      s += suit === 'indoor' ? 140 : 45;
    } else {
      if (suit === 'indoor') s += 40;
      else if (suit === 'sheltered') s += 30;
      else if (candidate.placeType === 'viewpoints') s += 35;
    }

    if (itinerary.preferences.interests.includes(candidate.category)) {
      s += 28;
    }
    for (const sec of candidate.secondaryCategories) {
      if (itinerary.preferences.interests.includes(sec)) {
        s += 10;
      }
    }

    if (maxBudgetEur === 0) {
      s += candidate.estimatedCostEur === 0 ? 120 : -400;
    } else if (candidate.estimatedCostEur === 0) {
      s += remainingBudget < 10 ? 35 : 14;
    } else if (candidate.estimatedCostEur <= remainingBudget) {
      s += 16;
    } else {
      s -= 140;
    }

    const distKm = calculateDistanceKm(anchorPoint, getPlaceCoordinates(candidate));
    s += computeProximityScore(distKm);
    if (candidate.zone === stop.place.zone) {
      s += 12;
    }
    return s;
  };

  for (const { stop, reason } of stopsToReplace) {
    const anchorPoint =
      chosenPlaces.length > 0 ? getCentroid(chosenPlaces) : getPlaceCoordinates(stop.place);
    const remainingBudget = Math.max(0, maxBudgetEur - otherDaysCostEur - runningDayCostEur);

    const ranked = remainingPool
      .map((candidate, index) => ({
        candidate,
        index,
        score: scoreCandidateForStop(candidate, stop, anchorPoint, remainingBudget),
      }))
      .sort((a, b) => b.score - a.score);

    if (ranked.length > 0) {
      const bestEntry = ranked[0];
      const [picked] = remainingPool.splice(bestEntry.index, 1);
      usedIds.add(picked.id);
      chosenPlaces.push(picked);
      runningDayCostEur += picked.estimatedCostEur;

      // Provide up to 4 alternative sheltered options for user customization
      const alternativeOptions = ranked
        .slice(1)
        .map((r) => r.candidate)
        .slice(0, 4);

      replacements.push({
        stopId: stop.stopId,
        fromPlace: stop.place,
        toPlace: picked,
        reason,
        alternativeOptions,
      });
    } else {
      unreplacedPlaces.push(stop.place);
      chosenPlaces.push(stop.place);
      runningDayCostEur += stop.place.estimatedCostEur;
    }
  }

  const orderedPlaces = orderPlacesByShortestPath(chosenPlaces);
  const newStops: ItineraryStop[] = orderedPlaces.map((place, idx) => ({
    stopId: `${dayNumber}-${place.id}-planb-${idx}`,
    place,
    slot: getSlotForSequence(idx, orderedPlaces.length, place),
  }));

  const trialDays = itinerary.days.map((day) =>
    day.dayNumber === dayNumber
      ? {
          ...day,
          stops: newStops,
        }
      : day
  );
  const trialMetrics = recalculateItineraryMetrics(trialDays, maxBudgetEur);
  const updatedDay =
    trialMetrics.days.find((d) => d.dayNumber === dayNumber) ?? targetDay;

  return {
    dayNumber,
    mode: isRainy ? 'rain' : 'fog',
    keptPlaces: keptStops.map((s) => s.place),
    replacements,
    unreplacedPlaces,
    originalDayCostEur: targetDay.estimatedDayCostEur,
    projectedDayCostEur: updatedDay.estimatedDayCostEur,
    updatedDay,
  };
}

export function buildCustomizedPlanBDay(
  itinerary: GeneratedItinerary,
  dayNumber: number,
  selectedReplacements: Record<string, TerceiraPlace | null>
): ItineraryDay | null {
  const targetDay = itinerary.days.find((d) => d.dayNumber === dayNumber);
  if (!targetDay) return null;

  const usedOtherIds = new Set<string>();
  for (const d of itinerary.days) {
    if (d.dayNumber === dayNumber) continue;
    for (const s of d.stops) {
      usedOtherIds.add(s.place.id);
    }
  }

  const chosenPlaces: TerceiraPlace[] = [];
  const chosenIds = new Set<string>();

  for (const stop of targetDay.stops) {
    const override = selectedReplacements[stop.stopId];
    const candidate =
      override && !usedOtherIds.has(override.id) && !chosenIds.has(override.id)
        ? override
        : stop.place;
    if (!chosenIds.has(candidate.id)) {
      chosenIds.add(candidate.id);
      chosenPlaces.push(candidate);
    }
  }

  const orderedPlaces = orderPlacesByShortestPath(chosenPlaces);
  const newStops: ItineraryStop[] = orderedPlaces.map((place, idx) => ({
    stopId: `${dayNumber}-${place.id}-planb-${idx}`,
    place,
    slot: getSlotForSequence(idx, orderedPlaces.length, place),
  }));

  const trialDays = itinerary.days.map((d) =>
    d.dayNumber === dayNumber ? { ...d, stops: newStops } : d
  );
  const trialMetrics = recalculateItineraryMetrics(
    trialDays,
    itinerary.preferences.maxTotalBudgetEur
  );
  return trialMetrics.days.find((d) => d.dayNumber === dayNumber) ?? null;
}

export function buildBatchRainPlanBUpdates(
  itinerary: GeneratedItinerary,
  dayConditions: Record<number, { isRainy: boolean; mountainFogRisk: boolean }>,
  placesCatalog: TerceiraPlace[] = TERCEIRA_PLACES
): {
  updatedDays: ItineraryDay[];
  originalDayBackups: Record<number, ItineraryDay>;
  totalReplacements: number;
} {
  let rollingItinerary = itinerary;
  const updatedDays: ItineraryDay[] = [];
  const originalDayBackups: Record<number, ItineraryDay> = {};
  let totalReplacements = 0;

  for (const day of itinerary.days) {
    const cond = dayConditions[day.dayNumber];
    if (!cond || (!cond.isRainy && !cond.mountainFogRisk)) continue;
    const preview = buildRainyDayPlanBPreview(
      rollingItinerary,
      day.dayNumber,
      cond,
      placesCatalog
    );
    if (preview && preview.replacements.length > 0) {
      originalDayBackups[day.dayNumber] = day;
      updatedDays.push(preview.updatedDay);
      totalReplacements += preview.replacements.length;
      rollingItinerary = applyDayUpdateToItinerary(rollingItinerary, preview.updatedDay);
    }
  }

  return {
    updatedDays,
    originalDayBackups,
    totalReplacements,
  };
}

export function applyDayUpdateToItinerary(
  itinerary: GeneratedItinerary,
  updatedDay: ItineraryDay
): GeneratedItinerary {
  const usedInOtherDays = new Set<string>();
  for (const day of itinerary.days) {
    if (day.dayNumber !== updatedDay.dayNumber) {
      for (const s of day.stops) {
        usedInOtherDays.add(s.place.id);
      }
    }
  }

  const nextDays = itinerary.days.map((day) =>
    day.dayNumber === updatedDay.dayNumber
      ? {
          ...updatedDay,
          stops: updatedDay.stops.filter((s) => !usedInOtherDays.has(s.place.id)),
        }
      : day
  );

  const metrics = recalculateItineraryMetrics(
    nextDays,
    itinerary.preferences.maxTotalBudgetEur
  );

  return {
    ...itinerary,
    ...metrics,
  };
}

