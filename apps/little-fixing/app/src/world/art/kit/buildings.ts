import type { Brush } from '../paint'
import type { DoorLook, ShopWindowLook, WindowLook } from './openings'
import type { RoofLook } from './roofs'
import type { SignLook } from './signs'
import type { Finish, WallPaint } from './walls'
import { box, picture, shade } from '../paint'
import { door, doorLit, shopWindow, shopWindowLit, windowLit, windowOn } from './openings'
import { roof } from './roofs'
import { awning, chimney, fascia, hangingSign } from './signs'
import { band, doorstep, drainpipe, plinth, wall, WALLS } from './walls'

/**
 * A building is written down once, as a `Front`, and painted by the same few functions every time. Take one from `fronts.ts`,
 * change what you like (`{ ...cottage(), wall: 'mint' }`), and give the same one to `building` and `buildingLit`. All its
 * places are counted from the top left of the wall, under the roof.
 */
export interface Front {
  /** Across the wall. The roof is 4 more at each side. */
  width: number
  /** From the gutter to the ground. About 36 a floor. */
  height: number
  wall: WallPaint
  finish?: Finish
  foot?: 'stone' | 'dark'
  roof?: RoofLook
  /** Lines between floors. */
  bands?: number[]
  windows?: (WindowLook & { x: number, y: number })[]
  shopWindows?: (ShopWindowLook & { x: number, y: number, width: number })[]
  /** Doors stand on the ground, so they only need an x. A doorway fills one tile: its x is the tile’s left less 2. */
  doors?: (DoorLook & { x: number, hasStep?: boolean })[]
  fascias?: (SignLook & { x: number, y: number, width: number, words: string })[]
  awnings?: { x: number, y: number, width: number, colour?: string, deep?: number }[]
  hanging?: { x: number, y: number, what: Parameters<typeof hangingSign>[3] }[]
  /** How far whatever is on the front stands up above the wall, for a building with no roof: the arcade’s sign. */
  rises?: number
  /** How far along each is. */
  chimneys?: number[]
  pipes?: number[]
  /** Whatever else is on it, from the wall’s top left. */
  more?: (brush: Brush, x: number, y: number) => void
  /** The same after dark. */
  moreLit?: (brush: Brush, x: number, y: number) => void
}

const CHIMNEY_TOP = 9
const roofDeep = ({ roof: look }: Front) => look ? look.deep ?? 28 : 0

/** How big a building’s picture is: the wall and 4 each side, and up to the top of the chimney or the sign. */
export function buildingSize(front: Front): { width: number, height: number } {
  return { width: front.width + 8, height: front.height + Math.max(roofDeep(front) + (front.chimneys?.length ? CHIMNEY_TOP : 0), front.rises ?? 0) }
}

/** The whole building with its shadow, painted on the ground. x is the left of the wall and `feet` where it meets the ground. */
export function building(brush: Brush, x: number, feet: number, front: Front) {
  buildingShade(brush, x, feet, front.width)
  paintFront(brush, x, feet, front)
}

/** Only its shadow, for the ground under one that is a sprite. */
export function buildingShade(brush: Brush, x: number, feet: number, width: number) {
  shade(brush, x - 6, feet - 3, width + 11, 7, 0.3)
}

/** The building as something to walk behind. The picture is `buildingSize(front)`, and starts 4 pixels left of the wall. */
export function paintBuilding(front: Front): HTMLCanvasElement {
  const { width, height } = buildingSize(front)
  return picture(width, height, brush => paintFront(brush, 4, height, front))
}

function paintFront(brush: Brush, x: number, feet: number, front: Front) {
  const { width, height, wall: paint, finish, foot, windows = [], shopWindows = [], doors = [], fascias = [], awnings = [], hanging = [] } = front
  const top = feet - height
  wall(brush, x, top, width, height, paint, finish)
  for (const along of front.bands ?? [])
    band(brush, x + 1, top + along, width - 2, paint)
  if (foot)
    plinth(brush, x + 1, feet - 7, width - 2, foot)
  for (const pipe of front.pipes ?? [])
    drainpipe(brush, x + pipe, top, height - 1)
  for (const look of windows)
    windowOn(brush, x + look.x, top + look.y, { trim: WALLS[paint].trim, ...look })
  for (const { x: along, y, width: wide, ...look } of shopWindows)
    shopWindow(brush, x + along, top + y, wide, look)
  for (const { x: along, hasStep, ...look } of doors) {
    door(brush, x + along, feet - 28 - (hasStep ? 2 : 0), { trim: WALLS[paint].trim, ...look })
    if (hasStep)
      doorstep(brush, x + along - 2, feet - 3, 24)
  }
  front.more?.(brush, x, top)
  for (const { x: along, y, width: wide, words, ...look } of fascias)
    fascia(brush, x + along, top + y, wide, words, look)
  for (const { x: along, y, width: wide, colour, deep } of awnings)
    awning(brush, x + along, top + y, wide, colour, deep)
  for (const { x: along, y, what } of hanging)
    hangingSign(brush, x + along, top + y, what)
  if (front.roof) {
    box(brush, 'rgba(32, 18, 58, 0.2)', x + 1, top, width - 2, 2)
    roof(brush, x - 4, top - roofDeep(front), width + 8, front.roof)
  }
  for (const along of front.chimneys ?? [])
    chimney(brush, x + along, top - roofDeep(front) - CHIMNEY_TOP + 1)
}

/** What shines after dark, for `paintLit`: the same x, feet and front as the building. Give `isIn` to leave some windows dark. An empty shop is dark downstairs. */
export function buildingLit(brush: Brush, x: number, feet: number, front: Front, isIn: (window: number) => boolean = () => true) {
  const top = feet - front.height
  front.windows?.forEach((look, index) => {
    if (isIn(index) && look.state !== 'boarded' && look.state !== 'broken')
      windowLit(brush, x + look.x, top + look.y, look)
  })
  const isEmpty = front.shopWindows?.some(({ state }) => state === 'whitewashed' || state === 'broken')
  for (const { x: along, y, width, ...look } of front.shopWindows ?? []) {
    const over = front.awnings?.find(cloth => cloth.x < along + width && along < cloth.x + cloth.width && cloth.y < y + 8)
    if (!isEmpty)
      shopWindowLit(brush, x + along, top + y, width, look, over ? over.y + (over.deep ?? 14) - y : 0)
  }
  for (const { x: along, isGlazed, state, hasStep } of front.doors ?? []) {
    if (isGlazed && state !== 'open' && !isEmpty)
      doorLit(brush, x + along, feet - 28 - (hasStep ? 2 : 0))
  }
  front.moreLit?.(brush, x, top)
}
