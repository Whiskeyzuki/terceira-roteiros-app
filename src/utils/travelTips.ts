import type { AppLanguage } from './settings.ts';

export type TravelTipTopic = 'all' | 'season' | 'etiquette' | 'transport' | 'practical';

export interface TravelTipCard {
  id: string;
  category: Exclude<TravelTipTopic, 'all'>;
  title: string;
  summary: string;
  bullets: string[];
  highlight?: string;
}

export interface TravelTipSource {
  title: string;
  url: string;
  domain: string;
}

export interface TravelTipsPayload {
  language: AppLanguage;
  topic: TravelTipTopic;
  updatedAt: string;
  overview: string;
  tips: TravelTipCard[];
  sources: TravelTipSource[];
  searchQueries: string[];
  cached?: boolean;
  modelUsed?: string;
}

export interface TravelTipTopicOption {
  id: TravelTipTopic;
  label: string;
}

const VALID_TOPICS = new Set<TravelTipTopic>([
  'all',
  'season',
  'etiquette',
  'transport',
  'practical',
]);

const VALID_CARD_CATEGORIES = new Set<Exclude<TravelTipTopic, 'all'>>([
  'season',
  'etiquette',
  'transport',
  'practical',
]);

export function normalizeTravelTipTopic(raw: unknown): TravelTipTopic {
  if (typeof raw === 'string') {
    const cleaned = raw.trim().toLowerCase() as TravelTipTopic;
    if (VALID_TOPICS.has(cleaned)) {
      return cleaned;
    }
  }
  return 'all';
}

export function getTravelTipsTopicOptions(language: AppLanguage): TravelTipTopicOption[] {
  if (language === 'en') {
    return [
      { id: 'all', label: 'All essentials' },
      { id: 'season', label: 'Best time to visit' },
      { id: 'etiquette', label: 'Local etiquette' },
      { id: 'transport', label: 'Getting around' },
      { id: 'practical', label: 'Weather & packing' },
    ];
  }
  return [
    { id: 'all', label: 'Todos os essenciais' },
    { id: 'season', label: 'Melhor época' },
    { id: 'etiquette', label: 'Etiqueta local' },
    { id: 'transport', label: 'Transportes' },
    { id: 'practical', label: 'Clima e preparação' },
  ];
}

export function extractHostname(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return parsed.hostname.replace(/^www\./i, '');
  } catch {
    return '';
  }
}

export function extractGroundingSources(groundingChunks: unknown): TravelTipSource[] {
  if (!Array.isArray(groundingChunks)) return [];

  const seenUrls = new Set<string>();
  const sources: TravelTipSource[] = [];

  for (const chunk of groundingChunks) {
    if (!chunk || typeof chunk !== 'object') continue;
    const web = (chunk as { web?: { uri?: unknown; title?: unknown } }).web;
    if (!web || typeof web.uri !== 'string') continue;

    const url = web.uri.trim();
    if (!/^https?:\/\//i.test(url)) continue;
    if (seenUrls.has(url)) continue;

    const domain = extractHostname(url);
    if (!domain) continue;

    seenUrls.add(url);
    const rawTitle = typeof web.title === 'string' ? web.title.trim() : '';
    sources.push({
      title: rawTitle || domain,
      url,
      domain,
    });

    if (sources.length >= 8) break;
  }

  return sources;
}

function normalizeCardCategory(raw: unknown, titleHint = ''): Exclude<TravelTipTopic, 'all'> {
  if (typeof raw === 'string') {
    const lower = raw.trim().toLowerCase() as Exclude<TravelTipTopic, 'all'>;
    if (VALID_CARD_CATEGORIES.has(lower)) return lower;
  }
  const combined = `${String(raw ?? '')} ${titleHint}`.toLowerCase();
  if (
    combined.includes('época') ||
    combined.includes('epoca') ||
    combined.includes('season') ||
    combined.includes('visit') ||
    combined.includes('fest') ||
    combined.includes('quando')
  ) {
    return 'season';
  }
  if (
    combined.includes('etiquet') ||
    combined.includes('cultur') ||
    combined.includes('costum') ||
    combined.includes('trad') ||
    combined.includes('império') ||
    combined.includes('tourada')
  ) {
    return 'etiquette';
  }
  if (
    combined.includes('transport') ||
    combined.includes('carro') ||
    combined.includes('autocarro') ||
    combined.includes('bus') ||
    combined.includes('taxi') ||
    combined.includes('táxi') ||
    combined.includes('driving') ||
    combined.includes('around')
  ) {
    return 'transport';
  }
  return 'practical';
}

function tryExtractJsonObject(rawText: string): Record<string, unknown> | null {
  const withoutFences = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    const parsed = JSON.parse(withoutFences);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Try extracting the outermost JSON object if the model added introductory prose
    const firstBrace = rawText.indexOf('{');
    const lastBrace = rawText.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        const sliced = rawText.slice(firstBrace, lastBrace + 1);
        const parsed = JSON.parse(sliced);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed as Record<string, unknown>;
        }
      } catch {
        return null;
      }
    }
  }
  return null;
}

