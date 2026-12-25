import type { Brush } from '../paint'
import type { Tone } from './colours'
import type { Area } from './looks'
import { box, CORAL, outlined, PLUM, scatter } from '../paint'
import { tones } from './colours'
import { onTheGlass } from './glass'
import { oval, roundThing, within } from './shapes'

/**
 * Windows in the back wall, with the day outside. Each has a twin with `Night` on the end that paints the same glass
 * after dark: put that one in `paintLit`, at the same place with the same options.
 */

/** What you can see out of it. */
export type View = 'sea' | 'garden' | 'street' | 'hill' | 'sky'

export interface WindowOptions {
  wide?: number
  tall?: number
  view?: View
  /** Leave it out for none. */
  curtains?: Tone
  frame?: Tone
}

/** 36 by 30 unless you say. Your bedroom's, with another view and other curtains. `x`, `y` is its top left corner. */
export function windowIn(brush: Brush, x: number, y: number, { wide = 36, tall = 30, view = 'sea', curtains, frame = 'cream' }: WindowOptions = {}) {
  const wood = tones(frame)
  outlined(brush, wood.main, x, y, wide, tall)
  outside(brush, { x: x + 4, y: y + 4, width: wide - 8, height: tall - 11 }, view, false)
  bars(brush, x, y, wide, tall, wood.main)
  box(brush, wood.shade, x + 1, y + tall - 5, wide - 2, 4)
  if (curtains)
    drawn(brush, x, y, wide, tall, curtains)
}

/** What is behind the glass once the lamps are lit. */
export function windowInNight(brush: Brush, x: number, y: number, { wide = 36, tall = 30, view = 'sea', curtains }: WindowOptions = {}) {
  const glass = { x: x + 4, y: y + 4, width: wide - 8, height: tall - 11 }
  if (curtains) {
    // Between the curtains, and the bit of glass that shows below them.
    within(brush, x + 6, y + 4, wide - 12, tall - 11, () => outside(brush, glass, view, true))
    within(brush, x + 4, y + tall - 9, wide - 8, 2, () => outside(brush, glass, view, true))
  }
  else {
    outside(brush, glass, view, true)
  }
  bars(brush, x, y, wide, tall, '#6E71A9')
}

function bars(brush: Brush, x: number, y: number, wide: number, tall: number, colour: string) {
  const panes = Math.max(2, Math.round((wide - 8) / 16))
  for (let pane = 1; pane < panes; pane++)
    box(brush, colour, x + 3 + Math.round((wide - 8) * pane / panes), y + 4, 2, tall - 11)
}

function drawn(brush: Brush, x: number, y: number, wide: number, tall: number, tone: Tone) {
  const { main, shade } = tones(tone)
  for (const side of [x + 1, x + wide - 6]) {
    box(brush, main, side, y + 1, 5, tall - 10)
    box(brush, shade, side === x + 1 ? side + 4 : side, y + 1, 1, tall - 10)
  }
}

/** A shop's front window from the inside, 64 by 36 unless you say: one big pane, and a deep sill to stand things on. */
export function shopWindow(brush: Brush, x: number, y: number, { wide = 64, tall = 36, view = 'street', frame = 'teal' }: WindowOptions = {}) {
  const wood = tones(frame)
  outlined(brush, wood.main, x, y, wide, tall)
  box(brush, wood.light, x + 1, y + 1, wide - 2, 1)
  outside(brush, { x: x + 3, y: y + 3, width: wide - 6, height: tall - 10 }, view, false)
  glint(brush, x + 3, y + 3, tall - 10)
  box(brush, wood.shade, x + 1, y + tall - 6, wide - 2, 5)
  box(brush, wood.light, x + 1, y + tall - 6, wide - 2, 1)
}

/** The same pane once the lamps are lit, for `paintLit`. */
export function shopWindowNight(brush: Brush, x: number, y: number, { wide = 64, tall = 36, view = 'street' }: WindowOptions = {}) {
  outside(brush, { x: x + 3, y: y + 3, width: wide - 6, height: tall - 10 }, view, true)
}

/** Two slanting streaks of light on the glass. */
function glint(brush: Brush, x: number, y: number, tall: number) {
  for (let down = 0; down < Math.min(tall, 14); down++) {
    box(brush, 'rgba(255, 255, 255, 0.4)', x + 16 - down, y + down, 3, 1)
    if (down < 10)
      box(brush, 'rgba(255, 255, 255, 0.4)', x + 22 - down, y + down, 1, 1)
  }
}

