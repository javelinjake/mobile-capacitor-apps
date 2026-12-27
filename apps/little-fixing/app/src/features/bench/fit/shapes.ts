import type { Stuff } from '@/world/art/mat/carve'
import type { Mark } from '@/world/art/mat/rounds'
import { STUFF } from '@/world/art/mat/carve'
import { cross, hollow, rings, slotted, strands } from '@/world/art/mat/rounds'

/** What each new part goes on, or into, seen end on: the same thing you have just had the callipers round. Every part with a `fit` has a line here. */

export interface Goes {
  /** The new part is round the outside of it, or down the inside. */
  how: 'over' | 'into'
  /** What is already there. */
  stuff: Stuff
  /** A gap is what is between two things side by side: a window and its frame. */
  outline: 'round' | 'square' | 'bar' | 'flat' | 'gap'
  mark?: Mark
  /** The new part has teeth round it. */
  isGear?: boolean
}

const { steel, brass, wood, rubber, glass, leaf, ivory, blue } = STUFF

const over = (stuff: Stuff, mark?: Mark, outline: Goes['outline'] = 'round'): Goes => ({ how: 'over', stuff, outline, mark })
const into = (stuff: Stuff, outline: Goes['outline'] = 'round'): Goes => ({ how: 'into', stuff, outline })

const GOES: Record<string, Goes> = {
  'hatch-catch': over(steel),
  'crane-switch': over(steel, slotted),
  'fender-plugs': into(rubber),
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

  // Side quests.
  'bottle-stopper': into(glass),
  'marrow-callipers': over(steel, undefined, 'bar'),
  'book-rings': into(ivory),
  'watch-buckle': over(brass),

  // Your house.
  'door-stop': into(wood, 'gap'),
  'bath-plug': into(steel),

  // The Other Light.
  'chart-clips': into(wood, 'gap'),
  'pump-flap': over(steel),

  // Letters from away.
  'tap-handle': over(brass, cross),
  'flask-cap': over(glass, hollow(0.74, glass[3])),
  'toffee-gear': { ...over(steel), isGear: true },
  'stilt-feet': over(wood, rings),
  'signpost-caps': over(wood, rings),
  'globe-ring': over(brass),
  'drum-feet': over(steel, hollow(0.6, steel[3])),

  // Much Rattling.
  'cup-rail-caps': over(brass, hollow(0.56, brass[3])),
  'teapot-lid-ring': into(blue),
  'window-wedges': into(wood, 'gap'),
  'lamp-post-collar': over(steel, hollow(0.72, steel[3])),
  'bell-rope-guide': over(ivory, strands),
  'drumstick-tips': over(wood, rings),
  'bell-clapper-collar': over(steel, hollow(0.12, steel[3])),

  // Nether Creak.
  'oar-collar': over(wood, rings),
  'mill-wheel': { ...over(steel, hollow(0.2, steel[3])), isGear: true },

  // Great Wobbling.
  'cocoa-tap': over(brass, hollow(0.5, brass[3])),
  'cable-car': { ...over(steel, hollow(0.14, steel[3])), isGear: true },
}

/** A plain steel pin, for a part nobody has drawn yet. */
const PLAIN = over(steel)

export const goesOn = (part: string): Goes => GOES[part] ?? PLAIN
export const isFitDrawn = (part: string): boolean => part in GOES
