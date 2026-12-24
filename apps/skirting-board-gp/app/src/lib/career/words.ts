import type { Balance, BodyId, Cause, LayoutId, Medal, PaintId, PerkKind, RoomId, SeasonRaceId, SetupId, Surface } from '@ld/skirting-board-gp-core'
import { formatNumber } from '@ld/utils/number/format-number'

/** What everything in the season is called. The rules know only ids; every word a player reads about them is here. */
export const ROOM_LABEL: Record<RoomId, string> = {
  bedroom: 'Bedroom',
  landing: 'Landing',
  study: 'Study',
  kitchen: 'Kitchen',
  lounge: 'Lounge',
  hall: 'Front hall',
  garage: 'Garage',
  garden: 'Garden',
  loft: 'Loft',
  conservatory: 'Conservatory',
  club: 'Club night',
  cup: 'House cup',
  bathroom: 'Bathroom',
  playroom: 'Playroom',
  cellar: 'Cellar',
  utility: 'Utility room',
  shed: 'Shed',
  terrace: 'Roof terrace',
}

/** Each circuit's name: a room's own, once past the bedroom. */
export const LAYOUT_LABEL: Record<LayoutId, string> = {
  ...ROOM_LABEL,
  bedroom: 'Bedroom oval',
  flyover: 'Flyover',
  desk: 'Under the desk',
  hallway: 'Hallway',
}

/** Two rooms of the season are named for what happened in them; in somebody else's house they are only rooms. */
const ON_TOUR: Partial<Record<LayoutId | RoomId, string>> = { bedroom: 'Bedroom', club: 'Games room', cup: 'Dining room' }

/** A room or a circuit as it is called in a house: 0 is home. */
export function placeLabel(id: LayoutId | RoomId, house: number): string {
  return (house > 0 ? ON_TOUR[id] : undefined) ?? LAYOUT_LABEL[id]
}

/** What the next circuit's button says once it can be pressed. */
export function buildLabel(id: LayoutId, house: number): string {
  const verbs: Partial<Record<LayoutId, string>> = { flyover: 'Build the flyover', desk: 'Go under the desk', hallway: 'Open the hallway' }
  return verbs[id] ?? `Move in: ${placeLabel(id, house)}`
}

/** The season's races. Those on tour are named by `raceLabel` in `tour-words.ts`. */
export const RACE_LABEL: Record<SeasonRaceId, string> = {
  'bedroom-1': 'Straight sprint',
  'bedroom-2': 'Chair slalom',
  'bedroom-3': 'Toy train relay',
  'landing-1': 'Downhill launch',
  'landing-2': 'Banister bends',
  'landing-3': 'Return climb',
  'study-1': 'Desk dash',
  'study-2': 'Book chicane',
  'study-3': 'Shelf shuttle',
  'kitchen-1': 'Tile sprint',
  'kitchen-2': 'Wet corner',
  'kitchen-3': 'Pantry run',
  'lounge-1': 'Sofa jump',
  'lounge-2': 'Rug switchback',
  'lounge-3': 'Under-sofa relay',
  'hall-1': 'Slipstream test',
  'hall-2': 'Passing drill',
  'hall-3': 'Team pursuit',
  'garage-1': 'Cold start',
  'garage-2': 'Oil patch',
  'garage-3': 'Toolbox rally',
  'garden-1': 'Patio sprint',
  'garden-2': 'Gravel turn',
  'garden-3': 'Lawn endurance',
  'loft-1': 'Beam dash',
  'loft-2': 'Low tunnel',
  'loft-3': 'Storage circuit',
  'conservatory-1': 'Sun sprint',
  'conservatory-2': 'Glass hairpin',
  'conservatory-3': 'Shade recovery',
  'club-1': 'Qualifying lap',
  'club-2': 'Reverse grid',
  'club-3': 'Two-driver relay',
  'cup-1': 'Time trial',
  'cup-2': 'Mixed-surface final',
  'cup-3': 'Whole-house tour',
}

export const MEDAL_LABEL: Record<Medal, string> = { 1: 'Bronze', 2: 'Silver', 3: 'Gold' }
export const PLACE_LABEL = ['1st', '2nd', '3rd', '4th'] as const

export interface Choice { label: string, detail: string }

export const SETUP: Record<SetupId, Choice> = {
  speed: { label: 'Speed', detail: 'Quick on the straights, slower in bends' },
  control: { label: 'Control', detail: 'Quick in the bends, slower on straights' },
  range: { label: 'Range', detail: 'The battery goes much further' },
}

