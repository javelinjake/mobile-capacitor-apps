import type { Sprite } from './types'
import { paintMoonOnWater } from '../art/harbour/bits'
import { paintGull } from '../art/harbour/chips'
import { paintFence, paintFenceDown } from '../art/kit/fences'
import { paintLifebelt } from '../art/kit/harbour-things'
import { paintBench, paintBin, paintSignpost, paintStreetLamp, paintTramStop } from '../art/kit/street-things'
import { paintDeckchairs, paintEndBench, paintFishGap, paintLicence, paintPedalo, paintPhotoBoard, paintPost, paintStool, paintStrength, paintString, paintStringLit, paintTub } from '../art/pier/bits'
import { DECK, END, LAMPS, LOOPS, STRINGS } from '../art/pier/layout'
import { paintRock } from '../art/pier/stall'
import { seeThrough, through } from './harbour-helpers'
import { still } from './helpers'
import { takeTurns } from './types'

/** The railings, the lamps, the strings of bulbs, and what is put down in between. */

const rail = (name: string, from: number, to: number, feet: number) => still(name, from, feet, () => paintFence('seafront', to - from), { sheet: `rail-${to - from}` })

const railings: Sprite[] = [
  rail('rail-back', 111, 280, 97),
  rail('rail-back-far', 376, 785, 97),
  rail('rail-front', 119, 784, DECK.bottom + 1),
  rail('rail-end-back', 784, END.right, END.top + 7),
  rail('rail-end-front', 784, END.right, END.bottom + 1),
  still('rail-side-back', 780, END.top + 7, () => paintFenceDown('seafront', END.top + 7 - 81)),
  still('rail-side-front', 780, DECK.bottom + 1, () => paintFenceDown('seafront', DECK.bottom - END.bottom + 16)),
  still('rail-end', END.right - 5, END.bottom + 1.1, () => paintFenceDown('seafront', END.bottom - END.top + 10)),
]

const strings = STRINGS.flatMap(({ from, to, y, sag }, index): Sprite[] => {
  const wide = to - from
  const place = { x: from - 3, feet: y + sag + 10 }
  return [
    still(`string-${index}`, place.x, 98.1, () => paintString(wide, sag), { at: () => ({ x: 0, y: place.feet - 98 }) }),
    { name: `string-lit-${index}`, ...place, isLit: true, looks: look => paintStringLit(wide, sag, Number(look)), now: moment => String(takeTurns(moment, 4, 0.5)) },
    ...[from, to].map((x, end): Sprite => still(`post-${index}-${end}`, x - 4, 98, () => paintPost(98 - y + 4), { sheet: `post-${y}` })),
  ]
})

const loops = LOOPS.flatMap(({ from, to }, index): Sprite[] => [
  still(`loop-${index}`, from - 3, 111, () => paintString(to - from, 11)),
  { name: `loop-lit-${index}`, sheet: `loop-lit-${to - from}`, x: from - 3, feet: 111, isLit: true, looks: look => paintStringLit(to - from, 11, Number(look)), now: moment => String(takeTurns(moment, 4, 0.5)) },
])

function gull(name: string, x: number, feet: number, up: number, late: number): Sprite {
  return {
    name,
    sheet: 'gull',
    x,
    feet,
    looks: { standing: () => paintGull('standing'), looking: () => paintGull('looking') },
    now: ({ now, isCalm }) => ['standing', 'looking', 'looking'][takeTurns({ now: now + late, isCalm }, 3, 1.7)]!,
    at: () => ({ x: 0, y: -up }),
  }
}

export const bits: Sprite[] = [
  ...railings,
  ...strings,
  ...loops,
  ...LAMPS.map(({ name, x, feet }): Sprite => still(name, x, feet, paintStreetLamp, { sheet: 'lamp' })),
  gull('lamp-gull', 2, 112.1, 45, 0),
  gull('bench-gull', 306, 208.1, 15, 1.1),
  gull('end-gull', 836, 219.2, 14, 2.3),
  still('licence', 31, 112, paintLicence),
  still('signpost', 78, 223, () => paintSignpost([{ words: 'Wheel', way: 'right' }, { words: 'Chips', way: 'left' }]), { alpha: seeThrough(5, 7, [11, 12]) }),
  still('tram-stop', 19, 223, () => paintTramStop(), { alpha: seeThrough(1, 3, [11, 12]) }),
  still('rock', 127, 112, paintRock),
  still('tub', 61, 112, paintTub),
  still('stool', 226, 112.1, paintStool),
  still('strength', 78, 112, paintStrength),
  still('bench', 287, 208, () => paintBench()),
  still('bin', 372, 124, () => paintBin()),
  still('photo-board', 576, 112, paintPhotoBoard),
  still('deckchairs', 653, 224, paintDeckchairs),
  {
    name: 'fish-gap',
    x: 715,
    feet: 222,
    layer: 'floor',
    looks: paintFishGap,
    now: (moment) => {
      const time = through(moment, 9)
      return time === null || time < 0.5 ? 'looking' : time < 0.53 ? 'blinking' : time < 0.75 ? 'looking' : 'nobody'
    },
  },
  {
    // Two minutes to the end, and two minutes to be fetched back round the other side.
    name: 'pedalo',
    x: 170,
    feet: 326,
    layer: 'floor',
    looks: look => paintPedalo(Number(look)),
    now: moment => moment.lamps > 0.5 ? null : String(takeTurns(moment, 2, 0.45)),
    at: moment => ({ x: Math.round((through(moment, 120) ?? 0.25) * 880), y: moment.isCalm ? 0 : Math.round(Math.sin(moment.now * 1.4)) }),
  },
  still('lifebelt', 769, 240, paintLifebelt),
  still('end-bench', 847, 176, paintEndBench),
  { name: 'moon', x: 902, feet: 176, layer: 'floor', looks: look => paintMoonOnWater(Number(look)), now: moment => moment.lamps > 0.05 ? String(takeTurns(moment, 2, 0.9)) : null, alpha: ({ lamps }) => lamps },
]
