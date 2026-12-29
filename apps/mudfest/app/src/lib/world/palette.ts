/**
 * Every colour in the field. The panels are near black, one acid yellow and one hot pink, like a cheap festival poster
 * (base.css); the field is the only place with any other colours in it, so all of them are here.
 */
export const PALETTE = {
  ink: 0x1B1412,
  /** Buttons on a black panel: base-200 in base.css. */
  panel: 0x33241F,
  yellow: 0xF5EE1C,
  pink: 0xFF3D8B,
  white: 0xFFF8EC,
  black: 0x16100F,

  grass: 0x5C9A35,
  grassDark: 0x427A2C,
  grassLight: 0x93C24A,
  worn: 0xA7A145,
  mudLight: 0x9C6A3C,
  mud: 0x6B4225,
  mudDark: 0x3B2213,
  farGrass: 0x659A3A,
  farField: 0xB9B14C,
  earth: 0x5A3A20,

  wood: 0xC08A4E,
  woodDark: 0x8A5C30,
  steel: 0x9AA3AD,
  steelDark: 0x4A5058,
  rubber: 0x26211F,
  canvas: 0xF7EBD5,
  red: 0xE8402F,
  orange: 0xFF8A1F,
  blue: 0x2F7FE8,
  sky: 0x4FC3E8,
  teal: 0x12A594,
  green: 0x3FB54A,
  purple: 0x8B4FE0,
  chip: 0xFFC944,
  hedge: 0x2F6B24,
  hedgeLight: 0x4C8C2C,
  trunk: 0x6B4A2B,
  stone: 0xB8AFA0,
  water: 0x3C8FB0,
  rain: 0xDDEBF5,
  lamplight: 0xFF9440,
  sheep: 0xF4EFE2,
  badger: 0xE8E4DC,

  skins: [0xF3C9A5, 0xD9A074, 0xA86B42, 0x6E4329, 0xF7D8BE],
  hair: [0x2A1C14, 0x5A3820, 0xD8A33C, 0xB4442A, 0x141010, 0xFF6FB0, 0x37C4C9],
  coats: [0xFFD21F, 0xFF3D8B, 0x2F7FE8, 0xFF7A1F, 0x2FB56A, 0xF7F2E6, 0x8B4FE0, 0xE8402F, 0x23C4C4],
  wellies: [0x2E6B3A, 0xE8402F, 0x24508F, 0xFFD21F, 0xFF3D8B, 0x2A2523],
  trousers: [0x34507E, 0x3B3430, 0x5C6B3A, 0x7A5A8A],
  bunting: [0xFF3D8B, 0xF5EE1C, 0x2F7FE8, 0xFFF8EC, 0xFF7A1F],
  beams: [0xFF3D8B, 0xF5EE1C, 0x3FD0FF, 0x9A5BFF],
} as const

/** The light through the day: what the sky, the sun and the shade look like at each time, in seconds after the gates open. */
export const DAYLIGHT = [
  { t: -20, top: 0x3F9FEA, low: 0xCFE9F5, sun: 0xFFF1CF, power: 3.3, shade: 0xBFDDFF, floor: 0x6E8A3A, ambient: 1.15, height: 54, turn: -38 },
  { t: 50, top: 0x3C96E4, low: 0xE2EEE4, sun: 0xFFE6AE, power: 3.3, shade: 0xBAD6FF, floor: 0x7A843A, ambient: 1.1, height: 46, turn: -6 },
  { t: 98, top: 0x4A86D0, low: 0xFFD596, sun: 0xFFBE5E, power: 3.4, shade: 0xA9BDF4, floor: 0x86703E, ambient: 1, height: 27, turn: 42 },
  { t: 124, top: 0x4A55B8, low: 0xF7906C, sun: 0xFF9250, power: 2.5, shade: 0xA6A8F4, floor: 0x7A5A72, ambient: 1.1, height: 15, turn: 60 },
  { t: 146, top: 0x2C2F84, low: 0x6A4CA8, sun: 0xB4A6FF, power: 1.9, shade: 0x98A0FF, floor: 0x5C5498, ambient: 1.75, height: 34, turn: 40 },
  { t: 168, top: 0x101440, low: 0x32347A, sun: 0xA9C2FF, power: 1.9, shade: 0x8496FF, floor: 0x4C4A98, ambient: 1.8, height: 48, turn: 24 },
  { t: 230, top: 0x0C1036, low: 0x282C68, sun: 0xA9C2FF, power: 1.8, shade: 0x8092FF, floor: 0x484692, ambient: 1.7, height: 50, turn: 18 },
] as const

/** What a wet sky does to all of that. */
export const RAINLIGHT = { top: 0x7F8C99, low: 0xA9B2B8, sun: 0xC8D2DA } as const
