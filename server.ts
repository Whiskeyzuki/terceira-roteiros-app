import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  extractGroundingSources,
  formatOpenMeteoSummary,
  normalizeTravelTipTopic,
  parseGoogleNewsRssXml,
  parseTravelTipsModelText,
  type TravelTipsPayload,
  type TravelTipSource,
  type TravelTipTopic,
} from './src/utils/travelTips.ts';
import {
  fetchCombinedTerceiraWeather,
  type TerceiraWeatherPayload,
} from './src/utils/weather.ts';
import {
  EAT_PRIMARY_TYPES,
  EXCLUDED_PRIMARY_TYPES,
  GOOGLE_PLACES_FIELD_MASK,
  normalizeGooglePlacesResponse,
  SHOP_PRIMARY_TYPES,
  type NearbyPlaceCategory,
  type NearbyPlacesResponse,
} from './src/utils/nearbyGooglePlaces.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface IncomingHistoryMessage {
  role: 'user' | 'assistant';
  text: string;
}

interface IncomingContext {
  activeTab?: string;
  language?: string;
  theme?: string;
  hasItinerary?: boolean;
  itineraryDays?: number | null;
  savedCount?: number;
  exploreViewMode?: string;
  selectedPlaceType?: string;
}

interface ExtractedGeminiError {
  statusCode: number;
  reason: string;
  message: string;
}

const APP_KNOWLEDGE_GUIDE = `
Você é o Assistente de Apoio ao Cliente da aplicação web "Terceira Roteiros" (exclusiva para turismo na Ilha Terceira, Açores).
A sua função é guiar o utilizador passo a passo pela aplicação, responder a dúvidas sobre como usar cada funcionalidade e sugerir botões de navegação direta.

ESTRUTURA REAL DA APLICAÇÃO:
1. Separadores principais (barra superior e rodapé):
   - "home" (Início / Home): apresentação da ilha, fotografia em destaque do Miradouro da Serra do Cume, resumo, botões rápidos e secção "Dicas de Viagem" alimentada pelo Google Search (melhor época para visitar, etiqueta local, transportes e clima).
   - "builder" (Criar Roteiro / Create Itinerary):
     * Duração: 1 a 7 dias (botões - / + ou atalhos 2, 3, 5 dias).
     * Ritmo diário: Tranquilo (2 paragens/dia), Equilibrado (3 paragens/dia), Intenso (4 paragens/dia).
     * Orçamento: Económico, Equilibrado, Confortável + slider de 0 € até 350 € (0 € só escolhe locais gratuitos).
     * Interesses: Vulcões e Grutas, Miradouros, Mar e Piscinas, Património e Cultura, Vinhos & Tradições (vinhas dos Biscoitos e Queijaria Artesanal Vaquinha — a aplicação NÃO inclui restaurantes).
     * Acessibilidade e condições de saúde (8 opções): Mobilidade reduzida, Evitar escadas/declives, Esforço físico reduzido, Sensibilidade respiratória (evita enxofre/humidade), Evitar espaços fechados (exclui grutas), Apoio visual, Pausas e WC frequentes, Sensibilidade ao sol/calor.
     * Proximidade: o algoritmo agrupa paragens próximas entre si dentro de cada dia para evitar atravessar a ilha sem necessidade.
   - "itinerary" (O Meu Roteiro / My Itinerary):
     * Cronologia dia a dia (separador "Todos os dias" ou Dia 1, Dia 2, etc.).
     * Editar paragens: botões Subir/Descer, Ver no mapa, Trocar (alternativas ordenadas por proximidade), Remover, Adicionar paragem ao dia.
     * Ações no topo: Alterar preferências, Guardar Roteiro (guarda no navegador), Imprimir (window.print), Limpar roteiro ativo.
     * Meteorologia & Plano B: mostra previsão Open-Meteo por dia (Costa + risco de nevoeiro na Serra, nascer/pôr do sol) e permite pré-visualizar/aplicar um "Plano B" abrigado em dias de chuva (com opção de repor o plano original).
     * Mapa Interativo CARTO Basemaps + OSRM: mostra pinos numerados por dia, traçado real de carro ou a pé, tempo/distância estimados, botão "Abrir rota no GPS" (Google Maps) e painel "Atrações Turísticas Próximas" (com raio de 1 km a 10 km).
   - "explore" (Explorar Locais / Explore Places):
     * 41 pontos turísticos catalogados da Terceira divididos por 8 tipos exatos (40 ativos atualmente; Mercado Duque de Bragança está marcado como "Fechado · Em reconstrução" e excluído automaticamente de novos roteiros):
       - museums (Museus: Museu do Vinho dos Biscoitos, Museu de Angra do Heroísmo, Palácio dos Capitães-Generais)
       - viewpoints (Miradouros: Serra do Cume, Raminho, Ponta das Contendas, Miradouro do Facho, Alto da Memória, Serra de Santa Bárbara, Cruz do Canário, Pico Alto, Ilhéus das Cabras)
       - castles_forts (Castelos & Fortalezas: Monte Brasil / Fortaleza S. João Baptista, Forte S. Sebastião, Forte do Negrito)
       - caves_volcanoes (Grutas & Vulcões: Algar do Carvão, Gruta do Natal, Furnas do Enxofre)
       - pools_beaches (Piscinas & Praias: Biscoitos, Baía da Praia da Vitória, Porto Martins, Silveira, Negrito, Salgueiros, Baía da Salga, Quatro Ribeiras)
       - gardens_lagoons (Jardins & Lagoas: Jardim Duque da Terceira, Lagoa das Patas, Paul da Praia da Vitória, Parque Urbano do Relvão)
       - monuments_heritage (Igrejas & Património: Centro UNESCO de Angra, Império da Caridade, Sé Catedral, Igreja da Misericórdia, Império de São Sebastião, Porto de São Mateus, Queijaria Vaquinha, Mercado Duque de Bragança [temporariamente fechado para reconstrução])
       - trails_lighthouses (Trilhos & Faróis: Farol da Serreta, Trilho dos Mistérios Negros, Trilho Baías da Agualva)
     * Inclui pesquisa de texto, filtro por 4 zonas da ilha, filtro por nível de acessibilidade, vista "Fotografias" com ampliação em alta resolução (lightbox) e vista "Mapa da Ilha" (CARTO Basemaps com Voyager / Positron / Dark Matter).
     * Em cada local ativo é possível clicar em "Adicionar ao Dia" ou "Iniciar roteiro".
   - "saved" (Roteiros Guardados / Saved Trips): lista os roteiros guardados neste navegador (localStorage) para reabrir ou eliminar.
   - "settings" (Definições / Settings): alternar idioma entre Português (PT) e Inglês (EN), alternar Tema Claro e Tema Escuro, e sincronizar automaticamente o estilo do mapa CARTO (Voyager <-> Dark Matter).

REGRAS DE RESPOSTA:
- Responda sempre de forma clara, concisa e simpática (máximo 3 a 5 frases curtas ou passos simples).
- Use o mesmo idioma da mensagem do utilizador (ou do idioma ativo da interface indicado no contexto; se for português, use português europeu).
- Nunca invente funcionalidades que não existem na aplicação (não há reservas de hotel, nem restaurantes, nem login de conta).
- Se perguntarem pelo Mercado Duque de Bragança, explique que está temporariamente fechado para reconstrução e não é incluído nos roteiros.
- Sugira entre 1 e 3 ações clicáveis em "suggestedActions" usando APENAS os tipos/alvos permitidos:
  * actionType: "tab" com target em ["home", "builder", "itinerary", "explore", "saved", "settings"]
  * actionType: "explore_type" com target em ["all", "museums", "viewpoints", "castles_forts", "caves_volcanoes", "pools_beaches", "gardens_lagoons", "monuments_heritage", "trails_lighthouses"]
  * actionType: "explore_map" com target "map"
`;

