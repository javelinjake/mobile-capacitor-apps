import type { Thing } from '../how'
import { bands, slab, square, teeth } from '@/world/art/mat/blocks'
import { DEEP, STUFF } from '@/world/art/mat/carve'
import { grained, hole } from '@/world/art/mat/holes'
import { hollow, rings, round, strands, toothed } from '@/world/art/mat/rounds'
import { inside, outside } from '../how'

const { steel, brass, wood, rubber, ivory } = STUFF

/** A drum with rope on it, wound round and round. */
const wound = (_across: number, _down: number, out: number) => out < 0.2 ? DEEP : out > 0.3 && out < 0.92 && Math.floor(out * 14) % 2 === 0 ? ivory[2] : undefined

/** What there is to measure in Nether Creak, by the part and then the size. */
export const NETHER_CREAK: Record<string, Thing> = {
  'sluice-handle spindle': outside(square(steel)),
  'ferry-bell-bracket post': outside(slab(wood, bands)),
  'ferry-bell-bracket bell': inside(hole({ in: 'round', stuff: brass, cut: 'round' })),
  'bobbin-ends rod': outside(round(wood, rings)),
  'butter-churn lid': outside(round(wood, hollow(0.18, wood[3]))),
  'butter-churn crank': outside(round(steel, hollow(0.14, steel[3]))),
  'oar-collar oar': outside(round(wood, rings)),
  'shutter-dog pin': outside(round(steel)),
  'ferry-winder drum': outside(round(wood, wound)),
  'ferry-winder rope': outside(round(ivory, strands)),
  'loom reed': outside(teeth(steel)),
  'loom pedal': outside(slab(wood)),
  'flag-clips line': outside(round(ivory, strands)),
  'mill-wheel-paddles rim': outside(slab(wood, bands)),
  'mill-wheel-paddles slot': inside(hole({ in: 'plate', stuff: wood, cut: 'slot', fleck: grained })),
  'mill-wheel axle': outside(round(steel, hollow(0.12, steel[3]))),
  'mill-wheel wheel': outside(round(rubber, toothed(20))),
}
