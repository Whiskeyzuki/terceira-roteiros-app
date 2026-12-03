import {
  AccessibilityNeed,
  BudgetTier,
  InterestCategory,
  IslandZone,
  MobilityLevel,
  PlaceType,
  TerceiraPlace,
  TimeOfDaySlot,
} from '../types/terceira';
import { AppLanguage } from '../utils/settings';
import {
  ACCESSIBILITY_NEED_OPTIONS,
  BUDGET_TIER_CONFIG,
  INTEREST_DESCRIPTIONS,
  INTEREST_LABELS,
  MOBILITY_LEVEL_LABELS,
  PLACE_TYPE_DESCRIPTIONS,
  PLACE_TYPE_LABELS,
  PLACE_TYPE_SINGULAR_LABELS,
} from '../data/terceiraPlaces';

export const PLACE_TYPE_LABELS_EN: Record<PlaceType, string> = {
  museums: 'Museums',
  viewpoints: 'Viewpoints',
  castles_forts: 'Castles & Fortresses',
  caves_volcanoes: 'Caves & Volcanoes',
  pools_beaches: 'Pools & Beaches',
  gardens_lagoons: 'Gardens & Lagoons',
  monuments_heritage: 'Churches & Heritage',
  trails_lighthouses: 'Trails & Lighthouses',
};

export const PLACE_TYPE_SINGULAR_LABELS_EN: Record<PlaceType, string> = {
  museums: 'Museum',
  viewpoints: 'Viewpoint',
  castles_forts: 'Castle / Fortress',
  caves_volcanoes: 'Cave / Volcano',
  pools_beaches: 'Pool / Beach',
  gardens_lagoons: 'Garden / Lagoon',
  monuments_heritage: 'Church / Heritage',
  trails_lighthouses: 'Trail / Lighthouse',
};

export const PLACE_TYPE_DESCRIPTIONS_EN: Record<PlaceType, string> = {
  museums: 'History museums, former governors’ palaces and wine heritage collections',
  viewpoints: 'Island panoramas, volcanic peaks, Atlantic sea cliffs and coastal islets',
  castles_forts: '16th-century fortresses and coastal defense bastions',
  caves_volcanoes: 'Volcanic chimneys, lava tubes and active fumarole fields',
  pools_beaches: 'Black basalt natural lava pools and golden sandy bays',
  gardens_lagoons: 'Historic botanical gardens, urban parks, wetlands and mountain lagoons',
  monuments_heritage: 'UNESCO center, churches, Impérios, historic markets and rural crafts',
  trails_lighthouses: 'Native laurel-forest hiking trails, northern bays and Atlantic lighthouses',
};

export const INTEREST_LABELS_EN: Record<InterestCategory, string> = {
  volcanoes: 'Volcanoes & Caves',
  viewpoints: 'Viewpoints & Nature',
  ocean: 'Ocean & Natural Pools',
  heritage: 'Heritage & Culture',
  gastronomy: 'Wine & Traditions',
};

export const INTEREST_DESCRIPTIONS_EN: Record<InterestCategory, string> = {
  volcanoes: 'Volcanic caves, lava tubes, fumaroles and highland trails',
  viewpoints: 'Panoramic viewpoints, lagoons, lighthouses and sea cliffs',
  ocean: 'Basalt natural lava pools, sandy bays and Atlantic waters',
  heritage: 'Museums, castles & fortresses, churches, gardens and UNESCO center',
  gastronomy: 'Biscoitos lava stone vineyards, Wine Museum and rural crafts',
};

export const MOBILITY_LEVEL_LABELS_EN: Record<MobilityLevel, string> = {
  accessible: 'Step-free / Easy access',
  moderate: 'Moderate access',
  challenging: 'Challenging / Stairs',
};

export const BUDGET_TIER_CONFIG_EN: Record<
  BudgetTier,
  { label: string; subtitle: string; dailyCapEur: number }
> = {
  economic: {
    label: 'Budget',
    subtitle: 'Up to €25/day for tickets and visits',
    dailyCapEur: 25,
  },
  balanced: {
    label: 'Balanced',
    subtitle: 'Up to €55/day for tickets, caves and museums',
    dailyCapEur: 55,
  },
  comfort: {
    label: 'Comfort',
    subtitle: 'All paid entries and tastings included',
    dailyCapEur: 110,
  },
};

export const ACCESSIBILITY_NEED_OPTIONS_EN: {
  id: AccessibilityNeed;
  label: string;
  shortLabel: string;
  description: string;
}[] = [
  {
    id: 'reduced_mobility',
    label: 'Reduced mobility / Wheelchair',
    shortLabel: 'Reduced mobility',
    description: 'Flat access or viewpoints directly beside parking, with no stairs or rough trails.',
  },
  {
    id: 'avoid_stairs',
    label: 'Joints & spine / No stairs',
    shortLabel: 'No stairs',
    description: 'Avoids long staircases, steep slopes and uneven rocky ground.',
  },
  {
    id: 'low_exertion',
    label: 'Heart, blood pressure or fatigue',
    shortLabel: 'Low exertion',
    description: 'Relaxed visits with minimal physical effort, seating and unhurried pace.',
  },
  {
    id: 'respiratory',
    label: 'Asthma or respiratory conditions',
    shortLabel: 'Respiratory care',
    description: 'Avoids sulfur steam vents and damp underground caves.',
  },
  {
    id: 'no_enclosed_spaces',
    label: 'Claustrophobia / No enclosed spaces',
    shortLabel: 'Open-air only',
    description: 'Excludes lava caves and tunnels, keeping every stop outdoors.',
  },
  {
    id: 'visual_support',
    label: 'Low vision / Bright level paths',
    shortLabel: 'Visual support',
    description: 'Prioritizes well-lit, open areas with even footing and no dark tunnels.',
  },
  {
    id: 'frequent_rest_wc',
    label: 'Diabetes, rest breaks & nearby WC',
    shortLabel: 'Breaks & WC',
    description: 'Prioritizes stops with nearby restrooms, benches and urban facilities.',
  },
  {
    id: 'sun_heat_sensitive',
    label: 'Heat or strong sun sensitivity',
    shortLabel: 'Shade / Cool air',
    description: 'Favors shaded gardens, cool forest spots and sheltered areas.',
  },
];

interface PlaceTranslation {
  name: string;
  costNote: string;
  shortSummary: string;
  description: string;
  photoTip: string;
  practicalTip: string;
  imageAlt: string;
  elevationOrFeature: string;
  accessibilityNote: string;
  healthCaution?: string;
  closureNote?: string;
}

