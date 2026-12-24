/**
 * The colours the pictures are drawn in. Pictures need real values, not theme tokens, because the share picture and the
 * icon are drawn outside the page. `ROOM` matches the tokens in assets/base.css, and a test keeps the two the same.
 */
export const ROOM = {
  marquee: '#14483B',
  lightMarquee: '#1C5A4A',
  evening: '#0D352B',
  shadow: '#0B2F26',
  tablecloth: '#FFF6EC',
  coral: '#F0705F',
  coralText: '#3A0E07',
  candle: '#FFE08A',
  blush: '#F6B9AE',
  mint: '#CFE3DA',
  clash: '#FF4A38',
  ink: '#4A4038',
  white: '#FFFFFF',
  plateRim: '#E3D5C4',
  plate: '#F7EBDD',
} as const

/** The things in the room. */
export const PROPS = {
  cakeStand: '#C9B9A4',
  speaker: '#2B2622',
  speakerCone: '#5B524A',
  wood: '#C98F55',
  darkWood: '#8A5A34',
  exitSign: '#2F7D57',
  /** The underside of a folded name card. */
  cardEdge: '#D9CDBE',
} as const

/** What a face is drawn with, whoever it belongs to. */
export const FACE = {
  line: '#1A1212',
  moustache: '#4B2C1A',
} as const

/** Keith close up, for the front of the shop. */
export const KEITH = {
  suit: '#23406B',
  ear: '#E5A885',
  earFold: '#C98A68',
  skin: '#F0BE9C',
  hair: '#B9B2A6',
  shine: '#F9D9C2',
  brow: '#8F877A',
  eyelid: '#D9A07D',
  nose: '#E39A7C',
} as const

/** Hair, skin and hats, one row each. How they are drawn is in looks.ts. */
export const PEOPLE_COLOURS = {
  keith: { skin: '#F0BE9C', hair: '#B9B2A6' },
  jean: { skin: '#F6CDB4', hair: '#8E4B9E' },
  nan: { skin: '#F3C6A8', hair: '#E9E5DD' },
  mo: { skin: '#8A5236', hair: '#2A1C16' },
  dev: { skin: '#A96C46', hair: '#1F1717' },
  sofia: { skin: '#F6CDB4', hair: '#E0B040' },
  ray: { skin: '#E7B18E', hair: '#6B6259' },
  bev: { skin: '#F6CDB4', hair: '#C2412D' },
  tony: { skin: '#E7B18E', hair: '#3A3A44' },
  pat: { skin: '#F0BE9C', hair: '#D9D4CB' },
  chloe: { skin: '#F6CDB4', hair: '#8A4B2A' },
  marcus: { skin: '#6E4129', hair: '#17110F' },
  priya: { skin: '#B97B52', hair: '#1F1717' },
  tom: { skin: '#F6CDB4', hair: '#C9772E' },
} as const

export const HAT = '#E94F8A'