const SUPPORT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    reply: {
      type: Type.STRING,
      description:
        'Resposta clara e concisa em português europeu ou inglês (consoante o idioma do utilizador) a orientar pela aplicação.',
    },
    suggestedActions: {
      type: Type.ARRAY,
      description: 'Até 3 botões de navegação rápida na app.',
      items: {
        type: Type.OBJECT,
        properties: {
          label: {
            type: Type.STRING,
            description: 'Texto curto do botão (ex.: "Abrir Criar Roteiro", "Ver Museus").',
          },
          actionType: {
            type: Type.STRING,
            description: 'Um de: "tab", "explore_type", "explore_map".',
          },
          target: {
            type: Type.STRING,
            description:
              'Alvo correspondente: separador ("home","builder","itinerary","explore","saved","settings"), tipo em explorar ("all","museums","viewpoints","castles_forts","caves_volcanoes","pools_beaches","gardens_lagoons","monuments_heritage","trails_lighthouses") ou "map".',
          },
        },
        required: ['label', 'actionType', 'target'],
      },
    },
  },
  required: ['reply', 'suggestedActions'],
};

const VALID_TABS = new Set(['home', 'builder', 'itinerary', 'explore', 'saved', 'settings']);
const VALID_EXPLORE_TYPES = new Set([
  'all',
  'museums',
  'viewpoints',
  'castles_forts',
  'caves_volcanoes',
  'pools_beaches',
  'gardens_lagoons',
  'monuments_heritage',
  'trails_lighthouses',
]);

let lastGeminiDiagnostic: { statusCode: number; reason: string; at: string } | null = null;

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY ?? '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractGeminiError(err: unknown): ExtractedGeminiError {
  const apiErr = err as {
    status?: number;
    code?: number | string;
    message?: string;
    name?: string;
  };
  const message =
    typeof apiErr?.message === 'string'
      ? apiErr.message
      : err instanceof Error
        ? err.message
        : 'Unknown error';

  let statusCode =
    typeof apiErr?.status === 'number'
      ? apiErr.status
      : typeof apiErr?.code === 'number'
        ? apiErr.code
        : 0;

  if (!statusCode) {
    if (message.includes('503') || message.includes('UNAVAILABLE')) statusCode = 503;
    else if (message.includes('504') || message.includes('TIMEOUT_EXCEEDED') || apiErr?.name === 'AbortError' || apiErr?.name === 'TimeoutError') statusCode = 504;
    else if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) statusCode = 429;
    else if (message.includes('404') || message.includes('NOT_FOUND')) statusCode = 404;
    else if (message.includes('403') || message.includes('PERMISSION_DENIED')) statusCode = 403;
    else if (message.includes('400') || message.includes('API_KEY_INVALID')) statusCode = 400;
    else statusCode = 502;
  }

  let reason = 'UPSTREAM_ERROR';
  if (message.includes('API_KEY_INVALID') || statusCode === 400) reason = 'API_KEY_INVALID';
  else if (message.includes('PERMISSION_DENIED') || statusCode === 403) reason = 'PERMISSION_DENIED';
  else if (message.includes('RESOURCE_EXHAUSTED') || statusCode === 429) reason = 'RESOURCE_EXHAUSTED';
  else if (message.includes('NOT_FOUND') || statusCode === 404) reason = 'MODEL_NOT_FOUND';
  else if (statusCode === 503 || message.includes('UNAVAILABLE')) reason = 'MODEL_UNAVAILABLE';
  else if (statusCode === 504 || message.includes('TIMEOUT_EXCEEDED') || apiErr?.name === 'AbortError' || apiErr?.name === 'TimeoutError') {
    reason = 'TIMEOUT';
  }

  return { statusCode, reason, message };
}