function stripCitationMarkers(text: string): string {
  return text
    .replace(/\s*\[\d+(?:,\s*\d+)*\]/g, '')
    .replace(/\s+([.,;:!?])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function parseTravelTipsModelText(
  rawText: string,
  language: AppLanguage
): { overview: string; tips: TravelTipCard[] } | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  const jsonObj = tryExtractJsonObject(trimmed);
  if (jsonObj && Array.isArray(jsonObj.tips)) {
    const overview =
      typeof jsonObj.overview === 'string' && jsonObj.overview.trim()
        ? stripCitationMarkers(jsonObj.overview)
        : language === 'en'
          ? 'Up-to-date practical guidance for visiting Terceira Island.'
          : 'Conselhos práticos atualizados para visitar a Ilha Terceira.';

    const tips: TravelTipCard[] = [];
    for (let i = 0; i < jsonObj.tips.length; i++) {
      const item = jsonObj.tips[i];
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const title = typeof rec.title === 'string' ? stripCitationMarkers(rec.title) : '';
      const summary = typeof rec.summary === 'string' ? stripCitationMarkers(rec.summary) : '';
      const bullets = Array.isArray(rec.bullets)
        ? rec.bullets
            .filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
            .map(stripCitationMarkers)
            .slice(0, 4)
        : [];
      const highlight =
        typeof rec.highlight === 'string' && rec.highlight.trim()
          ? stripCitationMarkers(rec.highlight)
          : undefined;

      if (!title || (!summary && bullets.length === 0)) continue;

      const category = normalizeCardCategory(rec.category, title);
      tips.push({
        id:
          typeof rec.id === 'string' && rec.id.trim()
            ? rec.id.trim()
            : `${category}-${i + 1}`,
        category,
        title,
        summary,
        bullets,
        highlight,
      });

      if (tips.length >= 6) break;
    }

    if (tips.length > 0) {
      return { overview, tips };
    }
  }

  // Fallback parser when the model responds with Markdown headings instead of JSON
  const sections = trimmed.split(/^#{2,3}\s+/m).filter((s) => s.trim().length > 0);
  if (sections.length >= 2) {
    const overviewCandidate =
      !trimmed.startsWith('#') && sections.length > 1
        ? stripCitationMarkers(sections.shift() ?? '')
        : language === 'en'
          ? 'Up-to-date practical guidance for visiting Terceira Island.'
          : 'Conselhos práticos atualizados para visitar a Ilha Terceira.';

    const tips: TravelTipCard[] = [];
    sections.forEach((sec, idx) => {
      const lines = sec
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length === 0) return;
      const title = stripCitationMarkers(lines[0].replace(/\*\*/g, ''));
      const bullets: string[] = [];
      const bodyParts: string[] = [];

      for (const line of lines.slice(1)) {
        if (/^[-*•]\s+/.test(line)) {
          bullets.push(stripCitationMarkers(line.replace(/^[-*•]\s+/, '').replace(/\*\*/g, '')));
        } else {
          bodyParts.push(stripCitationMarkers(line.replace(/\*\*/g, '')));
        }
      }

      const summary = bodyParts.join(' ');
      if (title && (summary || bullets.length > 0)) {
        const category = normalizeCardCategory('', title);
        tips.push({
          id: `${category}-${idx + 1}`,
          category,
          title,
          summary: summary || bullets[0] || '',
          bullets: bullets.slice(0, 4),
        });
      }
    });

    if (tips.length > 0) {
      return {
        overview: overviewCandidate,
        tips: tips.slice(0, 6),
      };
    }
  }

  return null;
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface LiveSearchSnippet {
  title: string;
  url: string;
  domain: string;
  sourceName: string;
  pubDate?: string;
}

export function parseGoogleNewsRssXml(xml: string, limit = 6): LiveSearchSnippet[] {
  if (!xml || typeof xml !== 'string') return [];

  const items: LiveSearchSnippet[] = [];
  const seenUrls = new Set<string>();
  const itemMatches = xml.match(/<item\b[^>]*>[\s\S]*?<\/item>/gi) ?? [];

  for (const itemXml of itemMatches) {
    const titleMatch = itemXml.match(/<title>([\s\S]*?)<\/title>/i);
    const linkMatch = itemXml.match(/<link>([\s\S]*?)<\/link>/i);
    const pubDateMatch = itemXml.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
    const sourceMatch = itemXml.match(
      /<source(?:\s+url="([^"]*)")?[^>]*>([\s\S]*?)<\/source>/i
    );

    const rawTitle = titleMatch ? decodeXmlEntities(titleMatch[1]) : '';
    const url = linkMatch ? decodeXmlEntities(linkMatch[1]) : '';
    const sourceUrl = sourceMatch?.[1] ? decodeXmlEntities(sourceMatch[1]) : '';
    const sourceName = sourceMatch?.[2] ? decodeXmlEntities(sourceMatch[2]) : '';
    const pubDate = pubDateMatch ? decodeXmlEntities(pubDateMatch[1]) : undefined;

    if (!rawTitle || !/^https?:\/\//i.test(url) || seenUrls.has(url)) continue;

    seenUrls.add(url);
    const domain = extractHostname(sourceUrl || url) || 'news.google.com';
    items.push({
      title: rawTitle,
      url,
      domain,
      sourceName: sourceName || domain,
      pubDate,
    });

    if (items.length >= limit) break;
  }

  return items;
}

export function formatOpenMeteoSummary(rawJson: unknown, language: AppLanguage): string | null {
  if (!rawJson || typeof rawJson !== 'object') return null;
  const obj = rawJson as {
    current?: { temperature_2m?: number; wind_speed_10m?: number };
    daily?: {
      temperature_2m_max?: number[];
      temperature_2m_min?: number[];
      precipitation_probability_max?: number[];
    };
  };

  const tempNow = obj.current?.temperature_2m;
  const windNow = obj.current?.wind_speed_10m;
  const max0 = obj.daily?.temperature_2m_max?.[0];
  const min0 = obj.daily?.temperature_2m_min?.[0];
  const rain0 = obj.daily?.precipitation_probability_max?.[0];

  if (typeof tempNow !== 'number') return null;

  if (language === 'en') {
    const parts = [`Current weather in Angra do Heroísmo (Terceira): ${Math.round(tempNow)}°C`];
    if (typeof windNow === 'number') parts.push(`wind ${Math.round(windNow)} km/h`);
    if (typeof min0 === 'number' && typeof max0 === 'number') {
      parts.push(`today ${Math.round(min0)}–${Math.round(max0)}°C`);
    }
    if (typeof rain0 === 'number') parts.push(`rain chance ${Math.round(rain0)}%`);
    return `${parts.join(', ')}.`;
  }

  const parts = [`Meteorologia atual em Angra do Heroísmo (Terceira): ${Math.round(tempNow)} °C`];
  if (typeof windNow === 'number') parts.push(`vento ${Math.round(windNow)} km/h`);
  if (typeof min0 === 'number' && typeof max0 === 'number') {
    parts.push(`hoje ${Math.round(min0)}–${Math.round(max0)} °C`);
  }
  if (typeof rain0 === 'number') parts.push(`probabilidade de chuva ${Math.round(rain0)}%`);
  return `${parts.join(', ')}.`;
}