const PLACE_TRANSLATIONS_EN: Record<string, PlaceTranslation> = {
  'serra-do-cume': {
    name: 'Serra do Cume Viewpoint',
    costNote: 'Free admission',
    shortSummary:
      'The iconic "Patchwork Blanket" overlooking the Lajes plain and Praia da Vitória Bay.',
    description:
      'Perched on the rim of the ancient Serra do Cume caldera over 500 meters above sea level, this viewpoint reveals one of the Azores’ most emblematic panoramas: hundreds of emerald pastures divided by black volcanic stone walls.',
    photoTip:
      'Shoot just after sunrise or in late morning when side light carves out the basalt walls across the green pastures.',
    practicalTip:
      'Bring a windbreaker even on sunny days, as the ridge is exposed to Atlantic breezes.',
    imageAlt:
      'Real panoramic photograph from Serra do Cume Viewpoint over the Patchwork pastures on Terceira Island',
    elevationOrFeature: '545 m elevation',
    accessibilityNote:
      'Parking directly beside the viewpoint with a flat wooden deck and immediate panoramic view without walking.',
    healthCaution: 'Windy and cool at elevation; bring a windproof layer.',
  },
  'angra-do-heroismo': {
    name: 'Historic Center of Angra do Heroísmo',
    costNote: 'Free walk; ~€5 for optional museum entry',
    shortSummary:
      'UNESCO World Heritage city of colorful facades, the Cathedral and Praça Velha.',
    description:
      'Founded in the 15th century, Angra do Heroísmo preserves a unique Renaissance street grid in the Atlantic. Stroll along Rua da Sé, admire baroque manor houses, the Misericórdia Church and the historic bay.',
    photoTip:
      'In late afternoon, frame the symmetry of the 16th-century streets and colorful facades against terracotta roofs and the blue bay.',
    practicalTip:
      'Explore the historic center on foot and pair the walk with Duque da Terceira Garden and São Sebastião Fort.',
    imageAlt:
      'Real view over the historic center of Angra do Heroísmo and Monte Brasil on Terceira Island',
    elevationOrFeature: 'UNESCO Heritage',
    accessibilityNote:
      'Praça Velha, the waterfront and lower historic streets have level sidewalks, benches, shade, public restrooms and nearby pharmacies.',
    healthCaution:
      'Some streets feature traditional Portuguese cobblestones; stick to the flat Praça Velha to Marina axis for smoothest rolling.',
  },
  'algar-do-carvao': {
    name: 'Algar do Carvão Volcanic Chimney',
    costNote: 'Ticket ~€10 (or combo ticket with Gruta do Natal)',
    shortSummary:
      'A rare walkable volcanic chimney with moss-draped walls and a subterranean lagoon.',
    description:
      'Descend roughly 90 meters inside an ancient dormant volcano in the heart of the island. A circular skylight at the top illuminates endemic ferns, silica stalactites and a crystal-clear rainwater lagoon.',
    photoTip:
      'Between noon and 2 p.m., sunbeams pour straight through the natural skylight for dramatic rays. Use a wide-angle lens.',
    practicalTip:
      'Steps can be damp and slick; wear grippy shoes and a light jacket.',
    imageAlt:
      'Real photograph inside the volcanic chimney of Algar do Carvão on Terceira Island',
    elevationOrFeature: '90 m depth',
    accessibilityNote:
      'Only the visitor reception is step-free; descending into the volcanic chamber requires roughly 338 steep, damp steps.',
    healthCaution:
      'Not advised for reduced mobility, knee/back issues, severe heart conditions, severe asthma or claustrophobia.',
  },
  'gruta-do-natal': {
    name: 'Gruta do Natal Lava Tube',
    costNote: 'Ticket ~€9 (helmet provided)',
    shortSummary:
      'Extensive 697-meter lava tube with underground galleries, lava stalactites and oxidized walls.',
    description:
      'Shaped by ancient basalt flows near Biscoitos and Altares, Gruta do Natal lets you walk through an authentic volcanic tunnel where iron oxides tint the vaults in gold and copper hues.',
    photoTip:
      'Use the warm indirect cave lighting on wet rock faces inside the tunnels to capture volcanic textures without flash.',
    practicalTip:
      'The route is circular with several low ceilings: wearing the supplied helmet is mandatory and closed-toe shoes are recommended.',
    imageAlt: 'Real photograph of the volcanic lava interior of Gruta do Natal on Terceira Island',
    elevationOrFeature: '697 m lava tube',
    accessibilityNote:
      'Narrow lava tunnel with low clearances, uneven volcanic floor and interior steps.',
    healthCaution:
      'Unsuitable for wheelchairs, claustrophobia, low vision or back and joint pain.',
  },
  'piscinas-biscoitos': {
    name: 'Biscoitos Natural Lava Pools',
    costNote: 'Free access year-round',
    shortSummary:
      'Ocean swimming pools carved into black lava facing the waves of the North Atlantic.',
    description:
      'Formed by ancient black basalt flows, the Biscoitos natural pools create sheltered crystal-clear coves where visitors can swim safely as open-ocean swells break against the outer rocks.',
    photoTip:
      'Frame the white surf crashing against dark basalt walls in contrast with the turquoise water inside the pools.',
    practicalTip:
      'Bring water shoes or sturdy sandals for the volcanic rock and check the lifeguard sea-condition flag.',
    imageAlt: 'Real photograph of the natural lava pools at Ponta dos Biscoitos on Terceira Island',
    elevationOrFeature: 'Basalt North Coast',
    accessibilityNote:
      'Paved upper promenade with ocean view, restrooms and beach facilities; reaching the water requires walking over uneven basalt and steps.',
    healthCaution:
      'Wet volcanic rock near the water can be slippery—take extra care if you have balance or low-vision concerns.',
  },
  'monte-brasil': {
    name: 'Monte Brasil & São João Baptista Fortress',
    costNote: 'Free access to forest park and viewpoints',
    shortSummary:
      'Caldera-shaped volcanic peninsula with coastal trails and 16th-century fortress walls.',
    description:
      'An extinct submarine volcano connected to Angra, Monte Brasil blends Atlantic woodland, dramatic bay viewpoints and the massive walls of São João Baptista Fortress, one of the largest Philippine-era fortresses in the world.',
    photoTip:
      'Pico das Cruzinhas offers unobstructed views over Angra at sunset as the city lights begin to glow.',
    practicalTip:
      'You can drive right up to the viewpoints or hike the 7.5 km circular forest trail.',
    imageAlt:
      'Real photograph of São João Baptista Fortress on Monte Brasil in Angra do Heroísmo',
    elevationOrFeature: '205 m · Forest Reserve',
    accessibilityNote:
      'Paved road all the way to the Pico das Cruzinhas viewpoints with level parking, dense tree shade, benches and park restrooms.',
    healthCaution:
      'Skip the 7.5 km trail if you have mobility limitations; visit the viewpoints comfortably by car.',
  },
  'jardim-duque-terceira': {
    name: 'Duque da Terceira Garden & Alto da Memória',
    costNote: 'Free entry year-round',
    shortSummary:
      '19th-century terraced botanical garden linking central Angra to the panoramic obelisk.',
    description:
      'Laid out in the 1800s over former convent grounds, this historic garden brings together tree ferns, camellias, araucarias and glazed tiles climbing up to the Alto da Memória obelisk overlooking the entire city.',
    photoTip:
      'Climb the landscaped terraces and shoot the bandstand and pond below before capturing the wide panorama of Angra at the summit.',
    practicalTip:
      'A pleasantly shaded walk on warm days linking the historic center with the city’s best urban viewpoint.',
    imageAlt:
      'Real photograph of Duque da Terceira Garden in Angra do Heroísmo with bandstand, pond and exotic trees',
    elevationOrFeature: '19th-century botanical garden',
    accessibilityNote:
      'The lower garden terrace near the city entrance is flat, cool, deeply shaded and has benches and restrooms; climbing to Alto da Memória uses staircases.',
    healthCaution:
      'If avoiding stairs, enjoy the flat shaded lower botanical garden without climbing to the obelisk.',
  },
  'forte-sao-sebastiao': {
    name: 'São Sebastião Fort (Castelinho)',
    costNote: 'Free exterior and rampart access',
    shortSummary:
      '16th-century coastal bastion perched over the sea guarding Angra Bay from privateers.',
    description:
      'Built in 1576 on a rocky headland east of Angra harbor, São Sebastião Fort played a key role in Atlantic maritime defense and offers sweeping views of the marina and Monte Brasil.',
    photoTip:
      'Shoot along the southwest sea wall to frame the stone sentry box, ocean moat and Monte Brasil silhouette.',
    practicalTip:
      'Located just a few minutes on foot from Angra Marina along flat seaside walkways.',
    imageAlt: 'Real photograph of São Sebastião Fort beside Angra do Heroísmo Bay',
    elevationOrFeature: '1576 Sea Fortress',
    accessibilityNote:
      'Flat paved access next to Angra Marina with a wide seaside promenade, benches and restrooms just steps away.',
  },
  'furnas-do-enxofre': {
    name: 'Furnas do Enxofre Fumaroles',
    costNote: 'Free access via wooden boardwalks',
    shortSummary:
      'Active fumarole field with volcanic steam vents and ochre soils in the island’s interior.',
    description:
      'A circular wooden boardwalk winds through the geothermal field of Furnas do Enxofre, where vents in the earth release warm sulfur-rich steam surrounded by endemic heather and mosses.',
    photoTip:
      'Early morning cool air makes the rising steam plumes thicker and more atmospheric against the misty hills.',
    practicalTip:
      'Stay on the marked boardwalks at all times and pair the stop with nearby Algar do Carvão.',
    imageAlt: 'Real photograph of the fumaroles and boardwalks at Furnas do Enxofre, Terceira Island',
    elevationOrFeature: 'Active geothermal field',
    accessibilityNote:
      'Marked wooden boardwalks, though featuring some steps and gentle slopes along the geothermal loop.',
    healthCaution:
      'Continuous warm sulfur steam emissions: avoid if you have asthma, COPD or respiratory sensitivity.',
  },
  'praia-da-vitoria': {
    name: 'Praia da Vitória Bay & Marina',
    costNote: 'Free access to beach and waterfront',
    shortSummary:
      'The island’s largest sandy beach, tree-lined promenade, leisure marina and Facho viewpoint.',
    description:
      'Facing east, Praia da Vitória Bay offers calm sheltered waters, a broad golden sandy beach and a lively seaside promenade beside the marina, crowned above by the Miradouro do Facho.',
    photoTip:
      'Head up to Miradouro do Facho to capture the full sweeping curve of the beach, marina and whitewashed town.',
    practicalTip:
      'Ideal for an easy flat seaside walk or swimming in calmer waters shielded from northern swells.',
    imageAlt:
      'Real panoramic photograph of Praia da Vitória Bay, marina and beach from Miradouro do Facho',
    elevationOrFeature: 'Largest sandy bay on Terceira',
    accessibilityNote:
      'Completely flat and wide seaside avenue, beach access boardwalks, accessible restrooms, shaded benches and nearby pharmacies.',
  },
  'porto-martins': {
    name: 'Porto Martins Natural Pools',
    costNote: 'Free access and public changing facilities',
    shortSummary:
      'Clear volcanic bay with flat basalt sunbathing decks on the southeast coast.',
    description:
      'Set in a sheltered cove south of Praia da Vitória, Porto Martins blends black lava swimming pools with gentle entry into transparent ocean waters and a small pebble beach.',
    photoTip:
      'By late morning, the water glows bright turquoise against the dark volcanic stone ledges.',
    practicalTip:
      'Easy parking right beside the swimming area and calmer waters than the exposed north coast.',
    imageAlt:
      'Real photograph of Porto Martins Natural Pools on the southeast coast of Terceira Island',
    elevationOrFeature: 'Southeast basalt coast',
    accessibilityNote:
      'Level parking right beside the bay, flat coastal walkway overlooking the water and public restrooms/changing rooms on site.',
  },
  'miradouro-raminho': {
    name: 'Raminho Viewpoint & Northwest Coast',
    costNote: 'Free admission',
    shortSummary:
      'Dramatic Atlantic sea cliffs with panoramic views toward Graciosa and São Jorge islands.',
    description:
      'In the rural parish of Raminho, this roadside viewpoint opens a sweeping perspective along Terceira’s steep northwest cliffs, where stone-walled green fields drop sheer to the blue Atlantic.',
    photoTip:
      'Use a moderate telephoto lens to compress the layered green headlands stepping out into the ocean toward Altares.',
    practicalTip:
      'On clear days, the silhouette of neighboring Graciosa Island stands out cleanly on the horizon.',
    imageAlt:
      'Real photograph of the green cliffs and blue ocean seen from Raminho Viewpoint on Terceira Island',
    elevationOrFeature: 'Northwest sea cliffs',
    accessibilityNote:
      'Roadside viewpoint with immediate step-free access from your car to level ground and benches facing the panorama.',
  },
  'farol-da-serreta': {
    name: 'Serreta Lighthouse & Ponta do Queimado',
    costNote: 'Free access to the headland and surrounding grounds',
    shortSummary:
      'Terceira’s westernmost point, where a historic lighthouse overlooks the best ocean sunset.',
    description:
      'Perched above lush coastal cliffs at Ponta do Queimado, Serreta Lighthouse marks the westernmost tip of Terceira with open views over the Atlantic and neighboring Central Group islands.',
    photoTip:
      'In late afternoon, walk slightly down the side path to frame the red-and-white tower above the green sea cliff.',
    practicalTip:
      'Close to Mata da Serreta and Raminho Viewpoint; bring a warm layer if staying for sunset.',
    imageAlt:
      'Real photograph of Serreta Lighthouse above the green cliffs of Ponta do Queimado, Terceira Island',
    elevationOrFeature: 'Westernmost tip of Terceira',
    accessibilityNote:
      'Views can be enjoyed directly from the lighthouse parking area; the surrounding cliff path has uneven ground and wind exposure.',
    healthCaution: 'Coastal headland with no public restrooms or shade; brisk evening winds.',
  },
  'lagoa-das-patas': {
    name: 'Lagoa das Patas Forest Lagoon',
    costNote: 'Free entry',
    shortSummary:
      'Peaceful highland lagoon surrounded by tall Japanese cedars and blue hydrangeas.',
    description:
      'Also known as Lagoa da Falca, this quiet mountain pond fed by waters descending from Serra de Santa Bárbara sits inside a lush forest reserve of cryptomeria trees and azaleas.',
    photoTip:
      'In summer, frame the blooming blue hydrangeas in the foreground with mirror-like reflections of the tall cedars on the pond.',
    practicalTip:
      'Equipped picnic tables beside the lagoon make it a tranquil resting stop during highland drives.',
    imageAlt:
      'Real photograph of Lagoa das Patas with water lilies and misty woodland on Terceira Island',
    elevationOrFeature: 'Forest Reserve',
    accessibilityNote:
      'Level parking right next to the pond, short flat paths, generous cedar shade, picnic tables and restrooms.',
  },
  'misterios-negros': {
    name: 'Mistérios Negros Hiking Trail',
    costNote: 'Free trail (PRC01 TER)',
    shortSummary:
      'Scenic hike weaving past dark 1761 volcanic domes, laurel forest and highland mist.',
    description:
      'One of Terceira’s most atmospheric trails winds between massive black lava domes from the 1761 eruption, carpeted in thick moss and surrounded by native Azores cedar and laurel woodland.',
    photoTip:
      'Light mist brings out the vivid emerald moss over dark volcanic boulders for an enchanted-forest mood.',
    practicalTip:
      'Approximately 5 km circular route; wear waterproof hiking boots as the highland soil stays damp.',
    imageAlt:
      'Real photograph of native laurel forest along the Mistérios Negros trail on Terceira Island',
    elevationOrFeature: '5 km · Moderate hike',
    accessibilityNote:
      '5 km mountain trail over damp earth, tree roots and uneven lava boulders with frequent ascents and descents.',
    healthCaution:
      'Not recommended for reduced mobility, joint conditions, heart/fatigue concerns or low vision.',
  },
  'ponta-das-contendas': {
    name: 'Ponta das Contendas & Lighthouse',
    costNote: 'Free admission',
    shortSummary:
      'Basalt sea cliffs, historic coastal lighthouse and 16th-century defense ruins from the 1829 Battle of Praia.',
    description:
      'On Terceira’s southeast headland, Ponta das Contendas pairs jagged volcanic cliffs with 16th-century coastal bastions and the red-and-white lighthouse guiding Atlantic ships since 1934.',
    photoTip:
      'Frame the white-and-red lighthouse tower rising above coastal greenery and historic stone walls against the open Atlantic.',
    practicalTip:
      'Pair with Cruz do Canário Viewpoint and nearby Baía da Salga along the scenic south coastal road.',
    imageAlt:
      'Real photograph of Ponta das Contendas Lighthouse overlooking Terceira’s southeast coastline',
    elevationOrFeature: 'Lighthouse & Southeast Coast',
    accessibilityNote:
      'Coastal viewpoint accessible by car with zero steps, ideal for unhurried sightseeing directly beside your vehicle.',
  },
  'imperio-da-caridade': {
    name: 'Holy Spirit Impérios (Império da Caridade)',
    costNote: 'Free exterior access year-round',
    shortSummary:
      'Colorful folk chapels unique to the Azores, living emblems of Terceira’s Holy Spirit traditions.',
    description:
      'Found across nearly every parish on Terceira, the Impérios do Divino Espírito Santo display exuberant painted facades. Império da Caridade in Praia da Vitória stands out for its yellow arches, blue columns and symbolic crowns.',
    photoTip:
      'Frame the symmetrical facade from a slight angle to highlight the blue relief columns and festive rooftop pinnacles.',
    practicalTip:
      'Between May and September many brotherhoods open the doors to display the decorated crown altar; year-round the facades brighten parish squares.',
    imageAlt:
      'Real photograph of the colorful facade of Império do Divino Espírito Santo da Caridade in Praia da Vitória',
    elevationOrFeature: 'Azorean cultural heritage',
    accessibilityNote:
      'Located on a level urban sidewalk in Praia da Vitória, step-free to admire with benches and nearby cafés/restrooms.',
  },
  'vinho-dos-biscoitos': {
    name: 'Biscoitos Lava Vineyards & Wine Museum',
    costNote: 'Museum visit & historic Verdelho tasting (~€12)',
    shortSummary:
      'Centuries-old Verdelho vines sheltered by black lava stone walls and historic wine heritage.',
    description:
      'In the parish of Biscoitos, Verdelho grapes grow low across black lava ground inside dry-stone corrals ("curraletas") that shield vines from salt spray, paired with the Casa Agrícola Brum Wine Museum.',
    photoTip:
      'Stroll in late afternoon along the lanes between the black stone corrals with the ocean behind for striking geometric contrast.',
    practicalTip:
      'A cultural and landscape heritage visit to vineyards and historic presses (not a restaurant); 5 minutes from the natural pools.',
    imageAlt:
      'Real photograph of green grapevines inside black lava stone corrals in Biscoitos, Terceira Island',
    elevationOrFeature: 'Museum & Protected Vineyard Landscape',
    accessibilityNote:
      'Ground-level courtyard access, shaded seating areas, visitor restrooms and short rural lanes beside the vines.',
    healthCaution:
      'Verdelho wine tasting is optional—you can enjoy the history and scenery without consuming alcohol.',
  },
  'museu-angra-heroismo': {
    name: 'Museum of Angra do Heroísmo (Convent of São Francisco)',
    costNote: 'General ticket ~€4 (free on Sunday mornings for residents)',
    shortSummary:
      'The island’s flagship museum housed in a 17th-century convent, exploring Atlantic and Azorean history.',
    description:
      'Set inside the historic 17th-century Convent of São Francisco, the Museum of Angra do Heroísmo preserves collections of maritime navigation, militaria, ceramics, sculpture, historic carriages and the Church of Nossa Senhora da Guia.',
    photoTip:
      'Photograph the 16th-century basalt-stone cloister and the crisp white and ochre convent facade.',
    practicalTip:
      'Steps away from Duque da Terceira Garden; an ideal cultural stop on rainy or hot midday hours.',
    imageAlt:
      'Real photograph of the Convent of São Francisco facade housing the Museum of Angra do Heroísmo',
    elevationOrFeature: 'Regional Museum · 17th Century',
    accessibilityNote:
      'Museum building equipped with an entry ramp, interior elevator to exhibition floors, gallery seating and accessible restrooms.',
  },
  'palacio-capitaes-generais': {
    name: 'Palace of the Captains-General',
    costNote: 'Guided palace-museum tour ~€4',
    shortSummary:
      'Former Jesuit college and royal governors’ palace converted into a decorative arts museum.',
    description:
      'Built in the 16th century as a Jesuit college and converted in 1766 into the residence of the Azores’ Captains-General, this palace-museum preserves stately halls with Indo-Portuguese furniture, royal portraits, tilework and a baroque chapel.',
    photoTip:
      'Capture the grand reception halls with carved timber ceilings and the blue-and-white tile panels in the courtyard.',
    practicalTip:
      'Visits typically run as guided circuits through the historic rooms in the heart of Angra.',
    imageAlt:
      'Real photograph of the facade of the Palace of the Captains-General in Angra do Heroísmo',
    elevationOrFeature: 'Palace Museum · 16th–18th C.',
    accessibilityNote:
      'The courtyard and ground floor are accessible from the street; visiting the upper-floor state rooms requires using historic stairs.',
    healthCaution:
      'Check with reception if you need ground-floor alternatives instead of the upper staircase.',
  },
  'forte-do-negrito': {
    name: 'Forte do Negrito',
    costNote: 'Free access to the ramparts and waterfront',
    shortSummary:
      '1581 coastal sea fortress in São Mateus da Calheta built on black volcanic lava beside the ocean.',
    description:
      'Erected during the 1580 succession crisis to guard Terceira’s south shore against privateers and landings, Forte do Negrito retains basalt stone ramparts, ocean-facing embrasures and a small heritage room beside the bathing bay.',
    photoTip:
      'Frame the weathered volcanic stone battlements against the open Atlantic and the coastline of São Mateus.',
    practicalTip:
      'Less than 10 minutes by car from central Angra, pairing military heritage with a calm seaside stroll.',
    imageAlt:
      'Real photograph of the volcanic stone ramparts of Forte do Negrito facing the Atlantic Ocean on Terceira',
    elevationOrFeature: '1581 Coastal Fortress',
    accessibilityNote:
      'Level parking directly beside the fortress and seafront promenade, with stone benches and restrooms at the adjacent bathing area.',
  },
  'se-catedral-angra': {
    name: 'Cathedral of the Most Holy Savior (Sé)',
    costNote: 'Free entry to the main sanctuary',
    shortSummary:
      'The largest church in the Azores and a landmark of Mannerist sacred architecture in UNESCO Angra.',
    description:
      'Begun in 1570 in the heart of Angra do Heroísmo, the Cathedral features a symmetrical twin-tower facade and a tranquil three-nave interior adorned with gilded woodwork chapels and native Azorean cedar ceilings.',
    photoTip:
      'Shoot the monumental facade from Rua da Sé in late afternoon or evening when architectural lighting warms the bell towers.',
    practicalTip:
      'Pair the visit with nearby Praça Velha and the Palace of the Captains-General on a 5-minute level walk.',
    imageAlt:
      'Real illuminated photograph of the facade of Angra do Heroísmo Cathedral on Terceira Island',
    elevationOrFeature: 'Cathedral · 16th Century',
    accessibilityNote:
      'Spacious, sun-sheltered square and main nave with interior seating and cafés/restrooms steps away along Rua da Sé.',
  },
  'miradouro-do-facho': {
    name: 'Facho Viewpoint',
    costNote: 'Free admission',
    shortSummary:
      'Panoramic balcony overlooking the entire Praia da Vitória Bay, marina, sandy beach and Lajes plain.',
    description:
      'Set on the northern hillside above Praia da Vitória beside the Monument to the Immaculate Heart of Mary, this viewpoint offers a sweeping frame of the harbor, the long sandy arc and the green interior hills.',
    photoTip:
      'Morning light illuminates the entire sweep of the bay, marina sailboats and whitewashed town without backlighting.',
    practicalTip:
      'Easy drive straight to the hilltop terrace—ideal to open or wrap up an east-coast day.',
    imageAlt:
      'Real panoramic photograph of Praia da Vitória Bay and Marina from Facho Viewpoint',
    elevationOrFeature: 'Bay Panorama',
    accessibilityNote:
      'Flat parking right beside the viewing terrace with zero stairs required to enjoy the full bay vista.',
  },
  'alto-da-memoria': {
    name: 'Alto da Memória Monument & Lookout',
    costNote: 'Free admission',
    shortSummary:
      '19th-century yellow obelisk commanding sweeping panoramic views across Angra’s rooftops and Monte Brasil.',
    description:
      'Erected in 1856 atop the ruins of the old Castle of Moinhos in honor of King Pedro IV, Alto da Memória crowns Jardim Duque da Terceira and offers one of the finest overlooks of UNESCO-listed Angra, the Cathedral and the bay.',
    photoTip:
      'At dusk, frame Angra’s whitewashed houses and twin Cathedral towers with Monte Brasil rising beyond the bay.',
    practicalTip:
      'Walk up through Jardim Duque da Terceira or drive straight up via Rua do Galo to the monument terrace.',
    imageAlt:
      'Real panoramic twilight photograph of Angra do Heroísmo and Monte Brasil seen from Alto da Memória',
    elevationOrFeature: 'Obelisk · 1856',
    accessibilityNote:
      'Steep stairways ascend from the lower garden; driving via the upper street reaches near the top terrace with only a few steps.',
    healthCaution: 'To avoid stairs, drive up the upper access road rather than climbing through the terraced garden.',
  },
  'serra-santa-barbara': {
    name: 'Serra de Santa Bárbara Summit Viewpoint',
    costNote: 'Free admission',
    shortSummary:
      'Terceira’s highest peak (1,021 m) overlooking the volcanic caldera, west coast and neighboring islands.',
    description:
      'Crowning the oldest volcanic massif on Terceira, the Serra de Santa Bárbara overlook opens a 360-degree vista across patchwork pastures, cloud-forest slopes and, on clear days, São Jorge, Pico and Graciosa.',
    photoTip:
      'Check cloud cover before driving up; late afternoon with low clouds drifting beneath the summit creates a dramatic sea-of-clouds view.',
    practicalTip:
      'A paved road climbs close to the summit; pack a windbreaker even in midsummer.',
    imageAlt:
      'Real photograph of the western coastline and slopes viewed from Serra de Santa Bárbara Viewpoint on Terceira',
    elevationOrFeature: '1,021 m · Highest Peak',
    accessibilityNote:
      'Paved mountain road leads directly to the summit parking bay with flat roadside views from your vehicle.',
    healthCaution: 'High altitude brings brisk winds and sudden mist; bring a waterproof layer.',
  },
  'cruz-do-canario': {
    name: 'Cruz do Canário Viewpoint (Porto Judeu)',
    costNote: 'Free admission',
    shortSummary:
      'Coastal lookout over Porto Judeu’s basalt bay facing directly toward the twin Cabras Islets.',
    description:
      'Perched above the fishing village of Porto Judeu along the southeast shore, this roadside overlook faces the Cabras Islets just offshore, popular for spotting seabirds and bright coastal cliffs.',
    photoTip:
      'Morning sunlight hits the textured sea cliffs of the islets and the whitewashed walls along Porto Judeu harbor.',
    practicalTip:
      'Convenient roadside pull-off between Angra do Heroísmo and São Sebastião for an effortless stop.',
    imageAlt:
      'Real photograph of Porto Judeu’s basalt coastline and clear coastal waters near Cruz do Canário',
    elevationOrFeature: 'Coastal Viewpoint',
    accessibilityNote:
      'Flat roadside parking bay with level sea-facing benches and zero stairs.',
  },
  'miradouro-pico-alto': {
    name: 'Pico Alto & Rocha do Chambre Lookout',
    costNote: 'Free admission',
    shortSummary:
      'Highland ridge overlooking the Achada plateau, Agualva valley and Biscoitos north shore.',
    description:
      'Bridging Terceira’s lush interior highlands and northern slopes, Pico Alto sweeps across volcanic ridges near Rocha do Chambre, cedar groves and the patchwork fields of Agualva and Biscoitos.',
    photoTip:
      'Morning light reveals crisp green layers across the northern farmland beneath the volcanic crest.',
    practicalTip:
      'Ideal link between the central caves around Algar do Carvão and north-coast stops.',
    imageAlt:
      'Real photograph of Pico Alto rising above the green pastures of Agualva on Terceira Island',
    elevationOrFeature: '808 m · North Slope',
    accessibilityNote:
      'Road reaches the lower parking area; the upper crest viewpoint involves a short steep climb.',
    healthCaution: 'Mountain ridge prone to mist and chilly gusts; check visibility before driving up.',
  },
  'ilheus-das-cabras': {
    name: 'Cabras Islets (Marine Reserve)',
    costNote: 'Free coastal viewing; boat tour ~€35',
    shortSummary:
      'The largest islets in the Azores—remnants of a submerged volcanic cone teeming with seabirds.',
    description:
      'Just off Terceira’s southern coast between Angra and Porto Judeu, the twin Ilhéus das Cabras form a protected marine reserve for Cory’s shearwaters and terns, admired from shore or close up by boat.',
    photoTip:
      'Use a telephoto lens from shore or join a boat departure from Angra Marina to frame the dramatic central channel between both rocks.',
    practicalTip:
      'Boat excursions depart from Angra do Heroísmo Marina subject to calm sea conditions, mainly May through October.',
    imageAlt:
      'Real photograph of the twin Cabras Islets rising from the Atlantic off southern Terceira',
    elevationOrFeature: 'Marine Reserve · South Coast',
    accessibilityNote:
      'Coastal viewpoints are flat and free, whereas boat excursions require boarding via marina pontoons over ocean swell.',
    healthCaution: 'Boat trips are not advised if prone to seasickness, balance issues or reduced mobility.',
  },
  'paul-praia-vitoria': {
    name: 'Paul da Praia da Vitória Wetland',
    costNote: 'Free boardwalk access',
    shortSummary:
      'Restored coastal marsh in central Praia da Vitória featuring flat boardwalks and birdwatching.',
    description:
      'Tucked right behind Praia da Vitória’s sandy bay, this urban coastal wetland preserves brackish lagoons, reedbeds and wooden observation hides hosting migratory and resident Azorean shorebirds.',
    photoTip:
      'Early morning brings calm reflections of Facho hill and green reeds while herons and waders feed along the water.',
    practicalTip:
      'Completely level, peaceful loop steps away from the seaside promenade and marina.',
    imageAlt:
      'Real photograph of reed-lined coastal lagoons at Paul da Praia da Vitória on Terceira Island',
    elevationOrFeature: 'Coastal Wetland Reserve',
    accessibilityNote:
      'Wide, completely flat wooden boardwalks suited to wheelchairs, with benches along the path and promenade restrooms nearby.',
  },
  'parque-urbano-relvao': {
    name: 'Relvão Urban Park',
    costNote: 'Free admission',
    shortSummary:
      'Waterfront lawns and level walking paths nestled beneath the fortress walls of Monte Brasil.',
    description:
      'Stretching along Angra’s western cove just below the walls of Fortaleza de São João Baptista, Relvão Park offers paved promenades, shaded trees, benches and direct Atlantic views.',
    photoTip:
      'Stroll along the red-paved central walkway in late afternoon to frame the historic fortress bastions beside the ocean.',
    practicalTip:
      'Forms a pleasant level pedestrian link between Angra’s historic center and the Silveira ocean pool.',
    imageAlt:
      'Real photograph of paved walkways and green lawns at Relvão Park beneath Monte Brasil',
    elevationOrFeature: 'Waterfront Park',
    accessibilityNote:
      'Level paved paths throughout the entire park, plentiful seating, shade and adjacent parking.',
  },
  'baias-da-agualva': {
    name: 'Baías da Agualva Coastal Trail (PR02 TER)',
    costNote: 'Free coastal trail (PR02 TER)',
    shortSummary:
      'Rugged north-coast cliff hike tracing wild basalt headlands, sea coves and seabird colonies.',
    description:
      'Along Agualva’s dramatic northern shore, PR02 TER links sculpted volcanic headlands, natural viewpoints such as Ponta do Mistério and Alagoa, and secluded basalt coves swept by deep-blue Atlantic swells.',
    photoTip:
      'Miradouro da Alagoa frames the full sweep of coastal cliffs and coves under crisp morning light.',
    practicalTip:
      'Wear sturdy grippy footwear and carry water; you can also enjoy just the opening cliff overlook near Alagoa.',
    imageAlt:
      'Real panoramic photograph of the Agualva Bays seen from Alagoa overlook on northern Terceira',
    elevationOrFeature: 'PR02 TER · North Coast',
    accessibilityNote:
      'Alagoa’s opening lookout is reachable by car, while the full coastal trail crosses uneven paths and cliffside gradients.',
    healthCaution: 'Exposed coastal trail with sun, wind and no restrooms; avoid with joint or heart limitations.',
  },
  'zona-balnear-silveira': {
    name: 'Silveira Ocean Bathing Area',
    costNote: 'Free access (summer lifeguards)',
    shortSummary:
      'Beloved rocky ocean cove just west of Angra with crystal-clear water and Monte Brasil views.',
    description:
      'A short walk west of Angra’s center, Silveira pairs stone sun decks, calm ocean access ladders and clear Atlantic water framed directly by the green headland of Monte Brasil.',
    photoTip:
      'From the upper coastal promenade balcony you can capture both the ocean pool terraces and the western tip of Monte Brasil.',
    practicalTip:
      'Equipped with changing rooms, showers and summer lifeguards—easy to pair with Relvão Park.',
    imageAlt:
      'Real photograph of Silveira Ocean Bathing Area overlooking Monte Brasil in Angra do Heroísmo',
    elevationOrFeature: 'Ocean Pool · Angra',
    accessibilityNote:
      'Level upper promenade with benches and sea views; descending to the lower sun decks and water uses ramps and steps.',
    healthCaution: 'Wet stairs and stone decks near the water; wear non-slip water shoes when swimming.',
  },
  'zona-balnear-negrito': {
    name: 'Negrito Bathing Pools',
    costNote: 'Free admission',
    shortSummary:
      'Black-lava coastal swimming terraces beside 16th-century fortress walls in São Mateus da Calheta.',
    description:
      'Right beside historic Forte do Negrito and an old whale-spotting lookout, this oceanfront spot features flat basalt sun terraces, sheltered tidal pools and easy water entry along the sunny south shore.',
    photoTip:
      'Capture the contrast of volcanic stone sun terraces tucked directly against the 16th-century fort battlements.',
    practicalTip:
      'Ideal to combine a relaxed swim with a cultural walk past Forte do Negrito and São Mateus fishing port.',
    imageAlt:
      'Real photograph of the rocky bathing area beside the stone walls of Forte do Negrito on Terceira',
    elevationOrFeature: 'South Coast · São Mateus',
    accessibilityNote:
      'Level parking right at the entrance, paved waterfront walkways, public restrooms and ocean-facing seating.',
  },
  'zona-balnear-salgueiros': {
    name: 'Salgueiros Natural Ocean Pools',
    costNote: 'Free admission',
    shortSummary:
      'Volcanic ocean swimming pool and peaceful bay framed by black basalt near Vila de São Sebastião.',
    description:
      'Along the southeast coast near Vila de São Sebastião, Salgueiros forms a calm basalt inlet beside the village’s old harbor, offering a wave-sheltered swimming basin, stone sun decks and picnic lawns.',
    photoTip:
      'Stand along the curved pool wall to frame Atlantic surf breaking against dark volcanic rock behind calm water.',
    practicalTip:
      'Peaceful spot with picnic tables and changing facilities just minutes from Vila de São Sebastião and Porto Martins.',
    imageAlt:
      'Real photograph of Salgueiros Natural Pools framed by black volcanic rock on Terceira Island',
    elevationOrFeature: 'Basalt Pool · S. Sebastião',
    accessibilityNote:
      'Easy road access and waterfront parking; stepping down onto the lower pool decks involves a short flight of stairs.',
    healthCaution: 'Limited natural shade available; bring sun protection on bright summer days.',
  },
  'baia-da-salga': {
    name: 'Baía da Salga',
    costNote: 'Free admission',
    shortSummary:
      'Sheltered historic bathing bay marking the site of Terceira’s famous 1581 Battle of Salga.',
    description:
      'Along the southeast coast near Vila de São Sebastião, Baía da Salga pairs calm, clear bathing waters and stone sun terraces with the historic memory of the 1581 resistance victory.',
    photoTip:
      'Frame the volcanic stone stairways and harbor walls backed by green hillsides and bright turquoise water.',
    practicalTip:
      'Rewarding afternoon swim stop right after visiting Vila de São Sebastião and Ponta das Contendas.',
    imageAlt:
      'Real photograph of the ocean bathing terraces and basalt stone walls at Baía da Salga, Terceira',
    elevationOrFeature: 'Historic Bay · 1581',
    accessibilityNote:
      'Shaded picnic area and nearby parking, with stone steps leading down to the sea-level bathing decks.',
  },
  'zona-balnear-quatro-ribeiras': {
    name: 'Quatro Ribeiras Bathing Cove',
    costNote: 'Free admission',
    shortSummary:
      'Sheltered basalt sea inlet tucked beneath towering green north-coast cliffs.',
    description:
      'Nestled in the rural parish of Quatro Ribeiras, this quiet cove combines clear ocean water, an old stone boat slipway and dramatic coastal cliffs draped in native coastal flora.',
    photoTip:
      'Pause along the side of the access road to photograph dark sea cliffs contrasting against bright white Atlantic foam.',
    practicalTip:
      'Peaceful alternative to busier Biscoitos pools whenever northern ocean swells are calm.',
    imageAlt:
      'Real photograph of Quatro Ribeiras’ rocky cove and green coastal cliffs in northern Terceira',
    elevationOrFeature: 'North Coast · Quatro Ribeiras',
    accessibilityNote:
      'Paved lane descends to the cove; rocky platforms and water access involve steps and uneven basalt stone.',
    healthCaution: 'Always check northern swell conditions before entering the water.',
  },
  'igreja-da-misericordia': {
    name: 'Igreja da Misericórdia (Mercy Church)',
    costNote: 'Free entry',
    shortSummary:
      'Iconic sky-blue and white baroque church standing at the foot of Rua Direita beside Angra Marina.',
    description:
      'Completed in 1728 atop the former brotherhood hospital by the old harbor quay, Igreja da Misericórdia charms visitors with its symmetrical sky-blue facade, twin bell towers and bright maritime interior.',
    photoTip:
      'Stand across the small square by Rua Direita to frame the vibrant blue-and-white church alongside the historic streetscape.',
    practicalTip:
      'Sits right between Pátio da Alfândega and Angra Marina along a flat, effortless stroll.',
    imageAlt:
      'Real photograph of the sky-blue and white baroque facade of Igreja da Misericórdia in Angra do Heroísmo',
    elevationOrFeature: 'Baroque Church · 1728',
    accessibilityNote:
      'Level square beside Angra Marina and Rua Direita, step-free exterior viewing, interior seating and nearby services.',
  },
  'imperio-sao-sebastiao': {
    name: 'São Sebastião Holy Spirit Império',
    costNote: 'Free exterior access year-round',
    shortSummary:
      'One of Terceira’s oldest and most richly painted Holy Spirit chapels in historic Vila de São Sebastião.',
    description:
      'Restored in 1918 in deep Azorean folk tradition, this ornate Império displays hand-painted hydrangea garlands, filigree stone balustrades and the symbolic Holy Spirit crown beside the village’s 15th-century parish church.',
    photoTip:
      'Frame the symmetrical front facade straight on to highlight the painted feast mural beneath the double stairway.',
    practicalTip:
      'Step next door into the 15th-century Igreja Matriz de São Sebastião, one of Terceira’s oldest surviving churches.',
    imageAlt:
      'Real photograph of the richly decorated facade of São Sebastião Holy Spirit Império on Terceira Island',
    elevationOrFeature: 'Folk Heritage · São Sebastião',
    accessibilityNote:
      'Level cobbled village square in São Sebastião, easy to admire step-free with cafés and restrooms nearby.',
  },
  'porto-sao-mateus': {
    name: 'Historic Port of São Mateus da Calheta',
    costNote: 'Free harbor promenade access',
    shortSummary:
      'Traditional Azorean fishing harbor of colorful wooden boats and whaling heritage on the south coast.',
    description:
      'One of Terceira’s most authentic working harbors preserves island maritime life with brightly painted wooden fishing boats, black-basalt boathouses and the twin-towered parish church rising above the bay.',
    photoTip:
      'Walk out along the breakwater to frame the colorful moored boats in the foreground beneath São Mateus Church.',
    practicalTip:
      'Scenic maritime walk minutes from Forte do Negrito (curated purely for coastal and cultural heritage—not dining).',
    imageAlt:
      'Real photograph of São Mateus da Calheta fishing harbor with traditional boats and church on Terceira',
    elevationOrFeature: 'Traditional Maritime Harbor',
    accessibilityNote:
      'Flat paved harborfront promenade accessible on foot or by car, with seating and public restrooms nearby.',
  },
  'queijaria-vaquinha': {
    name: 'Queijaria Vaquinha Artisanal Dairy (Cinco Ribeiras)',
    costNote: 'Rural dairy visit & cheese tasting (~€6)',
    shortSummary:
      'Family-run artisanal cheese workshop set amid the lush volcanic pastures of Cinco Ribeiras.',
    description:
      'In the dairy heartland of Cinco Ribeiras below Serra de Santa Bárbara, this traditional farmstead shares Terceira’s cow’s-milk cheesemaking craft and offers regional cheese tastings in a countryside setting (not a restaurant).',
    photoTip:
      'Capture the emerald pastures criss-crossed by black volcanic stone walls rising toward Serra de Santa Bárbara.',
    practicalTip:
      'Convenient countryside stop between São Mateus da Calheta and the western coastline.',
    imageAlt:
      'Real photograph of pastures and volcanic stone walls in Cinco Ribeiras beneath Serra de Santa Bárbara',
    elevationOrFeature: 'Dairy Craft · Cinco Ribeiras',
    accessibilityNote:
      'Flat countryside venue right off the main road with ground-floor entry, seated tasting terrace, shade and restrooms.',
    healthCaution: 'Dairy products contain lactose (tastings are optional).',
  },
  'mercado-duque-braganca': {
    name: 'Mercado Duque de Bragança Historic Market',
    costNote: 'Temporarily closed for reconstruction works',
    shortSummary:
      'Historic municipal market in Angra lined with blue-and-white tiles (currently closed for reconstruction).',
    description:
      'In central Angra do Heroísmo, Duque de Bragança Municipal Market preserves classic blue-and-white tilework arcades. The building is currently closed to the public while undergoing reconstruction and refurbishment works.',
    photoTip:
      'During reconstruction works, only the exterior historic facade can be viewed from the surrounding street.',
    practicalTip:
      'Temporarily closed for reconstruction — automatically excluded from newly generated itineraries until reopening.',
    imageAlt:
      'Real photograph of the blue-and-white tiled interior courtyard of Mercado Duque de Bragança in Angra',
    elevationOrFeature: 'Under Reconstruction · Angra',
    accessibilityNote:
      'Interior access temporarily closed during reconstruction; surrounding streets in central Angra remain level.',
    closureNote:
      'Temporarily closed for reconstruction works — automatically excluded from itineraries.',
  },
};

