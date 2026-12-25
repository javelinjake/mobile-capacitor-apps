import type { RoomId } from '@ld/little-fixing-core'
import type { MonthThing } from './things'
import { paintJug } from '../art/months/jug'

/** One thing changes indoors, and it is what is in the jug. In May there is no jug: nobody had thought of it yet. */

/** On something that stands at `feet`, and this far `up` it. */
interface Surface { x: number, feet: number, up: number }

/** A sill is on the wall behind everybody. */
const sill = (x: number, y: number): Surface => ({ x, feet: 1, up: 1 - y })

const JUGS: Partial<Record<RoomId, Surface>> = {
  'bedroom': { x: 8, feet: 127, up: 50 },
  'kitchen': { x: 119, feet: 65, up: 18 },
  'bathroom': sill(36, -14),
  'garage': { x: 174, feet: 143.5, up: 27 },
  'post-office': { x: 90, feet: 64.2, up: 30 },
  'cafe': { x: 130, feet: 19, up: 31 },
  'cottage': sill(51, -22),
  'flats': sill(10, -23),
  'shop': sill(17, -20),
  'chandlery': { x: 116, feet: 64, up: 31 },
  'works': { x: 430, feet: 345.1, up: 24 },
  'dome': { x: 17, feet: 113, up: 35 },
  'lighthouse': { x: 152, feet: 258, up: 21 },
}

export function jugIn(id: RoomId): MonthThing[] {
  const surface = JUGS[id]
  return surface ? [{ sheet: 'month-jug', looks: { jug: paintJug }, on: 'wall', x: surface.x, feet: surface.feet + 0.05, at: () => ({ x: 0, y: -surface.up }) }] : []
}
