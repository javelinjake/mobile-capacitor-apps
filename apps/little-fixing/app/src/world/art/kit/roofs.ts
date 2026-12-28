import type { Brush } from '../paint'
import { box, picture, PLUM, scatter } from '../paint'
import { SNOW, snowNow } from './months'
import { snowAlong } from './snow'

/** Roofs from in front: narrow at the ridge, wide at the gutter, 4 pixels over the wall at each side. */

const TILES = {
  blue: { face: '#5A6FA8', light: '#7F95CC', dark: '#41538A' },
  red: { face: '#C4603C', light: '#E08055', dark: '#9A4527' },
  brown: { face: '#7A4A33', light: '#9C6242', dark: '#5B3426' },
  green: { face: '#2B8C7E', light: '#48BDAA', dark: '#1E6B62' },
  slate: { face: '#5A5280', light: '#7B73A3', dark: '#3A3358' },
  moss: { face: '#6B8E51', light: '#8AAE6B', dark: '#4E6C3E' },
}
export type RoofColour = keyof typeof TILES

/** Tiles are short and staggered, 6 deep. Slates are small, thin and flat. Tin is ribbed from ridge to gutter. Glass is panes in a frame. */
export type RoofKind = 'tiles' | 'slates' | 'tin' | 'glass'

export interface RoofLook {
  kind?: RoofKind
  /** For tiles and slates. Tin is grey and glass is glass. */
  colour?: RoofColour
  /** From ridge to gutter, gutter included. 28 on your own house. */
  deep?: number
  /** How far the ridge is in from the gutter at each side. 7 unless said; 0 for a roof that runs on into next door’s. */
  lean?: number
}

/** The slope: how far in the roof’s edge is, this many rows down from the ridge. */
const insetAt = (row: number, deep: number, lean: number) => Math.max(0, lean - Math.floor(row / Math.max(1, (deep - 6) / Math.max(1, lean))))

/** A roof with its top left at x, y. It is `width` across at the gutter, so 8 more than the wall under it, and `deep` tall. */
export function roof(brush: Brush, x: number, y: number, width: number, { kind = 'tiles', colour = 'blue', deep = 28, lean = 7 }: RoofLook = {}) {
  const eaves = deep - 4
  for (let row = 0; row < deep; row++) {
    const inset = insetAt(row, deep, lean)
    box(brush, PLUM, x + inset, y + row, width - inset * 2, 1)
  }
  for (let row = 1; row < eaves; row++) {
    const inset = insetAt(row, deep, lean) + 1
    course(brush, x, y + row, row - 1, inset, width, kind, colour)
  }
  ridge(brush, x + lean + 1, y, width - lean * 2 - 2, kind, colour)
  gutter(brush, x, y + eaves, width, kind)
  snowOnRoof(brush, x, y, width, { deep, lean, isSteep: kind === 'glass' })
}

/** From the ridge down, and thickest there. It slides off glass, and collects in the gutter. */
export function snowOnRoof(brush: Brush, x: number, y: number, width: number, { deep, lean, isSteep = false }: { deep: number, lean: number, isSteep?: boolean }) {
  const lying = snowNow()
  if (lying === 0)
    return
  for (let along = lean + 1; along < width - lean - 1; along++) {
    const swell = Math.sin((along + x) / 9) + Math.sin((along + x) / 3.7) * 0.4
    const share = isSteep ? 0.16 + swell * 0.06 : lying === 2 ? 0.62 + swell * 0.14 : 0.2 + swell * 0.17
    const down = Math.round((deep - 4) * share + scatter(Math.floor(along / 2), x, 187) * 2)
    if (down < 2)
      continue
    box(brush, SNOW.face, x + along, y + 1, 1, down)
    box(brush, SNOW.top, x + along, y + 1, 1, Math.ceil(down * 0.4))
    box(brush, SNOW.shade, x + along, y + 1 + down, 1, 1)
  }
  if (lying === 2) {
    // The slope at each side of the ridge.
    for (let row = 1; row < deep - 6; row++) {
      const inset = insetAt(row, deep, lean) + 1
      const wide = lean + 1 - inset
      if (wide > 0 && !isSteep) {
        box(brush, SNOW.face, x + inset, y + row, wide, 1)
        box(brush, SNOW.face, x + width - inset - wide, y + row, wide, 1)
      }
    }
  }
  snowAlong(brush, x + 1, y + deep - 4, width - 2, 2)
}