export function getLocalizedTerceiraPlace(
  place: TerceiraPlace,
  language: AppLanguage
): TerceiraPlace {
  if (language !== 'en') return place;
  const tr = PLACE_TRANSLATIONS_EN[place.id];
  if (!tr) return place;
  return {
    ...place,
    name: tr.name,
    costNote: tr.costNote,
    shortSummary: tr.shortSummary,
    description: tr.description,
    photoTip: tr.photoTip,
    practicalTip: tr.practicalTip,
    imageAlt: tr.imageAlt,
    elevationOrFeature: tr.elevationOrFeature,
    closureNote: tr.closureNote ?? place.closureNote,
    accessibility: {
      ...place.accessibility,
      accessibilityNote: tr.accessibilityNote,
      healthCaution: tr.healthCaution,
    },
  };
}

export function getPlaceTypeLabel(
  placeType: PlaceType | undefined,
  language: AppLanguage,
  fallbackCategory?: InterestCategory
): string {
  const resolved = resolvePlaceType(placeType, fallbackCategory);
  return language === 'en' ? PLACE_TYPE_LABELS_EN[resolved] : PLACE_TYPE_LABELS[resolved];
}

export function getPlaceTypeSingularLabel(
  placeType: PlaceType | undefined,
  language: AppLanguage,
  fallbackCategory?: InterestCategory
): string {
  const resolved = resolvePlaceType(placeType, fallbackCategory);
  return language === 'en'
    ? PLACE_TYPE_SINGULAR_LABELS_EN[resolved]
    : PLACE_TYPE_SINGULAR_LABELS[resolved];
}

