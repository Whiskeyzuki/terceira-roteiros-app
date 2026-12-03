import { TERCEIRA_PLACES } from '../data/terceiraPlaces';
import { getLocalizedTerceiraPlace, getZoneLabel } from '../data/terceiraPlacesEn';
import { GeneratedItinerary, TerceiraPlace } from '../types/terceira';
import { AppLanguage } from './settings';

export type QuickJumpTarget =
  | { kind: 'tab'; tab: 'home' | 'builder' | 'itinerary' | 'explore' | 'saved' | 'settings' }
  | { kind: 'explore_map' }
  | { kind: 'itinerary_map' }
  | { kind: 'itinerary_day'; dayNumber: number }
  | { kind: 'itinerary_stop'; dayNumber: number; placeId: string }
  | { kind: 'place_photo'; place: TerceiraPlace };

export interface QuickJumpItem {
  id: string;
  group: 'section' | 'itinerary' | 'place';
  label: string;
  subtitle: string;
  keywords: string;
  target: QuickJumpTarget;
}

export function normalizeSearchText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function buildQuickJumpCatalog(
  itinerary: GeneratedItinerary | null,
  language: AppLanguage,
  places: TerceiraPlace[] = TERCEIRA_PLACES
): QuickJumpItem[] {
  const isEn = language === 'en';
  const items: QuickJumpItem[] = [
    {
      id: 'tab-home',
      group: 'section',
      label: isEn ? 'Home & Travel Tips' : 'Início & Dicas de Viagem',
      subtitle: isEn ? 'Island overview and practical travel tips' : 'Visão geral e dicas práticas da ilha',
      keywords: 'inicio home dicas tips ilha terceira',
      target: { kind: 'tab', tab: 'home' },
    },
    {
      id: 'tab-builder',
      group: 'section',
      label: isEn ? 'Create Itinerary' : 'Criar Roteiro',
      subtitle: isEn ? 'Set days, budget, interests & accessibility' : 'Definir dias, orçamento, interesses e acessibilidade',
      keywords: 'criar planear configure roteiro builder orcamento dias',
      target: { kind: 'tab', tab: 'builder' },
    },
    {
      id: 'tab-itinerary',
      group: 'section',
      label: isEn ? 'My Itinerary & Rain Plan B' : 'O Meu Roteiro & Plano B de Chuva',
      subtitle: itinerary
        ? isEn
          ? `${itinerary.days.length} days · ${itinerary.totalStops} stops · weather & nearby map`
          : `${itinerary.days.length} dias · ${itinerary.totalStops} paragens · tempo e plano B`
        : isEn
          ? 'Open active trip timeline'
          : 'Abrir cronograma da viagem',
      keywords: 'meu roteiro plano b chuva tempo ipma nevoeiro paragens itinerary rain weather',
      target: { kind: 'tab', tab: 'itinerary' },
    },
    {
      id: 'tab-explore',
      group: 'section',
      label: isEn ? 'Explore 41 Places' : 'Explorar 41 Locais',
      subtitle: isEn ? 'Photo gallery, zones & filters' : 'Galeria fotográfica, zonas e filtros',
      keywords: 'explorar locais galeria fotos lugares explore places',
      target: { kind: 'tab', tab: 'explore' },
    },
    {
      id: 'explore-map',
      group: 'section',
      label: isEn ? 'Terceira Island Map (CARTO)' : 'Mapa da Ilha Terceira (CARTO)',
      subtitle: isEn ? 'All 41 landmarks plotted across the island' : 'Todos os 41 pontos no mapa interativo',
      keywords: 'mapa ilha carto explorar locais map island',
      target: { kind: 'explore_map' },
    },
    {
      id: 'tab-saved',
      group: 'section',
      label: isEn ? 'Saved Itineraries' : 'Roteiros Guardados',
      subtitle: isEn ? 'Resume saved trips from this browser' : 'Retomar roteiros guardados',
      keywords: 'guardados favoritos saved trips',
      target: { kind: 'tab', tab: 'saved' },
    },
    {
      id: 'tab-settings',
      group: 'section',
      label: isEn ? 'Settings (Language & Theme)' : 'Definições (Idioma & Tema)',
      subtitle: isEn ? 'Portuguese / English and Light / Dark mode' : 'Português / Inglês e Modo Claro / Escuro',
      keywords: 'definicoes settings tema escuro dark idioma language',
      target: { kind: 'tab', tab: 'settings' },
    },
  ];

  if (itinerary) {
    items.push({
      id: 'itinerary-map',
      group: 'itinerary',
      label: isEn ? 'Itinerary Route Map' : 'Mapa de Percurso do Roteiro',
      subtitle: isEn ? 'CARTO route lines & nearby attractions' : 'Percurso CARTO e atrações próximas',
      keywords: 'mapa roteiro percurso rota direcoes map route',
      target: { kind: 'itinerary_map' },
    });

    for (const day of itinerary.days) {
      const zoneLabel = getZoneLabel(day.primaryZone, language);
      items.push({
        id: `itinerary-day-${day.dayNumber}`,
        group: 'itinerary',
        label: isEn ? `Day ${day.dayNumber} · ${zoneLabel}` : `Dia ${day.dayNumber} · ${zoneLabel}`,
        subtitle: isEn
          ? `${day.stops.length} stops · €${day.estimatedDayCostEur}`
          : `${day.stops.length} paragens · ${day.estimatedDayCostEur} €`,
        keywords: `dia ${day.dayNumber} day ${day.dayNumber} ${zoneLabel} plano b chuva`,
        target: { kind: 'itinerary_day', dayNumber: day.dayNumber },
      });

      for (const stop of day.stops) {
        const loc = getLocalizedTerceiraPlace(stop.place, language);
        items.push({
          id: `itinerary-stop-${stop.stopId}`,
          group: 'itinerary',
          label: loc.name,
          subtitle: isEn
            ? `In Day ${day.dayNumber} · ${stop.slot}`
            : `No Dia ${day.dayNumber} · ${stop.slot}`,
          keywords: `${loc.name} ${zoneLabel} dia ${day.dayNumber} paragem`,
          target: { kind: 'itinerary_stop', dayNumber: day.dayNumber, placeId: stop.place.id },
        });
      }
    }
  }

  for (const place of places) {
    const loc = getLocalizedTerceiraPlace(place, language);
    const zoneLabel = getZoneLabel(place.zone, language);
    items.push({
      id: `place-${place.id}`,
      group: 'place',
      label: loc.name,
      subtitle: `${zoneLabel} · ${
        place.estimatedCostEur === 0
          ? isEn
            ? 'Free'
            : 'Gratuito'
          : isEn
            ? `€${place.estimatedCostEur}`
            : `${place.estimatedCostEur} €`
      }`,
      keywords: `${loc.name} ${place.name} ${zoneLabel} ${place.placeType} ${loc.shortSummary}`,
      target: { kind: 'place_photo', place },
    });
  }

  return items;
}

export function filterQuickJumpItems(
  catalog: QuickJumpItem[],
  query: string,
  limit = 12
): QuickJumpItem[] {
  const norm = normalizeSearchText(query);
  if (!norm) {
    return catalog.filter((item) => item.group !== 'place').slice(0, limit);
  }

  const tokens = norm.split(/\s+/).filter(Boolean);
  const scored: { item: QuickJumpItem; score: number }[] = [];

  for (const item of catalog) {
    const labelNorm = normalizeSearchText(item.label);
    const hayNorm = `${labelNorm} ${normalizeSearchText(item.subtitle)} ${normalizeSearchText(item.keywords)}`;
    if (!tokens.every((t) => hayNorm.includes(t))) continue;

    let score = 0;
    if (labelNorm.startsWith(norm)) score += 120;
    else if (labelNorm.includes(norm)) score += 75;
    if (item.group === 'section') score += 25;
    else if (item.group === 'itinerary') score += 20;

    scored.push({ item, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.item);
}
