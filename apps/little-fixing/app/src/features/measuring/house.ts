import type { Thing } from './how'
import { grain, slab, speckled, teeth } from '@/world/art/mat/blocks'
import { STUFF } from '@/world/art/mat/carve'
import { grained, hole } from '@/world/art/mat/holes'
import { flap, halfShade } from '@/world/art/mat/house'
import { hollow, rings, round } from '@/world/art/mat/rounds'
import { inside, lying, outside } from './how'

const { steel, brass, wood, ivory, night } = STUFF

/** What there is to measure in your own house, by the part and then the size. */
export const HOUSE_THINGS: Record<string, Thing> = {
  'kettle-lid-knob lid hole': inside(hole({ in: 'round', stuff: brass, cut: 'round' })),
  'curtain-rail-end rail': outside(round(wood, rings)),
  'door-stop gap': inside(hole({ in: 'plate', stuff: wood, cut: 'slot', fleck: grained })),
  'window-box-brackets ledge': outside(slab(ivory, speckled)),
  'window-box-brackets box depth': outside(slab(wood, grain)),
  'bath-plug plughole': inside(hole({ in: 'round', stuff: steel, cut: 'round' })),
  'cat-flap-hinge pin': outside(round(steel, hollow(0.2, steel[2]))),
  'cat-flap-hinge flap': outside(flap),
  'clothes-airer peg': outside(round(night, hollow(0.24, night[1]))),
  'clothes-airer teeth': outside(teeth(brass)),
  'landing-lamp shade height': lying(halfShade),
}