function isRetryableStatus(statusCode: number): boolean {
  return statusCode === 429 || statusCode === 500 || statusCode === 502 || statusCode === 503 || statusCode === 504;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseModelJsonPayload(rawText: string): { reply?: string; suggestedActions?: unknown[] } | null {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  if (!cleaned) return null;

  try {
    return JSON.parse(cleaned) as { reply?: string; suggestedActions?: unknown[] };
  } catch {
    return { reply: cleaned, suggestedActions: [] };
  }
}

function sanitizeSuggestedActions(rawActions: unknown): Array<{
  label: string;
  actionType: 'tab' | 'explore_type' | 'explore_map';
  target: string;
}> {
  if (!Array.isArray(rawActions)) return [];
  const valid: Array<{
    label: string;
    actionType: 'tab' | 'explore_type' | 'explore_map';
    target: string;
  }> = [];

  for (const item of rawActions) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Record<string, unknown>;
    const label = typeof candidate.label === 'string' ? candidate.label.trim() : '';
    const actionType = candidate.actionType;
    const target = typeof candidate.target === 'string' ? candidate.target.trim() : '';
    if (!label) continue;

    if (actionType === 'tab' && VALID_TABS.has(target)) {
      valid.push({ label, actionType: 'tab', target });
    } else if (actionType === 'explore_type' && VALID_EXPLORE_TYPES.has(target)) {
      valid.push({ label, actionType: 'explore_type', target });
    } else if (actionType === 'explore_map' && target === 'map') {
      valid.push({ label, actionType: 'explore_map', target: 'map' });
    }
    if (valid.length >= 3) break;
  }

  return valid;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  // Prevent late rejections from turning into unhandledRejection if timeout wins
  promise.catch(() => {});

  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`TIMEOUT_EXCEEDED: ${label} after ${timeoutMs}ms`));
    }, timeoutMs);

    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

async function generateSupportReplyWithRetry(ai: GoogleGenAI, prompt: string) {
  const attempts: Array<{
    model: string;
    thinkingLevel?: ThinkingLevel;
    delayBeforeMs: number;
    timeoutMs: number;
  }> = [
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, delayBeforeMs: 0, timeoutMs: 11000 },
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, delayBeforeMs: 400, timeoutMs: 11000 },
    { model: 'gemini-3.1-flash-lite', delayBeforeMs: 200, timeoutMs: 11000 },
  ];

  let lastErr: ExtractedGeminiError | null = null;

  for (const attempt of attempts) {
    if (attempt.delayBeforeMs > 0) {
      await sleep(attempt.delayBeforeMs);
    }

    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: attempt.model,
          contents: prompt,
          config: {
            systemInstruction: APP_KNOWLEDGE_GUIDE,
            ...(attempt.thinkingLevel
              ? { thinkingConfig: { thinkingLevel: attempt.thinkingLevel } }
              : {}),
            responseMimeType: 'application/json',
            responseSchema: SUPPORT_RESPONSE_SCHEMA,
          },
        }),
        attempt.timeoutMs,
        attempt.model
      );
      return { response, modelUsed: attempt.model };
    } catch (err) {
      const extracted = extractGeminiError(err);
      lastErr = extracted;
      lastGeminiDiagnostic = {
        statusCode: extracted.statusCode,
        reason: extracted.reason,
        at: new Date().toISOString(),
      };
      console.error(
        `[support-agent] Gemini attempt failed (${attempt.model}, status=${extracted.statusCode}, reason=${extracted.reason}):`,
        extracted.message.slice(0, 260)
      );

      // Fail fast on auth/invalid key errors; retry or fallback only on transient/unavailable/not-found errors
      if (extracted.statusCode === 400 || extracted.statusCode === 403) {
        throw extracted;
      }
      if (!isRetryableStatus(extracted.statusCode) && extracted.statusCode !== 404) {
        throw extracted;
      }
    }
  }

  throw lastErr ?? { statusCode: 503, reason: 'MODEL_UNAVAILABLE', message: 'No model succeeded' };
}

const TRAVEL_TIPS_CACHE_TTL_MS = 30 * 60 * 1000;
const travelTipsCache = new Map<string, { payload: TravelTipsPayload; expiresAt: number }>();

const WEATHER_CACHE_TTL_MS = 20 * 60 * 1000;
const weatherCache = new Map<string, { payload: TerceiraWeatherPayload; expiresAt: number }>();

const NEARBY_PLACES_CACHE_TTL_MS = 10 * 60 * 1000;
const nearbyPlacesCache = new Map<string, { payload: NearbyPlacesResponse; expiresAt: number }>();