/** The question each room asks before a race, and the answers by option id. The bedroom asks none. */
export const DECISION: Record<RoomId, { title: string, options: Record<string, Choice> }> = {
  bedroom: { title: '', options: {} },
  landing: {
    title: 'Gears',
    options: {
      'low-gear': { label: 'Low gear', detail: 'Strong up the climb, slower on the flat' },
      'high-gear': { label: 'High gear', detail: 'Fast on the flat and downhill, slow up the climb' },
    },
  },
  study: {
    title: 'Way round',
    options: {
      'long-way': { label: 'Long way', detail: 'Round the books, with open bends' },
      'short-way': { label: 'Short cut', detail: 'Less road, but tight bends' },
    },
  },
  kitchen: {
    title: 'Tyres',
    options: {
      slicks: { label: 'Slicks', detail: 'Quick on dry tiles, slippery in the wet' },
      wets: { label: 'Wet tyres', detail: 'Grip in the wet, slower on dry tiles' },
    },
  },
  lounge: {
    title: 'Ride height',
    options: {
      low: { label: 'Low', detail: 'Quick on the floor, drags on the rug' },
      raised: { label: 'Raised', detail: 'Rolls over the rug, leans in the bends' },
    },
  },
  hall: {
    title: 'Tactics',
    options: {
      lead: { label: 'Lead', detail: 'Clear road from start to finish' },
      tow: { label: 'Tow', detail: 'Faster behind another car, but passing it costs time' },
    },
  },
  garage: {
    title: 'Tyres',
    options: {
      soft: { label: 'Soft', detail: 'Quick for four laps, then worn' },
      hard: { label: 'Hard', detail: 'Slow for two laps, then strong. Better on oil' },
    },
  },
  garden: {
    title: 'Battery',
    options: {
      'small-battery': { label: 'Small', detail: 'Light and quick, but soon flat' },
      'big-battery': { label: 'Big', detail: 'Heavier, and goes much further' },
    },
  },
  loft: {
    title: 'Leave behind',
    options: {
      'no-shell': { label: 'The shell', detail: 'Better in the bends and the dust' },
      'no-tyres': { label: 'The grippy tyres', detail: 'Fastest on the straights, slower in the dust' },
      'no-battery': { label: 'The spare battery', detail: 'A little quicker everywhere, but runs down sooner' },
    },
  },
  conservatory: {
    title: 'Cooling',
    options: {
      'flat-out': { label: 'Flat out', detail: 'Quick, but the motor fades in the sun from lap 3' },
      'fan': { label: 'Fan on', detail: 'A little slower, and never fades' },
    },
  },
  club: {
    title: 'Drivers',
    options: {
      bold: { label: 'Bold', detail: 'Quick in traffic, tired from lap 5' },
      careful: { label: 'Careful', detail: 'Good in bends, quick at battery changes, slow in traffic' },
    },
  },
  cup: {
    title: 'Parts',
    options: {
      'dry': { label: 'Dry', detail: 'Fastest on clean road, poor on water, rug and dust' },
      'all-round': { label: 'All-round', detail: 'Grip on water, rug and dust' },
      'long-run': { label: 'Long run', detail: 'Some grip, and the battery goes much further' },
    },
  },
  bathroom: {
    title: 'Under the bath',
    options: {
      'bath-mat': { label: 'Bath mat', detail: 'Grip in the wet, a touch slower on the straights' },
      'slide': { label: 'Slide', detail: 'Quicker on dry floor, slips in the wet' },
    },
  },
  playroom: {
    title: 'The ramp',
    options: {
      'run-up': { label: 'Run-up', detail: 'Strong up the ramp, slower on the flat' },
      'roll-down': { label: 'Roll down', detail: 'Fast on the flat and downhill, slow up the ramp' },
    },
  },
  cellar: {
    title: 'In the dark',
    options: {
      'lamp': { label: 'Lamp on', detail: 'Quicker in the bends, slower on the straights' },
      'by-heart': { label: 'By heart', detail: 'Lamp off: quick on the straights, careful in the bends' },
    },
  },
  utility: {
    title: 'The spin cycle',
    options: {
      'wait-for-spin': { label: 'Wait for it', detail: 'Loses a moment at the start, then quicker everywhere' },
      'through-spin': { label: 'Go through it', detail: 'No waiting, but shaken about all the way round' },
    },
  },
  shed: {
    title: 'Tyres',
    options: {
      knobbly: { label: 'Knobbly', detail: 'Grip on gravel, slower on boards' },
      smooth: { label: 'Smooth', detail: 'Quick on boards, slow on gravel' },
    },
  },
  terrace: {
    title: 'The wind',
    options: {
      'sail-up': { label: 'Sail up', detail: 'Fast on the straights, held back on the climb' },
      'sail-down': { label: 'Sail down', detail: 'Quick up the climb and steady in the bends' },
    },
  },
}

