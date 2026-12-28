import type { Who } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import type { LampLook, TopId } from './lamp'
import { longestNightGame as game } from '@ld/little-fixing-core'
import { addLight, byPixel, dotAt, paintGlow, rgbOf } from '../../kit/glow'
import { box, CORAL, outlined, picture, PLUM, scatter } from '../../paint'
import { isLit, LAMP, paintLamp, paintTop } from './lamp'

/** The big tree on the high street, close to, with twenty jam jars on it and something on the top. */

/** There is less of it on a short picture, and the lamps go in four rows instead of five. */
const SHORT = 172
const TOP_TALL = 26
/** The tub, and the ground it stands on. */
const FOOT = 15

export interface TreePlan {
  width: number
  height: number
  middle: number
  rows: { who: Who[], y: number, apart: number }[]
}

export function planTree(width: number, height: number): TreePlan {
  const rows = game.rowsFor(height < SHORT)
  const first = TOP_TALL + 1
  const down = Math.min(40, (height - FOOT - LAMP.height - 1 - first) / (rows.length - 1))
  const most = Math.max(...rows.map(row => row.length))
  const apart = Math.min(34, Math.floor((width - 6) / most))
  // Under a lot of sky it stands on the ground all the same.
  const from = height - FOOT - LAMP.height - 1 - down * (rows.length - 1)
  return { width, height, middle: Math.floor(width / 2), rows: rows.map((who, row) => ({ who, y: Math.round(from + row * down), apart })) }
}

/** The top left corner of everybody’s lamp. */
export function lampsOf({ middle, rows }: TreePlan): { who: Who, x: number, y: number }[] {
  return rows.flatMap(({ who, y, apart }) => who.map((one, index) => ({ who: one, x: Math.round(middle + (index - (who.length - 1) / 2) * apart - LAMP.width / 2), y })))
}

/** Whose lamp a finger has come down on. */
export function whoseLampIsAt(plan: TreePlan, { x, y }: { x: number, y: number }): Who | null {
  const near = lampsOf(plan).map(({ who, ...lamp }) => ({ who, across: Math.abs(x - lamp.x - LAMP.width / 2), down: Math.abs(y - lamp.y - LAMP.height / 2) }))
  const [nearest] = near.filter(({ across, down }) => across < 18 && down < 20).sort((a, b) => Math.hypot(a.across, a.down) - Math.hypot(b.across, b.down))
  return nearest?.who ?? null
}

/** What there is to see past it. */
export interface Beyond {
  /** The lighthouse, going. */
  hasLight: boolean
  /** There is somebody on the hill, with a lamp in the window. */
  hasWindow: boolean
}

const SKY = ['#0C1030', '#111740', '#171E50', '#1E2760', '#283370'].map(rgbOf)

/** The street in the dark behind it: the hill at one side, the roofs, and the sea at the other. */
function paintStreet({ width, height }: TreePlan, { hasLight, hasWindow }: Beyond): HTMLCanvasElement {
  const ground = height - 11
  const roofs = Math.round(height * 0.62)
  const sky = byPixel(width, height, (x, y) => [...SKY[Math.max(0, Math.min(SKY.length - 1, Math.floor(y / roofs * SKY.length - 0.5 + dotAt(x, y))))]!, 255] as [number, number, number, number])
  return picture(width, height, (brush) => {
    brush.drawImage(sky, 0, 0)
    for (let star = 0; star < width * roofs / 210; star++)
      box(brush, ['#5A64A8', '#8E98D0', '#E8E6FF'][Math.floor(scatter(star, 3, 961) * 3)]!, Math.floor(scatter(star, 1, 961) * width), Math.floor(scatter(star, 2, 961) * roofs), 1, 1)
    // The hill, with the dome on it.
    const hill = (x: number) => roofs - Math.round(30 * Math.cos(Math.min(1, Math.abs(x - 14) / (width * 0.42)) * Math.PI / 2))
    for (let x = 0; x < width * 0.5; x++)
      box(brush, '#10183E', x, hill(x), 1, height)
    for (let up = 0; up < 6; up++)
      box(brush, '#0A0F2C', 14 - Math.round(Math.sqrt(36 - up * up)), hill(14) - 5 - up, Math.round(Math.sqrt(36 - up * up)) * 2, 1)
    box(brush, '#0A0F2C', 8, hill(14) - 5, 12, 6)
    if (hasWindow) {
      box(brush, '#FFD98A', 13, hill(14) - 3, 2, 2)
      addLight(brush, paintGlow(8, 7, '#FFC870', 0.5), 14, hill(14) - 2)
    }
    lighthouse(brush, width - 13, roofs, hasLight)
    houses(brush, width, roofs, ground)
    // The pavement, and the light on it.
    box(brush, '#2A2C5C', 0, ground, width, height - ground)
    box(brush, '#3C3E74', 0, ground, width, 1)
    for (let stone = 0; stone < width; stone += 14)
      box(brush, '#20224C', stone + (stone % 28 === 0 ? 4 : 0), ground + 1, 1, height - ground)
  })
}