function course(brush: Brush, x: number, y: number, row: number, inset: number, width: number, kind: RoofKind, colour: RoofColour) {
  const { face, light, dark } = TILES[colour]
  const long = width - inset * 2
  if (kind === 'tin') {
    box(brush, '#A9B4C2', x + inset, y, long, 1)
    for (let rib = 4; rib < width - inset; rib += 7) {
      if (rib >= inset)
        box(brush, '#C9D3DF', x + rib, y, 2, 1)
      if (rib + 2 >= inset && rib + 2 < width - inset)
        box(brush, '#8390A2', x + rib + 2, y, 1, 1)
    }
    // Rust, running down from a nail.
    for (let rib = 8; rib < width - inset - 2; rib += 7) {
      const from = Math.floor(scatter(rib, x, 183) * 30)
      if (rib >= inset && scatter(rib, x, 182) < 0.3 && row >= from && row < from + 6)
        box(brush, row === from ? '#A05B3D' : '#B9866F', x + rib, y, 2, 1)
    }
    return
  }
  if (kind === 'glass') {
    box(brush, row % 12 === 11 ? '#FFF8EA' : '#CFEAEF', x + inset, y, long, 1)
    for (let pane = 0; pane < width; pane += 14) {
      if (pane < inset || pane > width - inset)
        continue
      if (row % 12 < 5 && row % 12 !== 11 && pane + 3 < width - inset)
        box(brush, '#EAF8FA', x + pane + 2, y, Math.min(5, width - inset - pane - 2), 1)
      box(brush, '#FFF8EA', x + pane, y, 1, 1)
    }
    return
  }
  const tall = kind === 'tiles' ? 6 : 4
  const step = row % tall
  const which = Math.floor(row / tall)
  box(brush, step === tall - 1 ? dark : step === 0 && kind === 'tiles' ? light : face, x + inset, y, long, 1)
  if (step === tall - 1)
    return
  const wide = kind === 'tiles' ? 8 : 6
  for (let seam = 0; seam * wide < width; seam++) {
    const left = seam * wide + (which % 2) * wide / 2
    const isOdd = scatter(seam, which + width, 185) < (kind === 'tiles' ? 0.08 : 0.16)
    // The odd one has been replaced, or has slipped.
    if (isOdd && left >= inset && left + wide <= width - inset && step > 0)
      box(brush, kind === 'tiles' ? 'rgba(32, 18, 58, 0.14)' : 'rgba(255, 255, 255, 0.16)', x + left, y, wide, 1)
    if (step > 0 || kind === 'slates') {
      if (left >= inset && left < width - inset)
        box(brush, dark, x + left, y, 1, 1)
    }
  }
}

function ridge(brush: Brush, x: number, y: number, width: number, kind: RoofKind, colour: RoofColour) {
  const [light, face] = kind === 'tin' ? ['#DDE4EC', '#A9B4C2'] : kind === 'glass' ? ['#FFFFFF', '#FFF8EA'] : [TILES[colour].light, TILES[colour].face]
  box(brush, face, x, y + 1, width, 2)
  box(brush, light, x, y + 1, width, 1)
  if (kind === 'tiles' || kind === 'slates') {
    for (let cap = x + 7; cap < x + width - 2; cap += 8)
      box(brush, TILES[colour].dark, cap, y + 1, 1, 2)
  }
}

function gutter(brush: Brush, x: number, y: number, width: number, kind: RoofKind) {
  const [light, face] = kind === 'glass' ? ['#FFFFFF', '#E7DCCB'] : ['#6F8FCB', '#33456E']
  box(brush, face, x + 1, y, width - 2, 3)
  box(brush, light, x + 1, y, width - 2, 1)
}

/** A roof on its own, to lie over people’s heads on the `over` layer, with the wall under it left on the ground. */
export const paintRoof = (width: number, look: RoofLook = {}) => picture(width, look.deep ?? 28, brush => roof(brush, 0, 0, width, look))

/**
 * The station’s roof from under its front edge: glass on a green frame, 17 tall with its shadow line. The panes are 13
 * wide, so make `width` a multiple of 13 and one more. For the `over` layer, with `canopyPost` under it.
 */
export function canopy(brush: Brush, x: number, y: number, width: number) {
  box(brush, '#2B8C7E', x, y, width, 16)
  for (let pane = x + 1; pane < x + width - 2; pane += 13) {
    const wide = Math.min(11, x + width - 1 - pane)
    box(brush, '#CFE3DC', pane, y + 1, wide, 11)
    box(brush, '#EAF8FA', pane, y + 1, Math.min(5, wide), 4)
  }
  box(brush, '#1E6B62', x, y + 13, width, 3)
  box(brush, PLUM, x, y + 16, width, 1)
}

/** One of the posts that hold it up, 22 wide with its two arms and any height: x is the left arm, the post is 9 in and 4 wide. */
export function canopyPost(brush: Brush, x: number, y: number, height: number) {
  for (let step = 0; step < 9; step++) {
    box(brush, '#2B8C7E', x + step, y + step, 2, 1)
    box(brush, '#2B8C7E', x + 20 - step, y + step, 2, 1)
  }
  box(brush, '#2B8C7E', x + 9, y, 4, height)
  box(brush, '#48BDAA', x + 9, y, 1, height)
  box(brush, '#1E6B62', x + 12, y + 1, 1, height - 1)
  box(brush, '#1E6B62', x + 8, y + height - 4, 6, 4)
  box(brush, '#48BDAA', x + 8, y + height - 4, 5, 1)
}