export const SURFACE_LABEL: Record<Surface, string> = { wet: 'Wet', rug: 'Rug', oil: 'Oil', gravel: 'Gravel', dust: 'Dust', sun: 'Hot sun', cones: 'Cones' }

export const CAUSE_LABEL: Record<Cause, string> = { ...SURFACE_LABEL, straight: 'Straights', bend: 'Bends', climb: 'Climbs', descent: 'Downhill', traffic: 'Traffic', swap: 'Battery changes', pass: 'Passing' }

/** Where time was lost, to follow "you lost 0.4 s". */
export const LOST_WHERE: Record<Cause, string> = {
  straight: 'on the straights',
  bend: 'in the bends',
  climb: 'on the climbs',
  descent: 'going downhill',
  traffic: 'in traffic',
  swap: 'changing batteries',
  pass: 'getting past',
  wet: 'in the wet',
  rug: 'on the rug',
  oil: 'on the oil',
  gravel: 'on the gravel',
  dust: 'in the dust',
  sun: 'in the sun',
  cones: 'at the cones',
}

/** A perk's name and what it does, with its number from the rules. */
export function perkWords(balance: Balance, kind: PerkKind): Choice {
  const { value } = balance.perks[kind]
  const number = formatNumber(value)
  switch (kind) {
    case 'turbo-taps':
      return { label: 'Quick charge', detail: `The turbo fills in ${number} taps` }
    case 'crew-buy':
      return { label: 'Crew shopping', detail: 'The crew can buy parts for you. Set it behind the trophy at the top' }
    case 'moving':
      return { label: 'Moving day', detail: 'Start the parts again for blueprints that raise all pay' }
    case 'battery':
      return { label: 'Bigger batteries', detail: `Loose batteries pay ×${number}` }
    case 'crew-taps':
      return { label: 'Extra hands', detail: `The crew adds ${number} taps a second` }
    case 'turbo-ms':
      return { label: 'Long turbo', detail: `The turbo lasts ${formatNumber(value / 1000)} seconds` }
    case 'lucky':
      return { label: 'Lucky spanner', detail: `One tap in ${number} is lucky` }
    case 'prizes':
      return { label: 'Prize marrow', detail: `Race prizes pay ×${number}` }
    case 'laps':
      return { label: 'Old banners', detail: `Laps pay ${formatNumber(value - 100)}% more` }
    case 'turbo-speed':
      return { label: 'Sun power', detail: `The turbo runs cars at ×${number}` }
    case 'away':
      return { label: 'Night shift', detail: `The team races for ${formatNumber(value / 3_600_000)} hours while you are away` }
    case 'champions':
      return { label: 'Champions', detail: `Everything pays ×${formatNumber(value / 100)}` }
  }
}

export const PAINT_LABEL: Record<PaintId, string> = {
  house: 'House white',
  amber: 'Amber',
  sky: 'Sky',
  rose: 'Rose',
  leaf: 'Leaf',
  acid: 'Acid',
  plum: 'Plum',
  signal: 'Signal red',
  gold: 'Cup gold',
  mint: 'Mint',
  coral: 'Coral',
  navy: 'Navy',
  lemon: 'Lemon',
  cherry: 'Cherry',
  teal: 'Teal',
  lilac: 'Lilac',
  copper: 'Copper',
  snow: 'Snow',
  midnight: 'Midnight',
  silver: 'Silver',
  champion: 'Champion yellow',
}
export const BODY_LABEL: Record<BodyId, string> = {
  racer: 'Racer',
  hatch: 'Hatchback',
  roadster: 'Roadster',
  pickup: 'Pickup',
  wedge: 'Wedge',
  float: 'Milk float',
  engine: 'Fire engine',
  camper: 'Camper van',
  bus: 'Double-decker',
  dragster: 'Dragster',
  bubble: 'Bubble car',
  rocket: 'Rocket',
  cup: 'The cup itself',
}