function lighthouse(brush: Brush, x: number, foot: number, isLit: boolean) {
  for (let row = 0; row < 30; row++) {
    const half = 3 + Math.floor(row / 14)
    box(brush, Math.floor(row / 6) % 2 === 0 ? '#2C2A58' : '#1A1C44', x - half, foot - 26 + row, half * 2, 1)
  }
  box(brush, '#0A0F2C', x - 4, foot - 28, 8, 2)
  box(brush, isLit ? '#FFF3C4' : '#1E2760', x - 2, foot - 32, 4, 4)
  box(brush, '#0A0F2C', x - 3, foot - 34, 6, 2)
  if (isLit)
    addLight(brush, paintGlow(26, 14, '#FFE9AE', 0.6), x, foot - 30)
}

/** A row of them, each a different height, and somebody in most of them. */
function houses(brush: Brush, width: number, roofs: number, ground: number) {
  let x = -5
  for (let house = 0; x < width; house++) {
    const wide = 22 + Math.floor(scatter(house, 1, 971) * 12)
    const top = roofs + 4 + Math.floor(scatter(house, 2, 971) * 12)
    const [wall, roof] = [['#231F4C', '#2B2450', '#1F2450'][house % 3]!, ['#15153A', '#1A1638'][house % 2]!]
    for (let row = 0; row < 9; row++)
      box(brush, roof, x + Math.max(0, 4 - row), top - 9 + row, wide - Math.max(0, 4 - row) * 2, 1)
    box(brush, wall, x, top, wide, ground - top)
    box(brush, roof, x + 4, top - 14, 4, 7)
    for (let row = 0; top + 5 + row * 13 < ground - 8; row++) {
      for (let pane = 0; pane < 2; pane++) {
        const isIn = scatter(house, row * 2 + pane, 972) < 0.66
        box(brush, isIn ? '#F0B860' : '#171A44', x + 4 + pane * (wide - 13), top + 5 + row * 13, 5, 6)
        box(brush, isIn ? '#B9804A' : '#12143A', x + 6 + pane * (wide - 13), top + 5 + row * 13, 1, 6)
      }
    }
    x += wide + 1
  }
}

const FIR = { edge: '#0C1F2E', face: '#1B5148', light: '#2C7560', dark: '#123A3A', tip: '#3F9276' }