export function getPlaceTypeDescription(
  placeType: PlaceType,
  language: AppLanguage
): string {
  return language === 'en'
    ? PLACE_TYPE_DESCRIPTIONS_EN[placeType]
    : PLACE_TYPE_DESCRIPTIONS[placeType];
}

function resolvePlaceType(
  placeType: PlaceType | undefined,
  fallbackCategory?: InterestCategory
): PlaceType {
  if (placeType && placeType in PLACE_TYPE_LABELS) {
    return placeType;
  }
  switch (fallbackCategory) {
    case 'volcanoes':
      return 'caves_volcanoes';
    case 'ocean':
      return 'pools_beaches';
    case 'heritage':
      return 'monuments_heritage';
    case 'gastronomy':
      return 'museums';
    case 'viewpoints':
    default:
      return 'viewpoints';
  }
}

export function getInterestLabel(category: InterestCategory, language: AppLanguage): string {
  return language === 'en' ? INTEREST_LABELS_EN[category] : INTEREST_LABELS[category];
}

export function getInterestDescription(category: InterestCategory, language: AppLanguage): string {
  return language === 'en'
    ? INTEREST_DESCRIPTIONS_EN[category]
    : INTEREST_DESCRIPTIONS[category];
}

export function getMobilityLevelLabel(level: MobilityLevel, language: AppLanguage): string {
  return language === 'en' ? MOBILITY_LEVEL_LABELS_EN[level] : MOBILITY_LEVEL_LABELS[level];
}

