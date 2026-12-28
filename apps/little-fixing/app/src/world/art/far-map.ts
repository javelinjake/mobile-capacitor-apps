import type { Brush } from './paint'
import { box, outlined, picture, scatter, shade } from './paint'

/**
 * Pat’s map of everywhere that has written to you, copied out of the back of a diary. Pat has drawn it from memory, so
 * nowhere is quite where it ought to be. It is 120 by 72, and `core/src/rules/sending.json` says where each pin goes.
 */
export const FAR_MAP = { width: 120, height: 72 }
/** Where everybody’s wool is tied: the village, on the bottom edge of home. */
export const HOME_PIN = { x: 57, y: 45 }

const [SEA, WAVE, SHALLOWS, LAND, HILL, SAND, SNOW] = ['#9FD3E6', '#BFE6F7', '#6FA9C9', '#C9DFA0', '#A9C97C', '#EBCB7A', '#FFFDF4']

/** Each bit of land, by its middle and how far it goes each way. */
const LANDS: readonly { at: readonly [number, number], goes: readonly [number, number], colour?: string }[] = [
  { at: [57, 29], goes: [12, 19] },
  { at: [64, 34], goes: [8, 14] },
  { at: [44, 18], goes: [4, 4] },
  { at: [44, 51], goes: [5, 4] },
  { at: [36, 28], goes: [5, 5] },
  { at: [29, 43], goes: [6, 6] },
  { at: [38, 7], goes: [9, 5], colour: SNOW },
  { at: [79, 9], goes: [7, 7] },
  { at: [87, 34], goes: [9, 14] },
  { at: [78, 48], goes: [12, 10] },
  { at: [88, 66], goes: [16, 6], colour: SAND },
  { at: [107, 47], goes: [9, 9] },
  { at: [112, 66], goes: [7, 6], colour: SAND },
  { at: [11, 57], goes: [9, 14] },
]

/** What it is made of at one dot, and null for the sea. The edge wanders, as it does when you draw one with a pen. */
function landAt(x: number, y: number): string | null {
  const wander = (scatter(Math.floor(x / 3), Math.floor(y / 3), 12) - 0.5) * 0.36
  const land = LANDS.find(({ at, goes }) => ((x - at[0]) / goes[0]) ** 2 + ((y - at[1]) / goes[1]) ** 2 < 1 + wander)
  return land ? land.colour ?? LAND! : null
}

/** The sea, the land with a pale edge to it, and a hill here and there. */
function paintSheet(brush: Brush) {
  const { width, height } = FAR_MAP
  box(brush, SEA!, 0, 0, width, height)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const land = landAt(x, y)
      const isShore = !land && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([across, down]) => landAt(x + across!, y + down!))
      if (land)
        box(brush, land === LAND && scatter(x, y, 5) > 0.93 ? HILL! : land, x, y, 1, 1)
      else if (isShore)
        box(brush, SHALLOWS!, x, y, 1, 1)
      else if (y % 6 === 2 && scatter(Math.floor(x / 4), y, 8) > 0.8)
        box(brush, WAVE!, x, y, 1, 1)
    }
  }
  // Where it has been folded.
  for (const x of [40, 80])
    shade(brush, x, 0, 1, height, 0.1)
  shade(brush, 0, 36, width, 1, 0.1)
}

let url: string | null = null
/** The sheet by itself, for the page to put pins and wool on. */
export const farMapUrl = (): string => url ??= picture(FAR_MAP.width, FAR_MAP.height, paintSheet).toDataURL()

/** The easel it stands on in the post office, 34 by 44, with a bit of wool to each of these. */
export function paintFarMap(ends: readonly (readonly [x: number, y: number])[]): HTMLCanvasElement {
  const small = 4
  return picture(34, 44, (brush) => {
    shade(brush, 2, 39, 30, 5)
    for (const leg of [4, 25])
      outlined(brush, '#8A5A3C', leg, 26, 4, 17)
    outlined(brush, '#A2683A', 0, 6, 34, 25)
    for (let y = 0; y < 72 / small; y++) {
      for (let x = 0; x < 120 / small; x++)
        box(brush, landAt(x * small + 2, y * small + 2) ?? SEA!, x + 2, y + 9, 1, 1)
    }
    const from = { x: Math.round(HOME_PIN.x / small) + 2, y: Math.round(HOME_PIN.y / small) + 9 }
    for (const [farX, farY] of ends) {
      const to = { x: Math.round(farX / small) + 2, y: Math.round(farY / small) + 9 }
      const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y), 1)
      for (let step = 1; step <= steps; step++)
        box(brush, '#E8604E', Math.round(from.x + (to.x - from.x) * step / steps), Math.round(from.y + (to.y - from.y) * step / steps), 1, 1)
    }
    box(brush, '#2A1F3D', from.x, from.y, 1, 1)
  })
}