/** A porthole, 18 across. For the chandlery. */
export function porthole(brush: Brush, x: number, y: number) {
  roundThing(brush, '#E9B13F', x, y, 18, 18)
  oval(brush, '#FFE08A', x + 1, y + 1, 14, 14)
  oval(brush, '#C1902E', x + 3, y + 3, 14, 14)
  roundSea(brush, x, y, ['#BFE6F7', '#8CC6E2', '#3FA3C4'])
  for (const [boltX, boltY] of [[8, 1], [1, 8], [15, 8], [8, 15]] as const)
    box(brush, '#8A661A', x + boltX, y + boltY, 1, 1)
}

/** The same glass at night, for `paintLit`. */
export function portholeNight(brush: Brush, x: number, y: number) {
  roundSea(brush, x, y, ['#101752', '#161E6A', '#152C72'])
  box(brush, '#6E76C4', x + 7, y + 6, 1, 1)
}

function roundSea(brush: Brush, x: number, y: number, [sky, far, sea]: readonly [string, string, string]) {
  oval(brush, sky, x + 3, y + 3, 12, 12)
  within(brush, x, y + 10, 18, 2, () => oval(brush, far, x + 3, y + 3, 12, 12))
  within(brush, x, y + 12, 18, 4, () => oval(brush, sea, x + 3, y + 3, 12, 12))
}

/** Factory glass in small panes, 42 by 24 unless you say, high up on a tin wall. */
export function worksWindow(brush: Brush, x: number, y: number, { wide = 42, tall = 24 }: { wide?: number, tall?: number } = {}) {
  outlined(brush, '#D3E2F4', x, y, wide, tall)
  for (let across = 10; across < wide - 2; across += 10)
    box(brush, '#7AA7BE', x + across, y + 1, 1, tall - 2)
  box(brush, '#7AA7BE', x + 1, y + Math.floor(tall / 2), wide - 2, 1)
  for (let pane = 0; pane * 10 + 2 < wide - 4; pane++) {
    if (scatter(pane, wide) > 0.4)
      box(brush, '#EEF5FC', x + 2 + pane * 10, y + 2, 4, 3)
    if (scatter(pane, wide, 1) > 0.6)
      box(brush, '#B7CBDF', x + 1 + pane * 10, y + Math.floor(tall / 2) + 5, 9, Math.floor(tall / 2) - 6)
  }
}

/** The same panes once it is dark, for `paintLit`. */
export function worksWindowNight(brush: Brush, x: number, y: number, { wide = 42, tall = 24 }: { wide?: number, tall?: number } = {}) {
  for (let across = 1; across < wide - 2; across += 10) {
    for (const [top, high] of [[1, Math.floor(tall / 2) - 1], [Math.floor(tall / 2) + 1, Math.ceil(tall / 2) - 2]] as const)
      box(brush, top === 1 ? '#1E2A72' : '#27367F', x + across, y + top, Math.min(9, wide - 1 - across), high)
  }
  box(brush, '#6E76C4', x + 6, y + 4, 1, 1)
  box(brush, '#6E76C4', x + 25, y + 7, 1, 1)
}

/** One of a tram's row of windows, 20 by 20, with the village going past. */
export function tramWindow(brush: Brush, x: number, y: number, { view = 'street' }: { view?: View } = {}) {
  outlined(brush, '#FFE0B3', x, y, 20, 20)
  outside(brush, { x: x + 2, y: y + 2, width: 16, height: 14 }, view, false)
  box(brush, 'rgba(255, 255, 255, 0.5)', x + 2, y + 2, 5, 5)
  box(brush, '#A2683A', x + 1, y + 16, 18, 3)
  // The strap you pull to let it down.
  box(brush, '#6E4530', x + 9, y + 15, 2, 5)
}

/** The same window after dark, for `paintLit`. */
export function tramWindowNight(brush: Brush, x: number, y: number, { view = 'street' }: { view?: View } = {}) {
  outside(brush, { x: x + 2, y: y + 2, width: 16, height: 14 }, view, true)
}

