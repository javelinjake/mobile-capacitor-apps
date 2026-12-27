import type { Thing } from '../how'
import { bands, slab } from '@/world/art/mat/blocks'
import { STUFF } from '@/world/art/mat/carve'
import { grained, hole } from '@/world/art/mat/holes'
import { hollow, rings, round, strands } from '@/world/art/mat/rounds'
import { inside, outside } from '../how'

const { steel, brass, wood, rubber, ivory, blue } = STUFF

/** What there is to measure in Great Wobbling, by the part and then the size. */
export const GREAT_WOBBLING: Record<string, Thing> = {
  'table-feet leg': outside(round(wood, rings)),
  'coat-hooks peg hole': inside(hole({ in: 'plate', stuff: wood, cut: 'round', fleck: grained })),
  'coat-hooks loop': outside(round(ivory, strands)),
  'ski-lift-gate pedal': outside(slab(steel, bands)),
  'ski-lift-gate post': outside(round(steel, hollow(0.7, steel[3]))),
  'handrail-joints rail': outside(round(wood, rings)),
  'snow-shovel-edge blade': outside(slab(blue)),
  'snow-shovel-edge slot': inside(hole({ in: 'plate', stuff: blue, cut: 'slot' })),
  'cocoa-tap pipe': outside(round(brass, hollow(0.5, brass[3]))),
  'telescope-clamp telescope': outside(round(brass, hollow(0.7, blue[3]))),
  'telescope-clamp post': outside(round(steel)),
  'cable-car-strap rail': outside(round(steel, hollow(0.6, steel[3]))),
  'picnic-box-latch strip': outside(slab(rubber)),
  'stilt-braces stilt': outside(slab(wood, bands)),
  'stilt-braces gap': inside(hole({ in: 'plate', stuff: wood, cut: 'slot', fleck: grained })),
  'cable-car drum': outside(round(wood, hollow(0.16, wood[3]))),
  'cable-car rope': outside(round(steel, strands)),
}