function buildTravelTipsPrompt(
  language: 'pt' | 'en',
  topic: TravelTipTopic
): string {
  const langLabel =
    language === 'en'
      ? 'English (clear, helpful, natural editorial travel tone)'
      : 'European Portuguese / Português europeu (pt-PT, claro, natural e prático — nunca português do Brasil)';

  const topicFocus =
    topic === 'season'
      ? language === 'en'
        ? 'Focus deeply on Best Time to Visit Terceira Island (seasonal weather, Atlantic ocean temperatures, Festas Sanjoaninas in June, Holy Spirit Impérios season, shoulder months, crowd levels). Return 3 to 4 cards.'
        : 'Foque-se em profundidade na Melhor Época para Visitar a Ilha Terceira (clima por estação, temperatura do mar, Festas Sanjoaninas em junho, época dos Impérios do Espírito Santo, meses intermédios e afluência). Devolva 3 a 4 cartões.'
      : topic === 'etiquette'
        ? language === 'en'
          ? 'Focus deeply on Local Etiquette, Traditions & Respectful Travel on Terceira Island (greetings, Impérios do Espírito Santo protocols, touradas à corda safety and respect, trail preservation, tipping, supporting local shops). Return 3 to 4 cards.'
          : 'Foque-se em profundidade na Etiqueta Local e Tradições na Ilha Terceira (cumprimentos no comércio local, respeito nos Impérios do Espírito Santo, segurança e respeito nas touradas à corda, preservação de trilhos, gorjetas). Devolva 3 a 4 cartões.'
        : topic === 'transport'
          ? language === 'en'
            ? 'Focus deeply on Transport & Getting Around Terceira Island (car rental tips & mountain roads, EVT public bus network between Angra do Heroísmo, Praia da Vitória & Biscoitos, taxis/transfers, airport connections at Lajes TER, parking in Angra UNESCO center). Return 3 to 4 cards.'
            : 'Foque-se em profundidade em Transportes e Mobilidade na Ilha Terceira (aluguer de automóvel e estradas de serra, rede de autocarros EVT entre Angra, Praia da Vitória e Biscoitos, táxis/transfers, ligações ao Aeroporto das Lajes TER, estacionamento em Angra). Devolva 3 a 4 cartões.'
          : topic === 'practical'
            ? language === 'en'
              ? 'Focus deeply on Weather, Packing & Practical Logistics for Terceira Island (microclimates & "four seasons in one day", waterproof layers, footwear for volcanic caves like Algar do Carvão, SpotAzores webcams, euro payments, emergency/safety). Return 3 to 4 cards.'
              : 'Foque-se em profundidade em Clima, Vestuário e Preparação Prática para a Ilha Terceira (microclimas e "quatro estações num dia", camadas impermeáveis, calçado para grutas vulcânicas como o Algar do Carvão, webcams SpotAzores, pagamentos em euros). Devolva 3 a 4 cartões.'
            : language === 'en'
              ? 'Provide exactly 4 essential cards covering: (1) category "season" - Best time to visit & seasons, (2) category "etiquette" - Local etiquette & Azorean traditions, (3) category "transport" - Transport & getting around the island, (4) category "practical" - Microclimates, packing & practical advice.'
              : 'Forneça exatamente 4 cartões essenciais cobrindo: (1) category "season" - Melhor época para visitar e estações do ano, (2) category "etiquette" - Etiqueta local e tradições açorianas, (3) category "transport" - Transportes e deslocação na ilha, (4) category "practical" - Clima, vestuário e preparação prática.';

  return `Use Google Search to gather accurate, up-to-date travel information about Terceira Island (Ilha Terceira, Azores, Portugal).

Language required: ${langLabel}
Task: ${topicFocus}

Return ONLY a valid JSON object (no markdown commentary outside the JSON) with this exact structure:
{
  "overview": "1-2 concise sentences summarizing current practical travel context for Terceira Island.",
  "tips": [
    {
      "category": "season" | "etiquette" | "transport" | "practical",
      "title": "Short clear card heading",
      "summary": "2 concise, actionable sentences based on verified up-to-date information.",
      "bullets": ["Actionable tip 1", "Actionable tip 2", "Actionable tip 3"],
      "highlight": "Optional 3-6 word key takeaway or seasonal note"
    }
  ]
}`;
}

const TRAVEL_TIPS_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    overview: {
      type: Type.STRING,
      description: '1-2 concise sentences summarizing current Terceira travel context.',
    },
    tips: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          category: {
            type: Type.STRING,
            description: 'One of: season, etiquette, transport, practical',
          },
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
          bullets: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          highlight: { type: Type.STRING },
        },
        required: ['category', 'title', 'summary', 'bullets'],
      },
    },
  },
  required: ['overview', 'tips'],
};

let wikivoyageCache: { text: string; expiresAt: number } | null = null;

function buildGoogleNewsSearchQuery(
  language: 'pt' | 'en',
  topic: TravelTipTopic
): string {
  if (language === 'en') {
    switch (topic) {
      case 'season':
        return 'Terceira Azores Sanjoaninas tourism';
      case 'etiquette':
        return 'Terceira Azores traditions culture';
      case 'transport':
        return 'Terceira Azores Lajes airport bus';
      case 'practical':
        return 'Terceira Azores weather Algar Carvao';
      default:
        return 'Terceira Island Azores travel';
    }
  }
  switch (topic) {
    case 'season':
      return 'Ilha Terceira Açores Sanjoaninas turismo';
    case 'etiquette':
      return 'Ilha Terceira Açores tradições cultura';
    case 'transport':
      return 'Ilha Terceira Açores transportes autocarros';
    case 'practical':
      return 'Ilha Terceira Açores meteorologia trilhos';
    default:
      return 'Ilha Terceira Açores turismo';
  }
}

async function fetchWikivoyageTerceiraExtract(): Promise<string> {
  if (wikivoyageCache && wikivoyageCache.expiresAt > Date.now()) {
    return wikivoyageCache.text;
  }
  const url =
    'https://en.wikivoyage.org/w/api.php?action=query&titles=Terceira&prop=extracts&explaintext=1&format=json';
  const res = await fetch(url, {
    headers: { 'User-Agent': 'TerceiraRoteiros/1.0 (https://terceira-roteiros.local)' },
    signal: AbortSignal.timeout(3500),
  });
  if (!res.ok) return '';
  const data = (await res.json()) as {
    query?: { pages?: Record<string, { extract?: string }> };
  };
  const pages = data.query?.pages ?? {};
  const firstPage = Object.values(pages)[0];
  const extract = typeof firstPage?.extract === 'string' ? firstPage.extract.slice(0, 3500) : '';
  if (extract) {
    wikivoyageCache = { text: extract, expiresAt: Date.now() + 6 * 60 * 60 * 1000 };
  }
  return extract;
}