const DAY = { sky: '#BFE6F7', far: '#8CC6E2', sea: '#3FA3C4', grass: '#79C267', bush: '#48B06E', path: '#D9CFC0', cloud: '#E6F6FC' }
const NIGHT = { sky: '#101752', far: '#161E6A', sea: '#152C72', grass: '#1D3F4E', bush: '#17323F', path: '#3B3A66', cloud: '#1B246A' }

const VIEWS: Record<View, (brush: Brush, area: Area, tone: typeof DAY, isNight: boolean) => void> = {
  sky: (brush, { x, y, width, height }, tone) => {
    box(brush, tone.cloud, x + Math.round(width * 0.15), y + Math.round(height * 0.55), Math.round(width * 0.4), 2)
    box(brush, tone.cloud, x + Math.round(width * 0.22), y + Math.round(height * 0.55) - 2, Math.round(width * 0.2), 2)
    box(brush, tone.cloud, x + Math.round(width * 0.6), y + Math.round(height * 0.25), Math.round(width * 0.3), 1)
  },
  sea: (brush, { x, y, width, height }, tone) => {
    const horizon = y + Math.round(height * 0.58)
    box(brush, tone.far, x, horizon, width, height)
    box(brush, tone.sea, x, y + height - 4, width, 4)
  },
  garden: (brush, { x, y, width, height }, tone) => {
    const lawn = y + height - 5
    box(brush, tone.sea, x, lawn - 2, width, 2)
    box(brush, tone.grass, x, lawn, width, 5)
    box(brush, tone.bush, x + 2, lawn - 1, 6, 5)
    box(brush, tone.bush, x + width - 7, lawn - 3, 5, 6)
  },
  hill: (brush, { x, y, width, height }, tone) => {
    for (let across = 0; across < width; across++) {
      const rise = Math.round(height * 0.5 * Math.sin((across + 4) / (width + 8) * Math.PI))
      box(brush, tone.bush, x + across, y + height - rise, 1, rise)
      box(brush, tone.grass, x + across, y + height - Math.round(rise * 0.55), 1, rise)
    }
  },
  street: (brush, { x, y, width, height }, tone, isNight) => {
    const pavement = y + height - 3
    // The roofs across the road, and their windows.
    const roofs = isNight ? ['#2A2558', '#232A5C', '#31264F'] : ['#C46A50', '#5A6FA8', '#7FA86C']
    const walls = isNight ? '#2E3068' : '#F0DFC0'
    for (let house = 0, across = -3; across < width; house++, across += 15) {
      const top = pavement - 9 - (house % 3)
      box(brush, walls, x + across, top + 3, 13, 12)
      box(brush, roofs[house % 3]!, x + across, top, 14, 4)
      box(brush, isNight ? (house % 2 === 0 ? '#FFD98A' : '#232A5C') : '#6FA9C9', x + across + 3, top + 6, 3, 3)
      box(brush, isNight ? '#1B1F4C' : '#8A5A3C', x + across + 8, top + 6, 3, 8)
    }
    box(brush, tone.path, x, pavement, width, 3)
  },
}

function outside(brush: Brush, area: Area, view: View, isNight: boolean) {
  const tone = isNight ? NIGHT : DAY
  const { x, y, width, height } = area
  within(brush, x, y, width, height, () => {
    box(brush, tone.sky, x, y, width, height)
    if (isNight) {
      for (let star = 0; star < width / 7; star++)
        box(brush, star % 2 === 0 ? '#C9CBF0' : '#6E76C4', x + 2 + Math.floor(scatter(star, 71) * (width - 4)), y + 1 + Math.floor(scatter(star, 72) * height * 0.5), 1, 1)
    }
    VIEWS[view](brush, area, tone, isNight)
  })
  onTheGlass(brush, area, isNight)
}

/** Half a curtain in gingham, or a whole short one, across the top of a window. 6 to 8 tall. */
export function pelmet(brush: Brush, x: number, y: number, wide: number, colours: readonly [string, string] = [CORAL, '#FFE1B0']) {
  for (let across = 0; across < wide; across++)
    box(brush, colours[across % 2]!, x + across, y, 1, 6 + (across % 3))
}

/** A round window in a door or a ship's cabin: just the glass, dark. 8 across. */
export function peephole(brush: Brush, x: number, y: number) {
  oval(brush, PLUM, x, y, 8, 8)
  oval(brush, '#A9D6E8', x + 1, y + 1, 6, 6)
  box(brush, '#E6F6FC', x + 2, y + 2, 2, 2)
}
