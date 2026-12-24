export const REGULAR_IDS = [
  'gerald',
  'brenda',
  'rook',
  'kev',
  'sandra',
  'nigel',
  'anand',
  'dot',
  'pike',
  'featherstone',
  'maureen',
  'olive',
  'dove',
  'clive',
  'quentin',
] as const

export type RegularId = typeof REGULAR_IDS[number]

export interface Regular {
  id: RegularId
  name: string
  /** What there is room for under a small portrait. */
  shortName: string
  bird: string
  /** As it reads after their name: “Gerald, allotment committee”. */
  role: string
  /** Under their picture on the regulars page. */
  tagline: string
  wants: string
}

const REGULARS_BY_ID: Record<RegularId, Omit<Regular, 'id'>> = {
  gerald: {
    name: 'Gerald',
    shortName: 'Gerald',
    bird: 'Duck',
    role: 'allotment committee',
    tagline: 'Wants a lake',
    wants: 'A lake. Then a fleet.',
  },
  brenda: {
    name: 'Brenda',
    shortName: 'Brenda',
    bird: 'Goose',
    role: 'neighbourhood watch',
    tagline: 'Has seen you',
    wants: 'To have seen it first.',
  },
  rook: {
    name: 'Mr Rook',
    shortName: 'Mr Rook',
    bird: 'Rook',
    role: 'the clerk',
    tagline: 'Writes it down',
    wants: 'Correct minutes.',
  },
  kev: {
    name: 'Kev',
    shortName: 'Kev',
    bird: 'Gull',
    role: 'Kev’s Chips',
    tagline: 'Wants the pond',
    wants: 'The good spot by the pond.',
  },
  sandra: {
    name: 'Sandra',
    shortName: 'Sandra',
    bird: 'Magpie',
    role: 'treasurer',
    tagline: 'Likes shiny',
    wants: 'Anything shiny.',
  },
  nigel: {
    name: 'Nigel',
    shortName: 'Nigel',
    bird: 'Pigeon',
    role: 'parking',
    tagline: 'Measures kerbs',
    wants: 'A level kerb.',
  },
  anand: {
    name: 'Dr Anand',
    shortName: 'Dr Anand',
    bird: 'Owl',
    role: 'heritage society',
    tagline: 'Since 1974',
    wants: '1974 back.',
  },
  dot: {
    name: 'Dot',
    shortName: 'Dot',
    bird: 'Wren',
    role: 'WI president',
    tagline: 'Do not cross',
    wants: 'Nothing. She’s telling you.',
  },
  pike: {
    name: 'Cllr Pike',
    shortName: 'Cllr Pike',
    bird: 'Heron',
    role: 'planning',
    tagline: 'Says no slowly',
    wants: 'To say no, at length.',
  },
  featherstone: {
    name: 'Mr Featherstone',
    shortName: 'Featherstone',
    bird: 'Peacock',
    role: 'owns the manor',
    tagline: 'Owns it all',
    wants: 'To be looked at.',
  },
  maureen: {
    name: 'Maureen',
    shortName: 'Maureen',
    bird: 'Hen',
    role: 'village hall',
    tagline: 'Has the key',
    wants: 'A quiet life and the only key.',
  },
  olive: {
    name: 'Olive',
    shortName: 'Olive',
    bird: 'Robin',
    role: 'school council, aged 9',
    tagline: 'Asks why',
    wants: 'To know why.',
  },
  dove: {
    name: 'Rev. Dove',
    shortName: 'Rev. Dove',
    bird: 'Dove',
    role: 'St Drake’s',
    tagline: 'Needs a roof',
    wants: 'A roof.',
  },
  clive: {
    name: 'Clive',
    shortName: 'Clive',
    bird: 'Cockerel',
    role: 'resident',
    tagline: 'Up since five',
    wants: 'Silence, except him.',
  },
  quentin: {
    name: 'Quentin',
    shortName: 'Quentin',
    bird: 'Swift',
    role: 'reporter, The Echo',
    tagline: 'Wants a quote',
    wants: 'A quote.',
  },
}

export const REGULARS: Regular[] = REGULAR_IDS.map(id => ({ id, ...REGULARS_BY_ID[id] }))

export function regular(id: RegularId): Regular {
  return { id, ...REGULARS_BY_ID[id] }
}

const KNOWN = new Set<unknown>(REGULAR_IDS)

export function isRegularId(value: unknown): value is RegularId {
  return KNOWN.has(value)
}