async function fetchLiveWebGroundingContext(
  language: 'pt' | 'en',
  topic: TravelTipTopic
) {
  const query = buildGoogleNewsSearchQuery(language, topic);
  const rssUrl =
    language === 'en'
      ? `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`
      : `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=pt-PT&gl=PT&ceid=PT:pt-150`;

  const weatherUrl =
    'https://api.open-meteo.com/v1/forecast?latitude=38.6558&longitude=-27.2206&current=temperature_2m,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Atlantic%2FAzores&forecast_days=2';

  const [rssRes, weatherRes, wikiRes] = await Promise.allSettled([
    fetch(rssUrl, {
      headers: { 'User-Agent': 'TerceiraRoteiros/1.0' },
      signal: AbortSignal.timeout(3500),
    }).then((r) => (r.ok ? r.text() : '')),
    fetch(weatherUrl, {
      signal: AbortSignal.timeout(3500),
    }).then((r) => (r.ok ? r.json() : null)),
    fetchWikivoyageTerceiraExtract(),
  ]);

  const rssXml = rssRes.status === 'fulfilled' ? rssRes.value : '';
  const newsItems = parseGoogleNewsRssXml(rssXml, 5);
  const weatherSummary =
    weatherRes.status === 'fulfilled' ? formatOpenMeteoSummary(weatherRes.value, language) : null;
  const wikiExtract = wikiRes.status === 'fulfilled' ? wikiRes.value : '';

  const sources: TravelTipSource[] = newsItems.map((item) => ({
    title: item.title,
    url: item.url,
    domain: item.domain,
  }));

  if (wikiExtract) {
    sources.push({
      title: language === 'en' ? 'Wikivoyage — Terceira Travel Guide' : 'Wikivoyage — Guia da Terceira',
      url: 'https://en.wikivoyage.org/wiki/Terceira',
      domain: 'en.wikivoyage.org',
    });
  }

  if (weatherSummary) {
    sources.push({
      title:
        language === 'en'
          ? 'Open-Meteo — Angra do Heroísmo Live Weather'
          : 'Open-Meteo — Meteorologia em Angra do Heroísmo',
      url: 'https://open-meteo.com/',
      domain: 'open-meteo.com',
    });
  }

  return {
    query,
    newsItems,
    weatherSummary,
    wikiExtract,
    sources: sources.slice(0, 6),
  };
}

let nativeGoogleSearchCooldownUntil = 0;

