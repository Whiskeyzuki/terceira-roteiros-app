import { IslandZone } from '../types/terceira';
import { AppLanguage } from './settings';
import { getZoneLabel } from '../data/terceiraPlacesEn';

export function formatItineraryTitle(daysCount: number, language: AppLanguage): string {
  if (language === 'en') {
    return `Terceira Island in ${daysCount} ${daysCount === 1 ? 'Day' : 'Days'}`;
  }
  return `Ilha Terceira em ${daysCount} ${daysCount === 1 ? 'Dia' : 'Dias'}`;
}

export function formatDayTitle(
  dayNumber: number,
  zone: IslandZone,
  language: AppLanguage
): string {
  if (language === 'en') {
    switch (zone) {
      case 'Angra do Heroísmo':
        return `Day ${dayNumber} · Angra do Heroísmo & South Coast`;
      case 'Interior & Serra':
        return `Day ${dayNumber} · Volcanoes & Highland Lagoons`;
      case 'Biscoitos & Norte':
        return `Day ${dayNumber} · North Coast, Lava Pools & Vineyards`;
      case 'Praia da Vitória':
        return `Day ${dayNumber} · Serra do Cume & Praia Bay`;
    }
  }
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

export function formatBudgetNote(
  budgetStatus: 'within' | 'tight' | 'over',
  totalEstimatedCostEur: number,
  maxTotalBudgetEur: number,
  language: AppLanguage
): string {
  if (language === 'en') {
    if (budgetStatus === 'over') {
      return `Estimated cost (€${totalEstimatedCostEur}) exceeds the €${maxTotalBudgetEur} limit. You can remove or swap paid stops.`;
    }
    if (budgetStatus === 'tight') {
      return `Optimized budget (€${totalEstimatedCostEur} of €${maxTotalBudgetEur}), balancing paid admissions with free natural sites.`;
    }
    return `Within your budget limit (€${totalEstimatedCostEur} of €${maxTotalBudgetEur}).`;
  }

  if (budgetStatus === 'over') {
    return `O custo estimado (${totalEstimatedCostEur} €) excede o limite de ${maxTotalBudgetEur} €. Pode remover ou trocar paragens pagas.`;
  }
  if (budgetStatus === 'tight') {
    return `Orçamento otimizado (${totalEstimatedCostEur} € de ${maxTotalBudgetEur} €), equilibrando visitas pagas e natureza gratuita.`;
  }
  return `Dentro do orçamento definido (${totalEstimatedCostEur} € de ${maxTotalBudgetEur} €).`;
}

export function formatCurrencyEur(amount: number, language: AppLanguage): string {
  if (amount === 0) {
    return language === 'en' ? 'Free' : 'Gratuito';
  }
  return language === 'en' ? `€${amount}` : `${amount} €`;
}

export function formatDecimalKm(km: number, language: AppLanguage): string {
  return language === 'en' ? km.toFixed(1) : km.toFixed(1).replace('.', ',');
}

export function formatDistanceLocalized(meters: number, language: AppLanguage): string {
  if (!Number.isFinite(meters) || meters <= 0) return '0 m';
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  const km = meters / 1000;
  return language === 'en'
    ? `${km.toFixed(1)} km`
    : `${km.toFixed(1).replace('.', ',')} km`;
}

export function getLocalizedZoneDisplay(zone: IslandZone, language: AppLanguage): string {
  return getZoneLabel(zone, language);
}

export const UI_TEXT = {
  pt: {
    brand: 'Terceira',
    navAriaMain: 'Separadores principais',
    navAriaMobile: 'Separadores móveis',
    tabs: {
      home: 'Início',
      builder: 'Criar Roteiro',
      builderShort: 'Criar',
      itinerary: 'O Meu Roteiro',
      itineraryShort: 'Roteiro',
      explore: 'Explorar Locais',
      exploreShort: 'Locais',
      saved: 'Roteiros Guardados',
      savedShort: 'Guardados',
      settings: 'Definições',
      settingsShort: 'Definições',
    },
    footerTagline:
      'Terceira Roteiros · Roteiros personalizados exclusivamente pela Ilha Terceira, Açores.',
    hero: {
      kicker: 'Ilha Terceira · Açores',
      headline: 'Descubra a Terceira ao seu ritmo e orçamento',
      lead: 'Crie um roteiro dia a dia exclusivamente pela Ilha Terceira. Escolha os seus interesses, defina a duração da estadia e explore cada paragem através de fotografias reais antes de partir.',
      ctaCreate: 'Criar roteiro',
      ctaViewItinerary: (days: number) =>
        `Ver roteiro (${days} ${days === 1 ? 'dia' : 'dias'})`,
      ctaExplore: 'Explorar locais',
      viewPhoto: 'Ver foto',
      photoLabel: 'Foto',
      metrics: [
        'Locais icónicos da Ilha Terceira',
        'Zonas geográficas agrupadas',
        'Duração flexível da estadia',
        'Cálculo automático do orçamento',
      ],
      flexibleDaysValue: '1–7 dias',
      budgetRangeValue: '0–250+ €',
    },
    builder: {
      kicker: 'Planeador Personalizado · Ilha Terceira',
      title: 'Configure o seu roteiro',
      subtitle: 'Ajuste os dias, o orçamento em euros e os seus interesses na Ilha Terceira.',
      stayDuration: 'Duração da estadia',
      decreaseDays: 'Diminuir número de dias',
      increaseDays: 'Aumentar número de dias',
      daySingular: 'dia',
      dayPlural: 'dias',
      budgetUpTo: 'Orçamento até',
      interestSingular: 'interesse',
      interestPlural: 'interesses',
      adaptationSingular: 'adaptação',
      adaptationPlural: 'adaptações',
      dailyPace: 'Ritmo diário',
      paceOptions: {
        relaxed: { label: 'Tranquilo', hint: '2 paragens/dia' },
        moderate: { label: 'Equilibrado', hint: '3 paragens/dia' },
        intense: { label: 'Intenso', hint: '4 paragens/dia' },
      },
      budgetProfile: 'Perfil de orçamento',
      budgetLimitLabel: 'Limite total estimado (entradas, visitas e provas)',
      freeOnly: '0 € (só gratuito)',
      interestsHeading: 'Os seus interesses na Ilha Terceira',
      interestsHint: 'Selecione um ou mais temas para dar prioridade às paragens certas.',
      proximityNote:
        'Prioridade a paragens próximas entre si para evitar atravessar a ilha sem necessidade.',
      accessibilityHeading: 'Acessibilidade e condições de saúde comuns (opcional)',
      accessibilityHint:
        'Selecione necessidades de mobilidade, limitações articulares, problemas respiratórios ou pausas frequentes para adaptar o roteiro.',
      compatibleCount: (compatible: number, total: number) =>
        `${compatible} de ${total} locais compatíveis`,
      clearSelection: 'Limpar seleção',
      relaxedTipBefore: 'Com mobilidade reduzida ou esforço limitado, recomendamos o ritmo',
      relaxedTipStrong: 'Tranquilo',
      relaxedTipAfter: '(2 paragens/dia).',
      switchToRelaxed: 'Mudar para Tranquilo',
      viewCurrentItinerary: 'Ver roteiro atual',
      generateItinerary: 'Gerar Roteiro',
      activeClosedWarningTitle: (n: number) =>
        n === 1
          ? 'Aviso no roteiro atual: existe 1 local marcado como temporariamente fechado / em reconstrução.'
          : `Aviso no roteiro atual: existem ${n} locais marcados como temporariamente fechados / em reconstrução.`,
      activeClosedWarningBody:
        'Pode revê-lo ou removê-lo em «O Meu Roteiro». Ao gerar um novo roteiro aqui, locais fechados são excluídos automaticamente.',
      reviewInItinerary: 'Rever no roteiro',
      startDateLabel: 'Data de início (para previsão meteorológica)',
      startDateHint: 'Opcional · Previsão Open-Meteo disponível até 10 dias.',
      validation: {
        invalidDays: 'Escolha uma duração entre 1 e 7 dias na Ilha Terceira.',
        invalidBudget: 'Indique um orçamento válido em euros.',
        noInterests: 'Selecione pelo menos um interesse para personalizar o seu roteiro.',
      },
    },
    itinerary: {
      emptyKicker: 'O Meu Roteiro · Ilha Terceira',
      emptyTitle: 'Ainda não tem nenhum roteiro ativo',
      emptyBodyBefore: 'Defina a duração da estadia, o orçamento e os seus interesses no separador',
      emptyBodyStrong: 'Criar Roteiro',
      emptyBodyAfter: 'para gerar um percurso personalizado pela Ilha Terceira.',
      openBuilder: 'Criar Roteiro',
      openSaved: (count: number) => `Abrir roteiro guardado (${count})`,
      headerKicker: 'Roteiro personalizado · Exclusivo Ilha Terceira',
      stopsSelected: (n: number) => `${n} paragens selecionadas`,
      estimatedCost: 'Custo estimado:',
      limit: 'Limite:',
      kmBetweenStops: (km: string) => `~${km} km entre paragens`,
      editPreferences: 'Alterar preferências',
      saved: 'Roteiro Guardado',
      save: 'Guardar Roteiro',
      print: 'Imprimir',
      clearActive: 'Limpar roteiro ativo',
      accessibilityLabel: 'Adaptações de saúde e acessibilidade:',
      excludedPlaces: (n: number) =>
        `(${n} ${n === 1 ? 'local incompatível excluído' : 'locais incompatíveis excluídos'} automaticamente).`,
      allDaysTab: (n: number) => `Todos os dias (${n})`,
      dayTab: (dayNumber: number, stopsCount: number) =>
        `Dia ${dayNumber} · ${stopsCount} ${stopsCount === 1 ? 'paragem' : 'paragens'}`,
      emptyDay: 'Nenhuma paragem atribuída a este dia. Adicione um local da Ilha Terceira abaixo.',
      enlargePhoto: 'Ampliar foto',
      photoTipLabel: 'Dica de fotografia:',
      accessibilityRowLabel: 'Acessibilidade:',
      healthNoteLabel: 'Nota de saúde:',
      profileAttentionLabel: 'Atenção ao seu perfil:',
      carAccess: 'Acesso de carro',
      stepFree: 'Sem degraus',
      nearbyWc: 'WC próximo',
      seatingShade: 'Bancos/sombra',
      photoSource: 'Foto:',
      moveUp: (name: string, day: number) => `Subir ${name} no Dia ${day}`,
      moveDown: (name: string, day: number) => `Descer ${name} no Dia ${day}`,
      viewOnMap: 'Ver no mapa',
      swap: 'Trocar',
      remove: 'Remover',
      swapHeading: 'Substituir por outro local da Terceira:',
      swapPlaceholder: 'Escolha um local (ordenado por proximidade)...',
      cancel: 'Cancelar',
      addToDayLabel: (day: number) => `Adicionar ao Dia ${day}:`,
      addPlaceholder: 'Selecione um local disponível (ordenado por proximidade)...',
      close: 'Fechar',
      addStopButton: (day: number) => `Adicionar paragem ao Dia ${day}`,
      requiresAttention: '[Requer atenção]',
      closedOptionTag: '[FECHADO · EM RECONSTRUÇÃO]',
      justAddedClosedTitle: (name: string, day: number) =>
        `Aviso de planeamento: «${name}» (Dia ${day}) está temporariamente fechado ou em reconstrução`,
      justAddedClosedBody:
        'Este local encontra-se encerrado ao público para obras de reconstrução. Pode mantê-lo apenas como referência exterior, trocá-lo por um local aberto próximo ou removê-lo já do roteiro.',
      closedPlanningBannerTitle: (n: number) =>
        n === 1
          ? 'Atenção: o seu roteiro inclui 1 local temporariamente fechado / em reconstrução'
          : `Atenção: o seu roteiro inclui ${n} locais temporariamente fechados / em reconstrução`,
      closedPlanningBannerBody:
        'Locais em reconstrução podem ter acesso interior encerrado ou condicionamentos no local. Recomendamos trocar ou remover estas paragens antes da visita:',
      removeClosedStopsBtn: (n: number) =>
        n === 1 ? 'Remover local fechado' : `Remover locais fechados (${n})`,
      jumpToDayBtn: (day: number) => `Ir para o Dia ${day}`,
      dismissAlert: 'Dispensar aviso',
      stopClosedRibbon: 'Local temporariamente fechado / em reconstrução — acesso condicionado',
      swapClosedCta: 'Trocar por local aberto',
      removeClosedStopCta: 'Remover do roteiro',
      globalClosedToastAction: 'Ver aviso no roteiro',
      weather: {
        sectionTitle: 'Meteorologia na Terceira · Costa vs. Serra',
        nowLabel: 'Agora em Angra:',
        mountainCloudsLabel: (pct: number) => `Nebulosidade na Serra: ${pct}%`,
        mountainFogNow: 'Nevoeiro/nuvens na Serra',
        mountainClearNow: 'Serra com boa visibilidade',
        refreshBtn: 'Atualizar tempo',
        refreshingBtn: 'A atualizar...',
        simulateRainOn: 'Simular dia de chuva',
        simulateRainOff: 'Modo simulação de chuva ativo',
        spotAzoresLink: 'Webcams SpotAzores',
        loading: 'A carregar previsão meteorológica (Open-Meteo)...',
        unavailable: 'Previsão indisponível de momento. Pode usar «Simular dia de chuva» para testar o Plano B.',
        forecastOutOfRange: 'Data fora da janela de previsão de 10 dias — pode simular chuva para preparar o Plano B.',
        rainProb: (pct: number) => `Chuva ${pct}%`,
        windMax: (kmh: number) => `Vento ${kmh} km/h`,
        fogRiskBadge: 'Risco de nevoeiro na serra',
        rainAlertBadge: 'Previsão de chuva',
        simulatedRainBadge: 'Chuva simulada',
        planBButton: 'Plano B (Chuva)',
        planBFogButton: 'Plano B (Nevoeiro)',
        planBPreviewBtn: 'Ver Plano B abrigado',
        planBAppliedBadge: 'Plano B ativo',
        restoreOriginalBtn: 'Repor plano original',
        planBCardTitle: (day: number) => `Plano B abrigado · Dia ${day}`,
        planBCardTitleFog: (day: number) => `Plano B para nevoeiro na serra · Dia ${day}`,
        planBCardDesc:
          'Substitui paragens expostas à chuva ou nevoeiro por museus, igrejas, provas ou grutas próximas compatíveis com o seu perfil e orçamento.',
        planBAllIndoor:
          'Todas as paragens deste dia já estão abrigadas ou protegidas para chuva.',
        planBNoChangesNeeded:
          'Este dia não inclui miradouros altos afetados por nevoeiro.',
        planBApplyBtn: 'Aplicar Plano B',
        planBKeptLabel: 'Mantido (abrigado):',
        planBUnreplacedLabel: 'Sem alternativa abrigada livre no catálogo (mantido):',
        planBCostSummary: (fromCost: string, toCost: string) =>
          `Custo do dia: ${fromCost} → ${toCost}`,
        reasonRain: 'Exposto à chuva',
        reasonFog: 'Risco de nevoeiro',
        reasonClosed: 'Local fechado',
        batchRainAlertTitle: (rainDaysCount: number) =>
          rainDaysCount === 1
            ? '1 dia com risco de chuva ou nevoeiro na serra'
            : `${rainDaysCount} dias com risco de chuva ou nevoeiro na serra`,
        batchRainClearHint:
          'Sem chuva prevista — ative «Simular chuva» para testar trocas abrigadas.',
        batchApplyPlanBBtn: (daysCount: number, swapsCount: number) =>
          `Proteger ${daysCount} ${daysCount === 1 ? 'dia' : 'dias'} com Plano B (${swapsCount} trocas)`,
        batchRestorePlanBBtn: (daysCount: number) =>
          `Repor plano original (${daysCount} ${daysCount === 1 ? 'dia' : 'dias'})`,
        planBStatusSummary: (exposedCount: number, isFogOnly: boolean) =>
          exposedCount === 0
            ? 'Dia já protegido contra chuva'
            : isFogOnly
              ? `${exposedCount} ${exposedCount === 1 ? 'miradouro alto sujeito a nevoeiro' : 'miradouros altos sujeitos a nevoeiro'}`
              : `${exposedCount} ${exposedCount === 1 ? 'paragem ao ar livre exposta à chuva' : 'paragens ao ar livre expostas à chuva'}`,
        planBButtonCount: (swapsCount: number) =>
          swapsCount > 0 ? `Plano B (${swapsCount} ${swapsCount === 1 ? 'troca' : 'trocas'})` : 'Ver Plano B',
        planBSwapToggleOn: 'Trocar por abrigado',
        planBSwapToggleOff: 'Manter original',
        planBAlternativeLabel: 'Outra opção abrigada:',
        planBApplySelectedBtn: (count: number) =>
          count === 1 ? 'Aplicar 1 troca abrigada' : `Aplicar ${count} trocas abrigadas`,
        planBKeepOnlyHint: 'Ative pelo menos uma troca acima para atualizar o dia.',
        stopTagIndoor: 'Espaço interior (seguro à chuva)',
        stopTagSheltered: 'Zona abrigada',
        stopTagOutdoor: 'Ao ar livre',
      },
    },
    explore: {
      kicker: 'Galeria Fotográfica · Ilha Terceira',
      heading: 'Explorar locais da Terceira',
      subtitle:
        'Clique em qualquer fotografia para ampliar em alta resolução, descobrir a melhor luz do dia e adicionar o local diretamente ao seu roteiro.',
      viewPhotos: 'Fotografias',
      viewMap: 'Mapa da Ilha',
      visibleCount: (visible: number, total: number) =>
        `${visible} de ${total} locais visíveis`,
      allCategories: 'Todos',
      searchPlaceholder: 'Pesquisar museu, miradouro, castelo, gruta ou piscina...',
      allZones: 'Todas as zonas da ilha',
      allAccessLevels: 'Todos os níveis de acesso',
      compatibleWithProfile: (n: number) => `Compatível com o meu perfil de saúde (${n})`,
      filterStepFree: 'Acesso facilitado / Sem escadas',
      filterCarAccess: 'Vista acessível de automóvel',
      filterRestrooms: 'Com WC próximo',
      filterOpenAir: 'Ar livre (sem grutas nem enxofre)',
      emptyTitle: 'Nenhum local encontrado com estes filtros',
      emptyHint: 'Experimente limpar a pesquisa ou selecionar outra categoria da Ilha Terceira.',
      clearFilters: 'Limpar filtros',
      viewPhoto: 'Ver foto',
      inDay: (day: number) => `No Dia ${day}`,
      addToDay: (day: number) => `Adicionar ao Dia ${day}`,
      startItinerary: 'Iniciar roteiro',
      closedBadge: 'Fechado · Em reconstrução',
      closedActionDisabled: 'Temporariamente encerrado',
      addClosedWithWarning: 'Adicionar com aviso',
    },
    saved: {
      kicker: 'Arquivo Pessoal · Ilha Terceira',
      heading: 'Roteiros guardados',
      subtitle: 'Consulte ou retome os seus roteiros personalizados pela Ilha Terceira.',
      count: (n: number) => `${n} ${n === 1 ? 'roteiro guardado' : 'roteiros guardados'}`,
      emptyTitle: 'Ainda não guardou nenhum roteiro',
      emptyBody:
        'Personalize um roteiro com base na sua estadia e orçamento e clique em «Guardar Roteiro» para o manter disponível neste navegador.',
      createFirst: 'Criar primeiro roteiro',
      savedOn: (date: string, days: number) =>
        `Guardado em ${date} · ${days} ${days === 1 ? 'dia' : 'dias'}`,
      stopsAndCost: (stops: number, cost: string) => `${stops} paragens · Custo estimado ${cost}`,
      openItinerary: 'Abrir roteiro',
      delete: 'Eliminar',
      deleteAria: (title: string) => `Eliminar roteiro ${title}`,
    },
    lightbox: {
      closeAria: 'Fechar visualizador de fotografia',
      previous: 'Anterior',
      next: 'Seguinte',
      suggestedHours: (h: number) => (h === 1 ? '1 h sugerida' : `${h} h sugeridas`),
      bestTime: (slot: string) => `Melhor período: ${slot}`,
      photoTip: 'Sugestão de fotografia',
      practicalNote: 'Nota prática',
      accessibilityTitle: (level: string) => `Acessibilidade e saúde · ${level}`,
      carAccessToView: 'Acesso de carro à vista',
      stepFree: 'Sem degraus',
      nearbyWc: 'WC próximo',
      noWc: 'Sem WC no local',
      seatingShade: 'Bancos/sombra disponíveis',
      photoSource: 'Fonte da fotografia:',
      directionsGmaps: 'Como chegar (Google Maps)',
      viewOnMaps: 'Ver ficha no Maps',
      includedInDay: (day: number) => `Incluído no Dia ${day} do roteiro atual`,
      addToDay: (day: number) => `Adicionar ao Dia ${day}`,
      startWithPlace: 'Começar roteiro com este local',
      closedBanner: 'Local temporariamente fechado para obras de reconstrução',
      closedActionDisabled: 'Indisponível para roteiros enquanto decorrem obras',
      addClosedWithWarning: (day: number, hasItinerary: boolean) =>
        hasItinerary ? `Adicionar ao Dia ${day} (com aviso de encerramento)` : 'Iniciar roteiro com aviso de encerramento',
    },
    maps: {
      kicker: 'Mapa Interativo · CARTO Basemaps',
      overviewTitle: (days: number) => `Visão Geral da Ilha Terceira (${days} dias)`,
      dayTitle: (day: number) => `Percurso do Dia ${day} pela Ilha Terceira`,
      allDays: 'Todos os dias',
      dayLabel: (day: number) => `Dia ${day}`,
      openGps: 'Abrir rota no GPS',
      driving: 'Carro',
      walking: 'A pé',
      recenter: 'Recentrar mapa',
      centerIsland: 'Centrar ilha',
      overviewLegend: 'Percursos por dia na ilha (clique para focar):',
      calculatingWalking: 'A calcular percurso pedonal na Ilha Terceira...',
      calculatingDriving: 'A calcular rota rodoviária na Ilha Terceira...',
      walkingSuffix: 'a pé',
      drivingSuffix: 'de condução',
      approxEstimate: 'Estimativa aproximada',
      addOneMoreStop: 'Adicione mais uma paragem neste dia para traçar o trajeto completo.',
      clickMarkersHint: 'Clique nos marcadores numerados para explorar cada paragem.',
      nearbyTitle: 'Atrações Turísticas Próximas',
      nearbyDesc:
        'Descubra miradouros, parques, museus e zonas balneares da Terceira perto de cada paragem.',
      refStop: 'Paragem de referência:',
      radius: 'Raio:',
      noNearbyFound:
        'Nenhum ponto adicional encontrado neste raio. Experimente aumentar o raio ou mudar de categoria.',
      expandRadius: 'Alargar raio para 10 km',
      viewPhoto: 'Ver foto',
      directions: 'Direções',
      nearbyBtn: 'Perto',
      previous: 'Anterior',
      next: 'Seguinte',
      exploreLegendPlace: 'Paragem turística',
      exploreLegendIncluded: 'Já no roteiro',
      exploreLegendClosed: 'Fechado / Reconstrução',
      explorePointsCount: (n: number) => `${n} pontos na ilha · CARTO Basemaps`,
      zoomZone: 'Aproximar zona:',
      allIsland: 'Toda a Ilha',
      placesOnMap: (n: number) => `Locais no Mapa (${n})`,
      tapToFocus: 'Toque para focar',
      startBtn: 'Iniciar',
      closedBtn: 'Fechado',
    },
    settings: {
      kicker: 'Preferências da Aplicação · Ilha Terceira',
      heading: 'Definições',
      subtitle:
        'Personalize o idioma da interface e o tema visual da aplicação e dos mapas CARTO.',
      languageSectionTitle: 'Idioma da interface',
      languageSectionDesc:
        'Escolha entre Português e Inglês. Todos os textos, roteiros, filtros de saúde e mapas atualizam imediatamente.',
      ptTitle: 'Português (PT)',
      ptDesc: 'Idioma original com descrições editoriais em português europeu.',
      enTitle: 'English (EN)',
      enDesc: 'Full English interface for itineraries, accessibility notes and maps.',
      themeSectionTitle: 'Tema visual e mapas',
      themeSectionDesc:
        'Alterne entre modo claro e escuro para toda a aplicação, incluindo os estilos de mapa CARTO.',
      lightTitle: 'Tema Claro',
      lightDesc: 'Superfícies luminosas de alto contraste com mapa CARTO Voyager.',
      darkTitle: 'Tema Escuro',
      darkDesc: 'Interface noturna suave com mapa CARTO Dark Matter.',
      syncTitle: 'Sincronizar mapas CARTO automaticamente com o tema',
      syncDesc:
        'Quando ativo, alternar entre Claro e Escuro atualiza automaticamente os mapas entre CARTO Voyager e Dark Matter.',
      activeStateLabel: 'Configuração ativa',
      activeMapPaired: (styleLabel: string) => `Estilo de mapa associado: CARTO ${styleLabel}`,
      resetDefaults: 'Repor predefinições',
      savedNote: 'As definições são guardadas automaticamente neste navegador.',
    },
    support: {
      triggerLabel: 'Ajuda',
      triggerAria: 'Abrir assistente de apoio e guia da aplicação',
      panelTitle: 'Assistente Terceira',
      panelSubtitle: 'Apoio ao cliente e orientação pela aplicação',
      closeAria: 'Fechar assistente de apoio',
      tabChat: 'Conversa',
      tabGuide: 'Guia Rápido',
      welcomeText:
        'Olá! Estou aqui para ajudar a usar a aplicação. Pergunte-me como criar um roteiro, filtrar museus ou castelos, usar os mapas CARTO, ativar acessibilidade ou alterar idioma e tema.',
      startersLabel: 'Perguntas frequentes:',
      inputLabel: 'Escreva a sua dúvida sobre a aplicação',
      inputPlaceholder: 'Ex.: Como crio um roteiro económico?',
      sendAria: 'Enviar pergunta',
      sendingLabel: 'A responder...',
      resetChat: 'Nova conversa',
      errorPrefix: 'Não foi possível obter resposta do assistente IA:',
      errorFallbackHint:
        'Pode continuar a navegar usando os atalhos diretos no separador Guia Rápido.',
      openQuickGuide: 'Abrir Guia Rápido',
      retryLast: 'Tentar novamente',
      guideIntro:
        'Escolha uma tarefa abaixo para perceber como funciona e saltar diretamente para o ecrã certo:',
    },
    travelTips: {
      kicker: 'Informação Atualizada · Google Search',
      heading: 'Dicas de Viagem',
      subtitle:
        'Conselhos práticos sobre a melhor época para visitar, etiqueta local, transportes e clima na Ilha Terceira.',
      refreshBtn: 'Atualizar',
      refreshingBtn: 'A atualizar...',
      loadingLabel: 'A consultar informações atualizadas sobre a Ilha Terceira...',
      errorTitle: 'Não foi possível carregar as dicas de viagem',
      retryBtn: 'Tentar novamente',
      sourcesHeading: 'Fontes consultadas',
      noSourcesNote: 'Informação validada com apoio do Google Search.',
      updatedLabel: 'Atualizado',
      categoryLabels: {
        season: 'Melhor Época',
        etiquette: 'Etiqueta Local',
        transport: 'Transportes',
        practical: 'Clima e Preparação',
      },
    },
  },
  en: {
    brand: 'Terceira',
    navAriaMain: 'Primary tabs',
    navAriaMobile: 'Mobile tabs',
    tabs: {
      home: 'Home',
      builder: 'Create Itinerary',
      builderShort: 'Create',
      itinerary: 'My Itinerary',
      itineraryShort: 'Itinerary',
      explore: 'Explore Places',
      exploreShort: 'Explore',
      saved: 'Saved Trips',
      savedShort: 'Saved',
      settings: 'Settings',
      settingsShort: 'Settings',
    },
    footerTagline:
      'Terceira Roteiros · Custom travel itineraries exclusively across Terceira Island, Azores.',
    hero: {
      kicker: 'Terceira Island · Azores',
      headline: 'Discover Terceira at your own pace and budget',
      lead: 'Build a day-by-day itinerary exclusively across Terceira Island. Pick your interests, choose your trip length and preview every stop through real photography before you go.',
      ctaCreate: 'Create itinerary',
      ctaViewItinerary: (days: number) =>
        `View itinerary (${days} ${days === 1 ? 'day' : 'days'})`,
      ctaExplore: 'Explore places',
      viewPhoto: 'View photo',
      photoLabel: 'Photo',
      metrics: [
        'Iconic spots across Terceira Island',
        'Clustered geographic zones',
        'Flexible trip duration',
        'Automatic budget calculation',
      ],
      flexibleDaysValue: '1–7 days',
      budgetRangeValue: '€0–250+',
    },
    builder: {
      kicker: 'Custom Planner · Terceira Island',
      title: 'Configure your itinerary',
      subtitle: 'Adjust your trip length, euro budget and interests across Terceira Island.',
      stayDuration: 'Trip duration',
      decreaseDays: 'Decrease number of days',
      increaseDays: 'Increase number of days',
      daySingular: 'day',
      dayPlural: 'days',
      budgetUpTo: 'Budget up to',
      interestSingular: 'interest',
      interestPlural: 'interests',
      adaptationSingular: 'adaptation',
      adaptationPlural: 'adaptations',
      dailyPace: 'Daily pace',
      paceOptions: {
        relaxed: { label: 'Relaxed', hint: '2 stops/day' },
        moderate: { label: 'Balanced', hint: '3 stops/day' },
        intense: { label: 'Intense', hint: '4 stops/day' },
      },
      budgetProfile: 'Budget profile',
      budgetLimitLabel: 'Estimated total cap (tickets, visits & tastings)',
      freeOnly: '€0 (free only)',
      interestsHeading: 'Your interests on Terceira Island',
      interestsHint: 'Select one or more themes to prioritize the right stops.',
      proximityNote:
        'Prioritizes nearby stops each day so you do not have to cross the entire island unnecessarily.',
      accessibilityHeading: 'Accessibility & common health needs (optional)',
      accessibilityHint:
        'Select mobility needs, joint limits, respiratory sensitivities or frequent breaks to adapt the itinerary.',
      compatibleCount: (compatible: number, total: number) =>
        `${compatible} of ${total} compatible places`,
      clearSelection: 'Clear selection',
      relaxedTipBefore: 'With reduced mobility or limited exertion, we recommend the',
      relaxedTipStrong: 'Relaxed',
      relaxedTipAfter: 'pace (2 stops/day).',
      switchToRelaxed: 'Switch to Relaxed',
      viewCurrentItinerary: 'View current itinerary',
      generateItinerary: 'Generate Itinerary',
      activeClosedWarningTitle: (n: number) =>
        n === 1
          ? 'Current itinerary notice: 1 stop is marked as temporarily closed / under reconstruction.'
          : `Current itinerary notice: ${n} stops are marked as temporarily closed / under reconstruction.`,
      activeClosedWarningBody:
        'You can review or remove it in My Itinerary. Generating a new itinerary here automatically excludes closed places.',
      reviewInItinerary: 'Review in itinerary',
      startDateLabel: 'Trip start date (for weather forecast)',
      startDateHint: 'Optional · Open-Meteo forecast available up to 10 days ahead.',
      validation: {
        invalidDays: 'Choose a trip duration between 1 and 7 days on Terceira Island.',
        invalidBudget: 'Enter a valid budget amount in euros.',
        noInterests: 'Select at least one interest to personalize your itinerary.',
      },
    },
    itinerary: {
      emptyKicker: 'My Itinerary · Terceira Island',
      emptyTitle: 'You do not have an active itinerary yet',
      emptyBodyBefore: 'Set your trip duration, budget and interests in the',
      emptyBodyStrong: 'Create Itinerary',
      emptyBodyAfter: 'tab to generate a custom route across Terceira Island.',
      openBuilder: 'Create Itinerary',
      openSaved: (count: number) => `Open saved itinerary (${count})`,
      headerKicker: 'Custom itinerary · Terceira Island exclusive',
      stopsSelected: (n: number) => `${n} selected stops`,
      estimatedCost: 'Estimated cost:',
      limit: 'Limit:',
      kmBetweenStops: (km: string) => `~${km} km between stops`,
      editPreferences: 'Edit preferences',
      saved: 'Itinerary Saved',
      save: 'Save Itinerary',
      print: 'Print',
      clearActive: 'Clear active itinerary',
      accessibilityLabel: 'Health & accessibility adaptations:',
      excludedPlaces: (n: number) =>
        `(${n} ${n === 1 ? 'incompatible site excluded' : 'incompatible sites excluded'} automatically).`,
      allDaysTab: (n: number) => `All days (${n})`,
      dayTab: (dayNumber: number, stopsCount: number) =>
        `Day ${dayNumber} · ${stopsCount} ${stopsCount === 1 ? 'stop' : 'stops'}`,
      emptyDay: 'No stops assigned to this day yet. Add a Terceira Island site below.',
      enlargePhoto: 'Enlarge photo',
      photoTipLabel: 'Photography tip:',
      accessibilityRowLabel: 'Accessibility:',
      healthNoteLabel: 'Health note:',
      profileAttentionLabel: 'Profile notice:',
      carAccess: 'Car access',
      stepFree: 'Step-free',
      nearbyWc: 'Nearby WC',
      seatingShade: 'Benches/shade',
      photoSource: 'Photo:',
      moveUp: (name: string, day: number) => `Move ${name} up on Day ${day}`,
      moveDown: (name: string, day: number) => `Move ${name} down on Day ${day}`,
      viewOnMap: 'View on map',
      swap: 'Swap',
      remove: 'Remove',
      swapHeading: 'Replace with another Terceira site:',
      swapPlaceholder: 'Choose a site (sorted by proximity)...',
      cancel: 'Cancel',
      addToDayLabel: (day: number) => `Add to Day ${day}:`,
      addPlaceholder: 'Select an available site (sorted by proximity)...',
      close: 'Close',
      addStopButton: (day: number) => `Add stop to Day ${day}`,
      requiresAttention: '[Needs attention]',
      closedOptionTag: '[CLOSED · RECONSTRUCTION]',
      justAddedClosedTitle: (name: string, day: number) =>
        `Planning warning: "${name}" (Day ${day}) is temporarily closed or under reconstruction`,
      justAddedClosedBody:
        'This venue is currently closed to visitors for reconstruction works. You can keep it as an exterior reference, swap it for an open site nearby, or remove it from your plan.',
      closedPlanningBannerTitle: (n: number) =>
        n === 1
          ? 'Warning: your itinerary includes 1 temporarily closed / under-reconstruction stop'
          : `Warning: your itinerary includes ${n} temporarily closed / under-reconstruction stops`,
      closedPlanningBannerBody:
        'Sites under reconstruction may have closed interiors or restricted access. We recommend swapping or removing these stops before your trip:',
      removeClosedStopsBtn: (n: number) =>
        n === 1 ? 'Remove closed stop' : `Remove closed stops (${n})`,
      jumpToDayBtn: (day: number) => `Jump to Day ${day}`,
      dismissAlert: 'Dismiss warning',
      stopClosedRibbon: 'Temporarily closed / under reconstruction — restricted access',
      swapClosedCta: 'Swap for open site',
      removeClosedStopCta: 'Remove from itinerary',
      globalClosedToastAction: 'View warning in itinerary',
      weather: {
        sectionTitle: 'Terceira Weather · Coast vs. Highlands',
        nowLabel: 'Now in Angra:',
        mountainCloudsLabel: (pct: number) => `Highlands cloud cover: ${pct}%`,
        mountainFogNow: 'Fog/clouds in highlands',
        mountainClearNow: 'Clear mountain visibility',
        refreshBtn: 'Refresh weather',
        refreshingBtn: 'Refreshing...',
        simulateRainOn: 'Simulate rainy day',
        simulateRainOff: 'Rain simulation active',
        spotAzoresLink: 'SpotAzores Webcams',
        loading: 'Loading Terceira weather forecast (Open-Meteo)...',
        unavailable: 'Weather forecast unavailable right now. You can still use “Simulate rainy day” to test Plan B.',
        forecastOutOfRange: 'Date is beyond the 10-day forecast window — you can simulate rain to prepare Plan B.',
        rainProb: (pct: number) => `Rain ${pct}%`,
        windMax: (kmh: number) => `Wind ${kmh} km/h`,
        fogRiskBadge: 'Highland fog risk',
        rainAlertBadge: 'Rain forecast',
        simulatedRainBadge: 'Simulated rain',
        planBButton: 'Rainy Day Plan B',
        planBFogButton: 'Fog Plan B',
        planBPreviewBtn: 'Preview sheltered Plan B',
        planBAppliedBadge: 'Plan B active',
        restoreOriginalBtn: 'Restore original plan',
        planBCardTitle: (day: number) => `Sheltered Plan B · Day ${day}`,
        planBCardTitleFog: (day: number) => `Highland Fog Plan B · Day ${day}`,
        planBCardDesc:
          'Replaces rain- or fog-exposed stops with nearby indoor museums, churches, tastings or caves matching your health profile and budget.',
        planBAllIndoor:
          'All stops on this day are already indoor or rain-sheltered.',
        planBNoChangesNeeded:
          'This day has no high-altitude viewpoints affected by mountain fog.',
        planBApplyBtn: 'Apply Plan B',
        planBKeptLabel: 'Kept (sheltered):',
        planBUnreplacedLabel: 'No free sheltered alternative left in catalog (kept):',
        planBCostSummary: (fromCost: string, toCost: string) =>
          `Day cost: ${fromCost} → ${toCost}`,
        reasonRain: 'Rain exposed',
        reasonFog: 'Fog risk',
        reasonClosed: 'Venue closed',
        batchRainAlertTitle: (rainDaysCount: number) =>
          rainDaysCount === 1
            ? '1 day has rain or highland fog risk'
            : `${rainDaysCount} days have rain or highland fog risk`,
        batchRainClearHint:
          'No rain forecast — toggle “Simulate rain” anytime to test sheltered alternatives.',
        batchApplyPlanBBtn: (daysCount: number, swapsCount: number) =>
          `Protect ${daysCount} ${daysCount === 1 ? 'day' : 'days'} with Plan B (${swapsCount} swaps)`,
        batchRestorePlanBBtn: (daysCount: number) =>
          `Restore original (${daysCount} ${daysCount === 1 ? 'day' : 'days'})`,
        planBStatusSummary: (exposedCount: number, isFogOnly: boolean) =>
          exposedCount === 0
            ? 'Day already rain-sheltered'
            : isFogOnly
              ? `${exposedCount} ${exposedCount === 1 ? 'highland viewpoint with fog risk' : 'highland viewpoints with fog risk'}`
              : `${exposedCount} ${exposedCount === 1 ? 'open-air stop exposed to rain' : 'open-air stops exposed to rain'}`,
        planBButtonCount: (swapsCount: number) =>
          swapsCount > 0 ? `Plan B (${swapsCount} ${swapsCount === 1 ? 'swap' : 'swaps'})` : 'View Plan B',
        planBSwapToggleOn: 'Swap to sheltered',
        planBSwapToggleOff: 'Keep original',
        planBAlternativeLabel: 'Another sheltered option:',
        planBApplySelectedBtn: (count: number) =>
          count === 1 ? 'Apply 1 sheltered swap' : `Apply ${count} sheltered swaps`,
        planBKeepOnlyHint: 'Select at least one swap above to update this day.',
        stopTagIndoor: 'Indoor venue (rain safe)',
        stopTagSheltered: 'Sheltered area',
        stopTagOutdoor: 'Open air',
      },
    },
    explore: {
      kicker: 'Photography Gallery · Terceira Island',
      heading: 'Explore Terceira places',
      subtitle:
        'Click any photograph to enlarge in high resolution, discover the best light of day and add the spot straight to your itinerary.',
      viewPhotos: 'Photographs',
      viewMap: 'Island Map',
      visibleCount: (visible: number, total: number) =>
        `${visible} of ${total} places visible`,
      allCategories: 'All',
      searchPlaceholder: 'Search museum, viewpoint, castle, cave or pool...',
      allZones: 'All island zones',
      allAccessLevels: 'All access levels',
      compatibleWithProfile: (n: number) => `Compatible with my health profile (${n})`,
      filterStepFree: 'Easy access / No stairs',
      filterCarAccess: 'View accessible by car',
      filterRestrooms: 'With nearby restroom',
      filterOpenAir: 'Open air (no caves or sulfur)',
      emptyTitle: 'No places found with these filters',
      emptyHint: 'Try clearing your search or choosing another category on Terceira Island.',
      clearFilters: 'Clear filters',
      viewPhoto: 'View photo',
      inDay: (day: number) => `In Day ${day}`,
      addToDay: (day: number) => `Add to Day ${day}`,
      startItinerary: 'Start itinerary',
      closedBadge: 'Closed · Reconstruction',
      closedActionDisabled: 'Temporarily closed',
      addClosedWithWarning: 'Add with warning',
    },
    saved: {
      kicker: 'Personal Archive · Terceira Island',
      heading: 'Saved itineraries',
      subtitle: 'Browse or resume your custom itineraries across Terceira Island.',
      count: (n: number) => `${n} ${n === 1 ? 'saved itinerary' : 'saved itineraries'}`,
      emptyTitle: 'You have not saved any itineraries yet',
      emptyBody:
        'Customize an itinerary based on your stay and budget, then click “Save Itinerary” to keep it ready in this browser.',
      createFirst: 'Create first itinerary',
      savedOn: (date: string, days: number) =>
        `Saved on ${date} · ${days} ${days === 1 ? 'day' : 'days'}`,
      stopsAndCost: (stops: number, cost: string) => `${stops} stops · Estimated cost ${cost}`,
      openItinerary: 'Open itinerary',
      delete: 'Delete',
      deleteAria: (title: string) => `Delete itinerary ${title}`,
    },
    lightbox: {
      closeAria: 'Close photo viewer',
      previous: 'Previous',
      next: 'Next',
      suggestedHours: (h: number) => (h === 1 ? '1 h suggested' : `${h} h suggested`),
      bestTime: (slot: string) => `Best time: ${slot}`,
      photoTip: 'Photography tip',
      practicalNote: 'Practical note',
      accessibilityTitle: (level: string) => `Accessibility & health · ${level}`,
      carAccessToView: 'Car access to viewpoint',
      stepFree: 'Step-free',
      nearbyWc: 'Nearby restroom',
      noWc: 'No restroom on site',
      seatingShade: 'Benches/shade available',
      photoSource: 'Photo source:',
      directionsGmaps: 'Directions (Google Maps)',
      viewOnMaps: 'View on Maps',
      includedInDay: (day: number) => `Included in Day ${day} of current itinerary`,
      addToDay: (day: number) => `Add to Day ${day}`,
      startWithPlace: 'Start itinerary with this place',
      closedBanner: 'Temporarily closed for reconstruction works',
      closedActionDisabled: 'Unavailable for itineraries while closed for works',
      addClosedWithWarning: (day: number, hasItinerary: boolean) =>
        hasItinerary ? `Add to Day ${day} (with closure warning)` : 'Start itinerary with closure warning',
    },
    maps: {
      kicker: 'Interactive Map · CARTO Basemaps',
      overviewTitle: (days: number) => `Terceira Island Overview (${days} days)`,
      dayTitle: (day: number) => `Day ${day} Route on Terceira Island`,
      allDays: 'All days',
      dayLabel: (day: number) => `Day ${day}`,
      openGps: 'Open route in GPS',
      driving: 'Drive',
      walking: 'Walk',
      recenter: 'Recenter map',
      centerIsland: 'Center island',
      overviewLegend: 'Daily routes across the island (click to focus):',
      calculatingWalking: 'Calculating walking route on Terceira Island...',
      calculatingDriving: 'Calculating driving route on Terceira Island...',
      walkingSuffix: 'walking',
      drivingSuffix: 'driving',
      approxEstimate: 'Approximate estimate',
      addOneMoreStop: 'Add one more stop on this day to draw the full route.',
      clickMarkersHint: 'Click numbered markers to explore each stop.',
      nearbyTitle: 'Nearby Tourist Attractions',
      nearbyDesc:
        'Discover viewpoints, parks, museums and bathing spots on Terceira near each stop.',
      refStop: 'Reference stop:',
      radius: 'Radius:',
      noNearbyFound:
        'No extra attractions found in this radius. Try widening the radius or changing category.',
      expandRadius: 'Expand radius to 10 km',
      viewPhoto: 'View photo',
      directions: 'Directions',
      nearbyBtn: 'Nearby',
      previous: 'Previous',
      next: 'Next',
      exploreLegendPlace: 'Tourist stop',
      exploreLegendIncluded: 'In itinerary',
      exploreLegendClosed: 'Closed / Reconstruction',
      explorePointsCount: (n: number) => `${n} places on the island · CARTO Basemaps`,
      zoomZone: 'Zoom to area:',
      allIsland: 'Whole Island',
      placesOnMap: (n: number) => `Places on Map (${n})`,
      tapToFocus: 'Tap to focus',
      startBtn: 'Start',
      closedBtn: 'Closed',
    },
    settings: {
      kicker: 'App Preferences · Terceira Island',
      heading: 'Settings',
      subtitle:
        'Customize the interface language and the visual theme for the entire app and CARTO maps.',
      languageSectionTitle: 'Interface language',
      languageSectionDesc:
        'Switch between Portuguese and English. All copy, itineraries, health filters and map labels update immediately.',
      ptTitle: 'Português (PT)',
      ptDesc: 'Original European Portuguese edition and local descriptions.',
      enTitle: 'English (EN)',
      enDesc: 'Full English interface for itineraries, accessibility notes and maps.',
      themeSectionTitle: 'Appearance & maps',
      themeSectionDesc:
        'Switch between Light and Dark mode across all screens, synchronized with the CARTO map tiles.',
      lightTitle: 'Light Mode',
      lightDesc: 'Crisp high-contrast light surfaces paired with CARTO Voyager.',
      darkTitle: 'Dark Mode',
      darkDesc: 'Low-glare dark interface paired with CARTO Dark Matter.',
      syncTitle: 'Automatically sync CARTO maps with theme',
      syncDesc:
        'When enabled, switching Light/Dark theme automatically switches maps between CARTO Voyager and Dark Matter.',
      activeStateLabel: 'Active setup',
      activeMapPaired: (styleLabel: string) => `Paired map style: CARTO ${styleLabel}`,
      resetDefaults: 'Reset to defaults',
      savedNote: 'Settings are saved automatically in this browser.',
    },
    support: {
      triggerLabel: 'Help',
      triggerAria: 'Open customer support and app guide assistant',
      panelTitle: 'Terceira Guide',
      panelSubtitle: 'Customer support & in-app navigation',
      closeAria: 'Close support assistant',
      tabChat: 'Assistant',
      tabGuide: 'Quick Guide',
      welcomeText:
        'Hello! I can guide you through the app. Ask me how to build a custom itinerary, filter museums or castles, use CARTO maps, enable health filters, or switch language and dark mode.',
      startersLabel: 'Suggested questions:',
      inputLabel: 'Ask a question about using the app',
      inputPlaceholder: 'e.g. How do I build a budget trip?',
      sendAria: 'Send question',
      sendingLabel: 'Replying...',
      resetChat: 'New chat',
      errorPrefix: 'Could not reach the AI assistant:',
      errorFallbackHint:
        'You can still jump directly to any screen using the Quick Guide tab.',
      openQuickGuide: 'Open Quick Guide',
      retryLast: 'Try again',
      guideIntro:
        'Pick any workflow below to learn how it works and jump straight to that screen:',
    },
    travelTips: {
      kicker: 'Up-to-Date Guide · Google Search',
      heading: 'Travel Tips',
      subtitle:
        'Helpful advice on the best time to visit, local etiquette, transport options, and weather on Terceira Island.',
      refreshBtn: 'Refresh',
      refreshingBtn: 'Refreshing...',
      loadingLabel: 'Fetching up-to-date Terceira Island advice...',
      errorTitle: 'Could not load travel tips',
      retryBtn: 'Try again',
      sourcesHeading: 'Sources consulted',
      noSourcesNote: 'Grounded with Google Search.',
      updatedLabel: 'Updated',
      categoryLabels: {
        season: 'Best Time',
        etiquette: 'Local Etiquette',
        transport: 'Transport',
        practical: 'Weather & Packing',
      },
    },
  },
} as const;
