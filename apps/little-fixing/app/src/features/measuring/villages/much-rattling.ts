import type { Thing } from '../how'
import { bands, slab, square } from '@/world/art/mat/blocks'
import { DEEP, STUFF } from '@/world/art/mat/carve'
import { grained, hole } from '@/world/art/mat/holes'
import { hollow, rings, round } from '@/world/art/mat/rounds'
import { inside, outside } from '../how'

const { steel, brass, wood, rubber, ivory, red } = STUFF

/** A rope, end on: three strands, and all of them twisted. */
function strands(across: number, down: number, out: number) {
  const turn = Math.atan2(down, across) / Math.PI * 1.5 + out * 0.9
  return out < 0.96 && Math.abs(turn % 1) < 0.12 ? wood[2] : undefined
}

/** A hoof of iron, with the bolt through the middle of it. */
const bolted = (_across: number, _down: number, out: number) => out < 0.16 ? DEEP : out < 0.34 ? steel[0] : out > 0.76 && out < 0.82 ? steel[3] : undefined

/** What there is to measure in Much Rattling, by the part and then the size. */
export const MUCH_RATTLING: Record<string, Thing> = {
  'cup-rail-caps rail': outside(round(brass, hollow(0.56, brass[3]))),
  'teapot-lid-ring rim': inside(hole({ in: 'round', stuff: red, cut: 'round' })),
  'window-wedges gap': inside(hole({ in: 'plate', stuff: wood, cut: 'slot', fleck: grained })),
  'drum-foot leg': outside(slab(red, bands)),
  'lamp-post-collar post': outside(round(steel, hollow(0.72, steel[3]))),
  'lamp-post-collar neck': outside(slab(steel, bands)),
  'shop-sign-hook bar': outside(square(steel)),
  'shop-sign-hook ring': outside(round(brass, hollow(0.6, brass[3]))),
  'ear-trumpet ear': outside(round(brass, hollow(0.42, brass[3]))),
  'ear-trumpet bell': outside(round(brass, hollow(0.84, brass[3]))),
  'bell-rope-guide rope': outside(round(ivory, strands)),
  'drumstick-tips stick': outside(round(wood, rings)),
  'bell-clapper-collar pivot': outside(round(steel, hollow(0.12, steel[3]))),
  'bell-clapper-collar clapper': outside(round(rubber, hollow(0.14, rubber[0]))),
  'viaduct-pads foot': outside(round(steel, bolted)),
  'viaduct-pads gap': inside(hole({ in: 'plate', stuff: ivory, cut: 'slot' })),
}
