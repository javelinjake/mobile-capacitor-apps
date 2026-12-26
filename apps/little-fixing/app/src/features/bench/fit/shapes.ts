import type { Stuff } from '@/world/art/mat/carve'
import type { Mark } from '@/world/art/mat/rounds'
import { STUFF } from '@/world/art/mat/carve'
import { cross, hollow, rings, slotted } from '@/world/art/mat/rounds'

/** What each new part goes on, or into, seen end on: the same thing you have just had the callipers round. */

export interface Goes {
  /** The new part is round the outside of it, or down the inside. */
  how: 'over' | 'into'
  /** What is already there. */
  stuff: Stuff
  outline: 'round' | 'square' | 'bar' | 'flat'
  mark?: Mark
  /** The new part has teeth round it. */
  isGear?: boolean
}

const { steel, brass, wood, rubber, glass, leaf } = STUFF

const over = (stuff: Stuff, mark?: Mark, outline: Goes['outline'] = 'round'): Goes => ({ how: 'over', stuff, outline, mark })

const GOES: Record<string, Goes> = {
  'hatch-catch': over(steel),
  'crane-switch': over(steel, slotted),
  'fender-plugs': { how: 'into', stuff: rubber, outline: 'round' },
  'tide-clock-hand': over(brass),
  'reel-handle': over(steel, undefined, 'square'),
  'salt-shaker-lid': over(glass, hollow(0.74, glass[3])),
  'queue-post-tops': over(wood, rings),
  'big-wheel-gear': { ...over(steel), isGear: true },
  'hose-joint': over(leaf, hollow(0.62, leaf[3])),
  'water-butt-tap': over(brass, hollow(0.4, brass[3])),
  'seed-drill-wheel': over(steel),
  'ghost-train-jaw': over(brass, hollow(0.3, brass[3])),
  'bench-end-caps': over(steel, hollow(0.72, steel[3])),
  'skylight-catch': over(steel, undefined, 'bar'),
  'canteen-urn-tap': over(brass, cross),
  'telescope-focus-knob': over(steel, undefined, 'flat'),
  'walking-stick-foot': over(wood, rings),
  'lens-gear': { ...over(steel, hollow(0.3, steel[3])), isGear: true },
}

/** A plain steel pin, for a part nobody has drawn yet. */
const PLAIN = over(steel)

export const goesOn = (part: string): Goes => GOES[part] ?? PLAIN
export const isFitDrawn = (part: string): boolean => part in GOES