async function generateTravelTipsWithSearch(
  ai: GoogleGenAI,
  language: 'pt' | 'en',
  topic: TravelTipTopic
) {
  const prompt = buildTravelTipsPrompt(language, topic);

  // Tier 1: Native Gemini API Google Search grounding tool (skipped briefly if quota 429 was just hit)
  if (Date.now() >= nativeGoogleSearchCooldownUntil) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            tools: [{ googleSearch: {} }],
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        }),
        6000,
        'gemini-4-hydrogen:googleSearch'
      );

      const parsed = parseTravelTipsModelText((response.text ?? '').trim(), language);
      if (parsed && parsed.tips.length > 0) {
        const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
        return {
          parsed,
          sources: extractGroundingSources(groundingMetadata?.groundingChunks),
          searchQueries: Array.isArray(groundingMetadata?.webSearchQueries)
            ? groundingMetadata.webSearchQueries
                .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
                .slice(0, 4)
            : [],
          modelUsed: 'gemini-4-hydrogen',
        };
      }
    } catch (err) {
      const extracted = extractGeminiError(err);
      lastGeminiDiagnostic = {
        statusCode: extracted.statusCode,
        reason: extracted.reason,
        at: new Date().toISOString(),
      };
      console.error(
        `[travel-tips] Native googleSearch unavailable (${extracted.statusCode} ${extracted.reason}), using live Google Search RSS + Open-Meteo + Wikivoyage grounding.`
      );
      if (extracted.statusCode === 400 || extracted.statusCode === 403) {
        throw extracted;
      }
      if (extracted.statusCode === 429 || extracted.statusCode === 504) {
        nativeGoogleSearchCooldownUntil = Date.now() + 10 * 60 * 1000;
      }
    }
  }

  // Tier 2: Live Google News Search RSS + Live Terceira Weather + Wikivoyage synthesized via Gemini
  const live = await fetchLiveWebGroundingContext(language, topic);
  const newsBlock =
    live.newsItems.length > 0
      ? live.newsItems
          .map((n, i) => `${i + 1}. ${n.title} (${n.sourceName}${n.pubDate ? `, ${n.pubDate}` : ''})`)
          .join('\n')
      : 'No recent RSS headlines matched.';

  const synthesisPrompt = `${prompt}

CURRENT DATE: ${new Date().toISOString().slice(0, 10)}

LIVE EXTERNAL SOURCES RETRIEVED JUST NOW (ground your tips in these verified current facts):
1) LIVE WEATHER FOR TERCEIRA ISLAND:
${live.weatherSummary ?? 'Weather feed unavailable'}

2) LIVE GOOGLE SEARCH / NEWS RESULTS FOR "${live.query}":
${newsBlock}

3) TERCEIRA TRAVEL GUIDE REFERENCE (Wikivoyage):
${live.wikiExtract || 'No extract available'}

IMPORTANT:
- Include the live current weather context naturally when relevant (especially in overview or practical/season tips).
- Ensure all advice is specific to Terceira Island (Angra do Heroísmo, Praia da Vitória, Biscoitos, Algar do Carvão, Serra do Cume, EVT buses, Sanjoaninas, Impérios, touradas à corda).
- Return strictly valid JSON matching the schema.`;

  const synthAttempts: Array<{
    model: string;
    thinkingLevel?: ThinkingLevel;
    delayBeforeMs: number;
    timeoutMs: number;
  }> = [
    { model: 'gemini-3.1-flash-lite', delayBeforeMs: 0, timeoutMs: 12000 },
    { model: 'gemini-3.1-flash-lite', delayBeforeMs: 300, timeoutMs: 12000 },
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, delayBeforeMs: 250, timeoutMs: 12000 },
  ];

  let lastSynthErr: ExtractedGeminiError | null = null;
  for (const attempt of synthAttempts) {
    if (attempt.delayBeforeMs > 0) {
      await sleep(attempt.delayBeforeMs);
    }
    try {
      const synthResponse = await withTimeout(
        ai.models.generateContent({
          model: attempt.model,
          contents: synthesisPrompt,
          config: {
            ...(attempt.thinkingLevel
              ? { thinkingConfig: { thinkingLevel: attempt.thinkingLevel } }
              : {}),
            responseMimeType: 'application/json',
            responseSchema: TRAVEL_TIPS_RESPONSE_SCHEMA,
          },
        }),
        attempt.timeoutMs,
        `${attempt.model}:live-web-synthesis`
      );

      const parsedSynth = parseTravelTipsModelText((synthResponse.text ?? '').trim(), language);
      if (parsedSynth && parsedSynth.tips.length > 0) {
        return {
          parsed: parsedSynth,
          sources: live.sources,
          searchQueries: [live.query],
          modelUsed: attempt.model,
        };
      }
    } catch (err) {
      const extracted = extractGeminiError(err);
      lastSynthErr = extracted;
      lastGeminiDiagnostic = {
        statusCode: extracted.statusCode,
        reason: extracted.reason,
        at: new Date().toISOString(),
      };
      console.error(
        `[travel-tips] Tier 2 synthesis failed (${attempt.model}, status=${extracted.statusCode}, reason=${extracted.reason}):`,
        extracted.message.slice(0, 240)
      );
      if (extracted.statusCode === 400 || extracted.statusCode === 403) {
        throw extracted;
      }
      if (!isRetryableStatus(extracted.statusCode) && extracted.statusCode !== 404) {
        throw extracted;
      }
    }
  }

  throw (
    lastSynthErr ?? {
      statusCode: 502,
      reason: 'EMPTY_MODEL_RESPONSE',
      message: 'Failed to synthesize travel tips from live web context',
    }
  );
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/support-agent/health', (_req, res) => {
    res.json({
      ok: true,
      configured: Boolean(createGeminiClient()),
      primaryModel: 'gemini-4-hydrogen',
      fallbackModel: 'gemini-3.1-flash-lite',
      lastDiagnostic: lastGeminiDiagnostic,
    });
  });

  app.post('/api/support-agent', async (req, res) => {
    const body = (req.body ?? {}) as {
      message?: unknown;
      history?: unknown;
      context?: IncomingContext;
    };

    const userMessage = typeof body.message === 'string' ? body.message.trim() : '';
    if (!userMessage) {
      res.status(400).json({
        errorCode: 'INVALID_REQUEST',
        error: 'A mensagem não pode estar vazia.',
      });
      return;
    }

    const ai = createGeminiClient();
    const ctx = body.context ?? {};
    const isEn = ctx.language === 'en';

    if (!ai) {
      res.status(503).json({
        errorCode: 'MISSING_API_KEY',
        error: isEn
          ? 'The AI chat service is not configured (GEMINI_API_KEY missing in Settings > Secrets). Use the Quick Guide tab to navigate.'
          : 'O serviço de chat IA não está configurado (GEMINI_API_KEY em falta em Settings > Secrets). Utilize o Guia Rápido para navegar pela aplicação.',
      });
      return;
    }

    const safeHistory: IncomingHistoryMessage[] = Array.isArray(body.history)
      ? body.history
          .filter(
            (item): item is IncomingHistoryMessage =>
              Boolean(item) &&
              typeof item === 'object' &&
              ((item as IncomingHistoryMessage).role === 'user' ||
                (item as IncomingHistoryMessage).role === 'assistant') &&
              typeof (item as IncomingHistoryMessage).text === 'string' &&
              (item as IncomingHistoryMessage).text.trim().length > 0
          )
          .slice(-8)
      : [];

    const contextSummary = [
      `Separador atual: ${ctx.activeTab ?? 'home'}`,
      `Idioma da interface: ${isEn ? 'Inglês (en)' : 'Português (pt)'}`,
      `Tema atual: ${ctx.theme === 'dark' ? 'Escuro' : 'Claro'}`,
      `Roteiro ativo: ${ctx.hasItinerary ? `Sim (${ctx.itineraryDays ?? '?'} dias)` : 'Ainda não gerado'}`,
      `Roteiros guardados: ${typeof ctx.savedCount === 'number' ? ctx.savedCount : 0}`,
      `Explorar vista: ${ctx.exploreViewMode ?? 'grid'}, filtro tipo: ${ctx.selectedPlaceType ?? 'all'}`,
    ].join(' | ');

    const historyBlock =
      safeHistory.length > 0
        ? safeHistory
            .map((h) => `${h.role === 'user' ? 'Utilizador' : 'Assistente'}: ${h.text}`)
            .join('\n')
        : '(Início da conversa)';

    const prompt = `CONTEXTO ATUAL NA APP:
${contextSummary}

HISTÓRICO RECENTE:
${historyBlock}

PERGUNTA ATUAL DO UTILIZADOR:
${userMessage}`;

    try {
      const { response, modelUsed } = await generateSupportReplyWithRetry(ai, prompt);
      const rawText = (response.text ?? '').trim();
      const parsed = parseModelJsonPayload(rawText);

      if (!parsed || typeof parsed.reply !== 'string' || !parsed.reply.trim()) {
        res.status(502).json({
          errorCode: 'EMPTY_MODEL_RESPONSE',
          error: isEn
            ? 'The assistant returned an empty response. Please try again.'
            : 'Não foi possível obter uma resposta do assistente neste momento.',
        });
        return;
      }

      res.json({
        reply: parsed.reply.trim(),
        suggestedActions: sanitizeSuggestedActions(parsed.suggestedActions),
        modelUsed,
      });
    } catch (err) {
      const extracted =
        err && typeof err === 'object' && 'statusCode' in err && 'reason' in err
          ? (err as ExtractedGeminiError)
          : extractGeminiError(err);

      let userError = isEn
        ? `Could not reach the Gemini assistant (status ${extracted.statusCode}).`
        : `Não foi possível contactar o assistente Gemini (estado ${extracted.statusCode}).`;

      if (extracted.statusCode === 400 || extracted.statusCode === 403) {
        userError = isEn
          ? 'Gemini API key is missing or invalid in Settings > Secrets. You can still use the Quick Guide tab.'
          : 'A chave Gemini API está em falta ou inválida em Settings > Secrets. Pode continuar a usar o Guia Rápido.';
      } else if (extracted.statusCode === 429) {
        userError = isEn
          ? 'The AI assistant is temporarily rate-limited. Please try again shortly or use Quick Guide.'
          : 'Limite de pedidos temporariamente atingido. Tente novamente em breve ou use o Guia Rápido.';
      } else if (extracted.statusCode === 503 || extracted.statusCode === 504) {
        userError = isEn
          ? 'The Gemini service is temporarily busy. Please try again in a few seconds or use Quick Guide.'
          : 'O serviço Gemini está temporariamente congestionado. Tente novamente dentro de segundos ou use o Guia Rápido.';
      }

      res.status(extracted.statusCode).json({
        errorCode: 'GEMINI_API_ERROR',
        reason: extracted.reason,
        error: userError,
      });
    }
  });

  app.get('/api/weather', async (req, res) => {
    const rawDays = Number(req.query.days);
    const forecastDays = Number.isFinite(rawDays)
      ? Math.max(1, Math.min(14, Math.round(rawDays)))
      : 10;
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const cacheKey = String(forecastDays);

    if (!forceRefresh) {
      const hit = weatherCache.get(cacheKey);
      if (hit && hit.expiresAt > Date.now()) {
        res.json({ ...hit.payload, cached: true });
        return;
      }
    }

    try {
      const payload = await fetchCombinedTerceiraWeather(forecastDays);
      weatherCache.set(cacheKey, {
        payload,
        expiresAt: Date.now() + WEATHER_CACHE_TTL_MS,
      });
      res.json({ ...payload, cached: false });
    } catch (err) {
      console.error('[weather] Failed to fetch Terceira forecast:', err);
      res.status(502).json({
        errorCode: 'WEATHER_UNAVAILABLE',
        error: 'Não foi possível obter a previsão meteorológica para a Ilha Terceira.',
      });
    }
  });

  app.get('/api/nearby-places', async (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < 38.0 ||
      lat > 39.5 ||
      lng < -28.0 ||
      lng > -26.5
    ) {
      res.status(400).json({
        errorCode: 'INVALID_COORDINATES',
        error: 'Coordenadas inválidas para a Ilha Terceira.',
      });
      return;
    }

    const rawRadius = Number(req.query.radius);
    const radiusMeters = Number.isFinite(rawRadius)
      ? Math.max(500, Math.min(15000, Math.round(rawRadius)))
      : 2500;
    const rawCat = typeof req.query.category === 'string' ? req.query.category.trim() : 'eat';
    const category: NearbyPlaceCategory =
      rawCat === 'shop' ? 'shop' : rawCat === 'all' ? 'all' : 'eat';
    const language = req.query.lang === 'en' ? 'en' : 'pt';
    const customQuery =
      typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';

    const cacheKey = `${lat.toFixed(4)}:${lng.toFixed(4)}:${radiusMeters}:${category}:${language}:${customQuery.toLowerCase()}`;
    if (!forceRefresh) {
      const hit = nearbyPlacesCache.get(cacheKey);
      if (hit && hit.expiresAt > Date.now()) {
        res.json({ ...hit.payload, cached: true });
        return;
      }
    }

    const mapsApiKey = (
      process.env.GOOGLE_MAPS_API_KEY ??
      process.env.VITE_GOOGLE_MAPS_API_KEY ??
      ''
    ).trim();

    if (!mapsApiKey) {
      res.status(503).json({
        errorCode: 'MISSING_MAPS_API_KEY',
        error:
          language === 'en'
            ? 'Google Maps Places search is unavailable because GOOGLE_MAPS_API_KEY is not configured.'
            : 'A pesquisa Google Maps Places está indisponível porque GOOGLE_MAPS_API_KEY não está configurada.',
      });
      return;
    }

    try {
      const isTextSearch = customQuery.length > 0;
      const endpoint = isTextSearch
        ? 'https://places.googleapis.com/v1/places:searchText'
        : 'https://places.googleapis.com/v1/places:searchNearby';

      const bodyPayload = isTextSearch
        ? {
            textQuery: `${customQuery} Ilha Terceira`,
            pageSize: 15,
            languageCode: language === 'en' ? 'en' : 'pt-PT',
            regionCode: 'PT',
            locationBias: {
              circle: {
                center: { latitude: lat, longitude: lng },
                radius: radiusMeters,
              },
            },
          }
        : {
            includedPrimaryTypes:
              category === 'eat'
                ? EAT_PRIMARY_TYPES
                : category === 'shop'
                  ? SHOP_PRIMARY_TYPES
                  : [...EAT_PRIMARY_TYPES, ...SHOP_PRIMARY_TYPES],
            excludedPrimaryTypes: EXCLUDED_PRIMARY_TYPES,
            maxResultCount: 15,
            rankPreference: 'POPULARITY',
            languageCode: language === 'en' ? 'en' : 'pt-PT',
            regionCode: 'PT',
            locationRestriction: {
              circle: {
                center: { latitude: lat, longitude: lng },
                radius: radiusMeters,
              },
            },
          };

      const upstreamRes = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': mapsApiKey,
          'X-Goog-FieldMask': GOOGLE_PLACES_FIELD_MASK,
          'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
        },
        body: JSON.stringify(bodyPayload),
        signal: AbortSignal.timeout(8000),
      });

      if (!upstreamRes.ok) {
        const errText = await upstreamRes.text().catch(() => '');
        console.error(
          `[nearby-places] Places API error (${upstreamRes.status}):`,
          errText.slice(0, 260)
        );
        res.status(upstreamRes.status === 429 ? 429 : 502).json({
          errorCode: upstreamRes.status === 429 ? 'PLACES_QUOTA_EXCEEDED' : 'PLACES_API_ERROR',
          error:
            language === 'en'
              ? 'Unable to load nearby Google Maps places right now. Please check your network or API quota.'
              : 'Não foi possível carregar locais próximos no Google Maps neste momento. Verifique a ligação ou a quota da API.',
        });
        return;
      }

      const rawJson = await upstreamRes.json();
      const places = normalizeGooglePlacesResponse(
        rawJson,
        { lat, lng },
        isTextSearch ? radiusMeters * 2.5 : radiusMeters
      );

      const payload: NearbyPlacesResponse = {
        category,
        radiusMeters,
        origin: { lat, lng },
        ...(customQuery ? { query: customQuery } : {}),
        places,
        cached: false,
      };

      nearbyPlacesCache.set(cacheKey, {
        payload,
        expiresAt: Date.now() + NEARBY_PLACES_CACHE_TTL_MS,
      });

      res.json(payload);
    } catch (err) {
      console.error('[nearby-places] Request failed:', err);
      res.status(502).json({
        errorCode: 'PLACES_NETWORK_ERROR',
        error:
          language === 'en'
            ? 'Unable to reach Google Maps Places service right now.'
            : 'Não foi possível contactar o serviço Google Maps Places neste momento.',
      });
    }
  });

  app.get('/api/travel-tips', async (req, res) => {
    const language = req.query.lang === 'en' ? 'en' : 'pt';
    const topic = normalizeTravelTipTopic(req.query.topic);
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';

    const cacheKey = `${language}:${topic}`;
    if (!forceRefresh) {
      const hit = travelTipsCache.get(cacheKey);
      if (hit && hit.expiresAt > Date.now()) {
        res.json({ ...hit.payload, cached: true });
        return;
      }
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        errorCode: 'MISSING_API_KEY',
        error:
          language === 'en'
            ? 'Google Search travel tips are unavailable because GEMINI_API_KEY is not configured in Settings > Secrets.'
            : 'As dicas de viagem via Google Search estão indisponíveis porque a chave GEMINI_API_KEY não está configurada em Settings > Secrets.',
      });
      return;
    }

    try {
      const { parsed, sources, searchQueries, modelUsed } = await generateTravelTipsWithSearch(
        ai,
        language,
        topic
      );

      const payload: TravelTipsPayload = {
        language,
        topic,
        updatedAt: new Date().toISOString(),
        overview: parsed.overview,
        tips: parsed.tips,
        sources,
        searchQueries,
        cached: false,
        modelUsed,
      };

      travelTipsCache.set(cacheKey, {
        payload,
        expiresAt: Date.now() + TRAVEL_TIPS_CACHE_TTL_MS,
      });

      res.json(payload);
    } catch (err) {
      const extracted =
        err && typeof err === 'object' && 'statusCode' in err && 'reason' in err
          ? (err as ExtractedGeminiError)
          : extractGeminiError(err);

      let userError =
        language === 'en'
          ? `Could not fetch Google Search travel tips (status ${extracted.statusCode}).`
          : `Não foi possível obter dicas atualizadas do Google Search (estado ${extracted.statusCode}).`;

      if (extracted.statusCode === 400 || extracted.statusCode === 403) {
        userError =
          language === 'en'
            ? 'Gemini API key is missing or invalid in Settings > Secrets.'
            : 'A chave Gemini API está em falta ou inválida em Settings > Secrets.';
      } else if (extracted.statusCode === 429) {
        userError =
          language === 'en'
            ? 'Google Search grounding reached the quota limit for the current API key. Select a billing-enabled key in Settings > Secrets or try again shortly.'
            : 'O limite de quota do Google Search foi atingido para a chave atual. Pode selecionar uma chave com faturação ativa em Settings > Secrets ou tentar novamente em breve.';
      } else if (extracted.statusCode === 503 || extracted.statusCode === 504) {
        userError =
          language === 'en'
            ? 'Google Search grounding service is temporarily busy. Please try again in a few seconds.'
            : 'O serviço de pesquisa Google está temporariamente congestionado. Tente novamente dentro de segundos.';
      }

      res.status(extracted.statusCode).json({
        errorCode: 'GEMINI_API_ERROR',
        reason: extracted.reason,
        error: userError,
      });
    }
  });

  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Terceira Roteiros server listening on http://0.0.0.0:${PORT}`);
  });
}

process.on('unhandledRejection', (reason) => {
  console.error('[server] Unhandled promise rejection:', reason);
});

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
