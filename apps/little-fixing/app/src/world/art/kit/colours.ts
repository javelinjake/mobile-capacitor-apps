import { CORAL, YELLOW } from '../paint'

/** The paint box for insides. Four tones of everything, from the lit side to the shaded side. */
export interface Tones {
  light: string
  main: string
  shade: string
  dark: string
}

export const TONES = {
  // Wood, from pale to dark. `honey` is your desk, `chestnut` the kitchen dresser.
  honey: { light: '#E9B479', main: '#D6995E', shade: '#A2683A', dark: '#7A4A2B' },
  chestnut: { light: '#B87A52', main: '#A2683A', shade: '#8A5A3C', dark: '#6E4530' },
  walnut: { light: '#9C6242', main: '#7A4A33', shade: '#5B3426', dark: '#43261F' },

  // Cloth and paint
  cream: { light: '#FFFDF4', main: '#FFF3DC', shade: '#D8C9AC', dark: '#B9A98F' },
  coral: { light: '#F78E7C', main: CORAL, shade: '#B23F3A', dark: '#7E2B30' },
  teal: { light: '#48BDAA', main: '#2B9C8F', shade: '#1E7470', dark: '#175A5C' },
  yellow: { light: '#FFE08A', main: YELLOW, shade: '#C98622', dark: '#8A661A' },
  blue: { light: '#7DB2E0', main: '#4F8FCB', shade: '#33669B', dark: '#274A78' },
  green: { light: '#7FD48E', main: '#48B06E', shade: '#2F8A57', dark: '#1F6B45' },
  pink: { light: '#FBC9DB', main: '#F093B4', shade: '#C4628C', dark: '#8A4068' },
  plum: { light: '#8B83B0', main: '#5A5280', shade: '#3E3763', dark: '#2F2850' },
  wine: { light: '#CE5C64', main: '#A03A50', shade: '#75273F', dark: '#521A30' },
  navy: { light: '#4F6FA8', main: '#33456E', shade: '#263557', dark: '#1C2742' },

  // Metal, china and enamel
  steel: { light: '#EEF2F6', main: '#C9CED8', shade: '#98A1B3', dark: '#6B748A' },
  iron: { light: '#7D74A8', main: '#5A5280', shade: '#3A3458', dark: '#2F2848' },
  brass: { light: '#FFE08A', main: '#E9B13F', shade: '#C1902E', dark: '#8A661A' },
  enamel: { light: '#FFFFFF', main: '#F0EAFA', shade: '#BFB6D8', dark: '#8B83B0' },
} as const satisfies Record<string, Tones>

export type Tone = keyof typeof TONES

/** Most things come in any of these. */
export const tones = (tone: Tone): Tones => TONES[tone]

/** What a printer eats: the lit side of the spool, then the rest of it. The same as the icons. */
export const PLASTICS = {
  PLA: ['#F78E7C', CORAL],
  PETG: ['#48BDAA', '#2B8C7E'],
  TPU: ['#FFE09A', YELLOW],
  ASA: ['#7F97F2', '#4B6BE0'],
  Nylon: ['#FFF3DC', '#D8C9AC'],
} as const