/** One lot of branches over the next, wide enough at the bottom of each for the lamps that hang there. */
function paintFir({ width, height, middle, rows }: TreePlan): HTMLCanvasElement {
  return picture(width, height, (brush) => {
    const foot = height - FOOT + 2
    outlined(brush, '#6B4030', middle - 5, foot - 6, 10, 10)
    for (let tier = rows.length - 1; tier >= 0; tier--) {
      const { who, y, apart } = rows[tier]!
      const bottom = y + LAMP.height - 7
      const top = tier === 0 ? y - 8 : rows[tier - 1]!.y + 4
      const [narrow, wide] = [tier === 0 ? 2 : 9, Math.min(width / 2 - 1, who.length * apart / 2 + 3)]
      for (let row = top; row <= bottom; row++) {
        const through = (row - top) / (bottom - top)
        const jag = [0, 2, 1, 3][row % 4]!
        const half = Math.round(narrow + (wide - narrow) * through ** 0.85 - jag)
        box(brush, FIR.edge, middle - half - 1, row, half * 2 + 2, 1)
        box(brush, FIR.face, middle - half, row, half * 2, 1)
        box(brush, FIR.dark, middle + Math.round(half * 0.25), row, Math.round(half * 0.75), 1)
        for (let needle = -half; needle < half; needle += 3) {
          const roll = scatter(needle, row, 981)
          if (roll < 0.3)
            box(brush, roll < 0.06 ? FIR.tip : roll < 0.18 ? FIR.light : FIR.dark, middle + needle, row, 2, 1)
        }
      }
      // The ends of the branches hang down past the bottom of it.
      for (let tip = Math.ceil(-wide) + 2; tip < wide - 2; tip += 5) {
        const long = 2 + Math.floor(scatter(tip, tier, 982) * 4)
        box(brush, FIR.edge, middle + tip - 1, bottom + 1, 4, long)
        box(brush, scatter(tip, tier, 983) < 0.5 ? FIR.face : FIR.dark, middle + tip, bottom, 2, long)
      }
    }
    outlined(brush, CORAL, middle - 15, foot, 30, height - foot)
    box(brush, '#FF9A86', middle - 14, foot + 1, 28, 1)
    box(brush, '#B23F3A', middle - 14, height - 4, 28, 3)
  })
}

export interface TreeShown {
  lamps: Partial<Record<Who, LampLook>>
  picked: Who | null
  top: TopId | null
  /** How far up from where it belongs the thing on the top still is. */
  drop: number
}

export function createTree(plan: TreePlan, beyond: Beyond) {
  const [street, fir] = [paintStreet(plan, beyond), paintFir(plan)]
  const lamps = lampsOf(plan)
  const jars = new Map<string, HTMLCanvasElement>()
  const jar = (who: Who, look: LampLook) => {
    const name = `${who} ${look}`
    const found = jars.get(name) ?? paintLamp(who, look)
    jars.set(name, found)
    return found
  }
  const [glow, glint] = [paintGlow(27, 25, '#FFB75A', 0.42), paintGlow(30, 26, '#FFE08A', 0.5)]
  const topAt = { x: plan.middle, y: plan.rows[0]!.y - 25 }

  /** With things calm every flame is as tall as every other, and stays that way. */
  return (brush: Brush, { lamps: looks, picked, top, drop }: TreeShown, seconds: number, isCalm: boolean) => {
    brush.drawImage(street, 0, 0)
    brush.drawImage(fir, 0, 0)
    if (top) {
      const y = topAt.y - Math.round(drop)
      addLight(brush, glint, topAt.x, y + 12, isCalm ? 0.9 : 0.85 + 0.15 * Math.sin(seconds * 1.3))
      brush.drawImage(paintedTop(top), topAt.x - 12, y)
    }
    lamps.forEach(({ who, x, y }, index) => {
      if (isLit(looks[who]))
        addLight(brush, glow, x + LAMP.width / 2, y + 12, isCalm ? 0.9 : 0.84 + 0.16 * Math.sin(seconds * (1.1 + index % 5 * 0.17) + index))
    })
    for (const { who, x, y } of lamps) {
      if (who === picked)
        corners(brush, x - 2, y - 2)
      brush.drawImage(jar(who, looks[who] ?? 'nobody'), x, y)
    }
  }
}

const tops = new Map<TopId, HTMLCanvasElement>()
function paintedTop(top: TopId): HTMLCanvasElement {
  const found = tops.get(top) ?? paintTop(top)
  tops.set(top, found)
  return found
}

/** Four light corners round the one you are looking at. */
function corners(brush: Brush, x: number, y: number) {
  const [wide, tall] = [LAMP.width + 4, LAMP.height + 4]
  for (const [across, down] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
    for (const [colour, off] of [[PLUM, 1], ['#FFF3C4', 0]] as const) {
      box(brush, colour, x + across * (wide - 6) - off, y + down * (tall - 2) - off, 6 + off * 2, 2 + off * 2)
      box(brush, colour, x + across * (wide - 2) - off, y + down * (tall - 6) - off, 2 + off * 2, 6 + off * 2)
    }
  }
}
