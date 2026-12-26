import type { Part } from '@ld/little-fixing-core'
import type { Shape } from '@/world/art/mat/carve'
import { bands, fang, finger, grain, jaw, lip, pages, postcard, seam, shine, slab, speckled, square, stitches, teeth, thread, tooth } from '@/world/art/mat/blocks'
import { STUFF } from '@/world/art/mat/carve'
import { frames, grained, hole, hook, screws, starry } from '@/world/art/mat/holes'
import { arm, bumper, hand, letter, letterSlot, marrow, marrowEnd, plank, roller, runner, shelf, slotIn } from '@/world/art/mat/longs'
import { cross, flatted, gripped, hollow, rings, round, slotted, snapped, toothed, tyred, wires } from '@/world/art/mat/rounds'

/** How something is measured: closing the jaws on it, opening them inside it, or running a tape along it. */
export type How = 'outside' | 'inside' | 'tape'

/** The most millimetres a pair of callipers will open to. */
export const JAWS_OPEN_TO = 150

export type Size = Part['sizes'][number]

export interface Thing {
  how: How
  shape: Shape
  /** Where a tape goes: along the top of something flat, or across the middle of something round. */
  along: 'top' | 'middle'
}

const { steel, brass, wood, rubber, glass, red, ivory, leaf, blue, night } = STUFF

const outside = (shape: Shape): Thing => ({ how: 'outside', shape, along: 'middle' })
const inside = (shape: Shape): Thing => ({ how: 'inside', shape, along: 'middle' })
const lying = (shape: Shape): Thing => ({ how: 'tape', shape, along: 'top' })

const pin = outside(round(steel))
const gearHole = inside(hole({ in: 'round', stuff: brass, cut: 'round', mark: toothed(14, 0) }))

/** What each size in `village.json` looks like, by its name. */
const THINGS: Record<string, Thing> = {
  // Holes and gaps, from the inside.
  'square hole': inside(hole({ in: 'plate', stuff: wood, cut: 'square', fleck: grained })),
  'foot recess': inside(hole({ in: 'plate', stuff: wood, cut: 'round', fleck: grained })),
  'peg hole': inside(hole({ in: 'plate', stuff: wood, cut: 'round', fleck: grained })),
  'hook hole': inside(hole({ in: 'plate', stuff: wood, cut: 'round', fleck: grained })),
  'screw hole': inside(hole({ in: 'plate', stuff: ivory, cut: 'round' })),
  'pin hole': inside(hole({ in: 'plate', stuff: night, cut: 'round', fleck: starry })),
  'rope hole': inside(hole({ in: 'round', stuff: red, cut: 'round' })),
  'sleeve': inside(hole({ in: 'round', stuff: blue, cut: 'round' })),
  'bore': gearHole,
  'slot': inside(hole({ in: 'round', stuff: brass, cut: 'slot' })),
  'slot height': inside(hole({ in: 'plate', stuff: red, cut: 'slot' })),
  'screw spacing': inside(screws),
  'hook': inside(hook),
  'neck': inside(hole({ in: 'round', stuff: leaf, cut: 'round' })),

  // Round things, end on.
  'rail': outside(round(steel, hollow(0.6, steel[3]))),
  'shower hose': outside(round(steel, hollow(0.5, steel[2]))),
  'shaft': outside(flatted(brass, 'top')),
  'flat side': outside(flatted(brass, 'side')),
  'axle': pin,
  'pin': pin,
  'knuckle pin': pin,
  'pivot': pin,
  'hinge': outside(round(brass, hollow(0.3, brass[3]))),
  'spindle': outside(round(brass)),
  'stem': outside(round(brass, slotted)),
  'stalk': outside(round(steel, slotted)),
  'valve stem': outside(round(brass, cross)),
  'boss': outside(round(rubber, hollow(0.3, rubber[0]))),
  'clapper': outside(round(brass, hollow(0.14, brass[3]))),
  'cable': outside(round(rubber, wires)),
  'hose': outside(round(leaf, hollow(0.62, leaf[3]))),
  'spout': outside(round(brass, hollow(0.6, brass[3]))),
  'barrel': outside(round(steel, hollow(0.4, steel[3]))),
  'tube': outside(round(steel, hollow(0.72, steel[3]))),
  'rim': outside(round(glass, hollow(0.74, glass[3]))),
  'ring': outside(round(red, hollow(0.66, red[3]))),
  'pole': outside(round(steel, hollow(0.78, steel[3]))),
  'post': outside(round(wood, rings)),
  'stick': outside(round(wood, rings)),
  'foot': outside(round(rubber, hollow(0.2, rubber[0]))),
  'grip': outside(round(wood, gripped)),
  'wheel': outside(round(brass, tyred(rubber))),
  'outside': outside(round(brass, toothed(20))),
  'across': outside(round(brass, snapped, 0.64)),
  'front to back': outside(round(brass, snapped, 1.55)),

  // Things with two straight sides.
  'square shaft': outside(square(steel)),
  'square': outside(square(steel)),
  'screw': outside(thread(steel)),
  'bolt': outside(thread(steel)),
  'thread': outside(thread(brass)),
  'tap thread': outside(thread(brass)),
  'glass edge': outside(slab(glass, shine)),
  'frame': outside(slab(wood, grain)),
  'lip': outside(lip(steel)),
  'bar': outside(slab(steel, bands)),
  'clip': outside(slab(steel, bands)),
  'flange': outside(slab(steel, bands)),
  'lever': outside(slab(red, bands)),
  'key': outside(slab(ivory, seam)),
  'height': outside(slab(glass, shine)),
  'teeth': outside(teeth(brass)),
  'tooth': outside(tooth(brass)),
  'finger': outside(finger),
  'jaw width': outside(jaw),
  'strap': outside(slab(rubber, stitches)),
  'bundle': outside(slab(ivory, pages)),

  // Long things, on their sides.
  'slot width': { ...lying(letterSlot), along: 'middle' },
  'letter height': lying(letter),
  'hand length': lying(hand),
  'length': lying(hand),
  'width': lying(marrow),
  'depth': outside(round(marrowEnd.stuff, marrowEnd.mark)),
  'shelf': lying(shelf),
  'corner': lying(bumper),
  'arm': lying(arm),
}