export function getBudgetTierConfig(tier: BudgetTier, language: AppLanguage) {
  return language === 'en' ? BUDGET_TIER_CONFIG_EN[tier] : BUDGET_TIER_CONFIG[tier];
}

export function getAccessibilityNeedOptions(language: AppLanguage) {
  return language === 'en' ? ACCESSIBILITY_NEED_OPTIONS_EN : ACCESSIBILITY_NEED_OPTIONS;
}

export function getAccessibilityLabel(need: AccessibilityNeed, language: AppLanguage): string {
  const opt = getAccessibilityNeedOptions(language).find((o) => o.id === need);
  return opt?.shortLabel ?? need;
}

export function getZoneLabel(zone: IslandZone, language: AppLanguage): string {
  if (language !== 'en') return zone;
  switch (zone) {
    case 'Interior & Serra':
      return 'Interior & Highlands';
    case 'Biscoitos & Norte':
      return 'Biscoitos & North';
    default:
      return zone;
  }
}

export function getSlotLabel(slot: TimeOfDaySlot, language: AppLanguage): string {
  if (language !== 'en') return slot;
  switch (slot) {
    case 'Manhã':
      return 'Morning';
    case 'Tarde':
      return 'Afternoon';
    case 'Fim de tarde':
      return 'Late afternoon';
  }
}
