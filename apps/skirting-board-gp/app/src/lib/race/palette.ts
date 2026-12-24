/**
 * The blueprint look, as colours three.js needs as numbers. The one place raw colours live outside the theme
 * (`eslint.config.ts` allows it); they match the `blueprint` theme in `src/assets/base.css`.
 */
export const PALETTE = {
  background: '#031832',
  floor: '#04203D',
  /** Each room's own floor: the same dark drawing, a shade towards what it is. */
  floors: {
    bedroom: '#04203D',
    landing: '#0A2344',
    study: '#17223F',
    kitchen: '#063043',
    lounge: '#1B1F45',
    hall: '#10273C',
    garage: '#141F2E',
    garden: '#07332F',
    loft: '#22212F',
    conservatory: '#0C3638',
    club: '#1E2136',
    cup: '#251C3E',
    bathroom: '#07364A',
    playroom: '#231F4A',
    cellar: '#1A1B2B',
    utility: '#0B2F45',
    shed: '#25231F',
    terrace: '#12304A',
  },
  gridMinor: '#0B3156',
  gridMajor: '#155081',
  /** Faces of furniture and walls: dark, so the edges carry the drawing. */
  fill: '#08294A',
  fillLight: '#0E3A63',
  fillDark: '#06203B',
  wall: '#0A3058',
  /** Crisp blueprint linework. */
  edge: '#93DBFB',
  edgeDim: '#3E86B4',
  construction: '#2B6A96',
  road: '#1B2533',
  roadSide: '#121A26',
  rail: '#C7FA00',
  dash: '#E8F1FA',
  sector: '#FF9D21',
  /** What is on the road where it is not plain track. */
  surfaces: { wet: '#2E8FD6', rug: '#8C4A78', oil: '#05070C', gravel: '#8A7A55', dust: '#6B6270', sun: '#C9A227', cones: '#1B2533' },
  /** Marks on those surfaces: ripples, weave, stones. */
  marks: { wet: '#BFE6FF', rug: '#E9A9CF', oil: '#7E6BC9', gravel: '#D9C99A', dust: '#B9AFBF', sun: '#FFEC8A', cones: '#FF9D21' },
  cone: '#FF7A1A',
  /** Small things that carry a room's colour: book spines, plants, bunting. */
  accents: ['#FF9D21', '#FFEC00', '#C7FA00', '#93DBFB', '#FF857B'],
  leaf: '#2F8F5B',
  leafDark: '#1D6B46',
  terracotta: '#B5562F',
  chequer: '#F2F8FF',
  chequerDark: '#031832',
  support: '#1F5D8A',
  glass: '#0C1724',
  tyre: '#0B1017',
  rim: '#A9B8C8',
  roundel: '#FFF4DC',
  roundelText: '#031832',
  /** Car liveries, by slot. */
  liveries: ['#F2F4F7', '#FF9D21', '#F2F4F7', '#FFEC00', '#FF9D21', '#93DBFB'],
  /** The three cars raced against on race day. */
  rivals: ['#FF5A5F', '#38B6FF', '#B388FF'],
  /** What the player can paint their own car. */
  paints: {
    house: '#F2F4F7',
    amber: '#FF9D21',
    acid: '#C7FA00',
    sky: '#5CC8FF',
    rose: '#FF6F91',
    leaf: '#37B679',
    plum: '#9B6BFF',
    signal: '#FF4B3E',
    gold: '#E8C15A',
    mint: '#8FF0C4',
    coral: '#FF9A7B',
    navy: '#3557C9',
    lemon: '#FFF27A',
    cherry: '#D11F4A',
    teal: '#17A6A6',
    lilac: '#D3B4FF',
    copper: '#C9743C',
    snow: '#FFFFFF',
    midnight: '#26305E',
    silver: '#AEBBC9',
    champion: '#FFC400',
  },
  stripe: '#031832',
  /** Car paint is white, tinted per car by its instance colour. */
  paintBase: '#FFFFFF',
  contactShadow: '#000000',
  skyLight: '#CFE8FF',
  groundLight: '#0A1A2E',
  keyLight: '#FFFFFF',
} as const

/** How a house is drawn: the blueprint's blues turned `hue` degrees round the colour wheel, `strength` times as strong. */
export interface Ink {
  hue: number
  strength: number
}

/** The first house is plain blueprint. Each house on tour has its own ink, and the twelve come round every year. */
export const INKS: readonly Ink[] = [
  { hue: 0, strength: 1 },
  { hue: -52, strength: 0.75 },
  { hue: 178, strength: 0.6 },
  { hue: 56, strength: 0.8 },
  { hue: -22, strength: 0.9 },
  { hue: 138, strength: 0.7 },
  { hue: -122, strength: 0.6 },
  { hue: 96, strength: 0.7 },
  { hue: 8, strength: 0.3 },
  { hue: -78, strength: 0.7 },
  { hue: 162, strength: 0.75 },
  { hue: 30, strength: 0.95 },
  { hue: -164, strength: 0.75 },
]