/** The same word for something else. */
const EXCEPT: Record<string, Thing> = {
  'marrow-cradle rail': outside(slab(wood, grain)),
  'hive-spacers frame': inside(frames),
  'hive-roof-catch lip': outside(lip(wood)),
  'crane-switch slot': inside(hole({ in: 'round', stuff: steel, cut: 'slot' })),
  'guards-whistle slot': inside(hole({ in: 'plate', stuff: steel, cut: 'slot' })),
  'fender-plugs tube': inside(hole({ in: 'round', stuff: rubber, cut: 'round' })),
  'dodgem-corner depth': outside(slab(red, bands)),
  'belt-roller length': lying(roller),
  'belt-roller bore': inside(hole({ in: 'round', stuff: blue, cut: 'round' })),
  'ghost-train-jaw tooth': outside(fang),
  'telescope-focus-knob shaft': outside(flatted(steel, 'top')),
  'telescope-focus-knob flat side': outside(flatted(steel, 'side')),
  // As tall as a train ticket is long, on a photograph.
  'platform-letters letter height': outside(letter),
  'table-foot foot': outside(round(wood, rings)),
  'chess-knight across': outside(square(ivory)),
  'shelf-brackets shelf': lying(plank),
  'owl-box-front width': lying(plank),
  'marrow-callipers jaw width': outside(round(marrowEnd.stuff, marrowEnd.mark)),
  'organ-card slot width': { ...lying(slotIn(wood)), along: 'middle' },
  'second-ghost height': inside(hole({ in: 'plate', stuff: night, cut: 'square', fleck: starry })),
  'postcard-rack width': outside(slab(ivory, postcard)),
  'sledge-runner length': lying(runner),
  'step-grips depth': outside(slab(steel, speckled)),
  'book-rings ring': outside(slab(ivory, pages)),
}

/** A plain block, for a size nobody has drawn yet. */
const PLAIN = outside(slab(steel))

export const isDrawn = (part: string, { name }: Size): boolean => `${part} ${name}` in EXCEPT || name in THINGS

/** What is on the bench, and how to measure it. Anything the callipers will not open to gets the tape. */
export function thingFor(part: string, size: Size): Thing {
  const thing = EXCEPT[`${part} ${size.name}`] ?? THINGS[size.name] ?? PLAIN
  return size.mm > JAWS_OPEN_TO ? { ...thing, how: 'tape' } : thing
}
