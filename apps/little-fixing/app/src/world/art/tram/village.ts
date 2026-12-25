import type { Front } from '../kit/buildings'
import type { Brush } from '../paint'
import { greenhouse, greenhouseLit } from '../allotments/greenhouse'
import { building, buildingLit } from '../kit/buildings'
import { fence, paintFence } from '../kit/fences'
import { cafe, chandlery, cottage, flats, postOffice } from '../kit/fronts'
import { grass } from '../kit/ground'
import { paintBarrel, paintLobsterPot } from '../kit/harbour-things'
import { flowers, paintBush, paintHedge, paintSunflower, paintTree } from '../kit/nature'
import { cobbles, kerb, pavement, roadEdges, tramAlong } from '../kit/roads'
import { oval } from '../kit/shapes'
import { paintBench, paintBicycle, paintPostBox, paintStreetLamp, paintWashingLine, streetLampLit } from '../kit/street-things'
import { paintBeanPole } from '../kit/vegetables'
import { picture } from '../paint'
import { LAP, STREET, TRAM_PICTURE } from './layout'

/** The village as it goes past: the high street, the sea front, the harbour and the allotments, then round again. */

const HIGH = TRAM_PICTURE.height
const FEET = STREET.feet - TRAM_PICTURE.y
const KERB = STREET.kerb - TRAM_PICTURE.y
const ROAD = STREET.road - TRAM_PICTURE.y
const RAILS = STREET.rails - TRAM_PICTURE.y

const ROW: { x: number, front: () => Front, isIn: (window: number) => boolean }[] = [
  { x: 8, front: postOffice, isIn: () => true },
  { x: 104, front: cafe, isIn: () => true },
  { x: 268, front: cottage, isIn: window => window !== 2 },
  { x: 404, front: flats, isIn: window => window % 3 !== 1 },
  { x: 700, front: chandlery, isIn: () => true },
]
const LAMPS = [214, 384, 522, 612, 690, 826]
const GREENHOUSE = { x: 840, y: FEET - 78 }

/** One lap of it, `LAP.village` long. The sky shows wherever nobody has built anything. */
export function paintVillage() {
  return picture(LAP.village, HIGH, (brush) => {
    ground(brush)
    seaFront(brush)
    lane(brush)
    for (const { x, front } of ROW.toReversed())
      building(brush, x, FEET, front())
    greenhouse(brush, GREENHOUSE.x, GREENHOUSE.y)
    small(brush)
    for (const x of LAMPS)
      put(brush, paintStreetLamp(), x, FEET + 6)
  })
}

function put(brush: Brush, what: HTMLCanvasElement, x: number, feet: number) {
  brush.drawImage(what, x, feet - what.height)
}

function ground(brush: Brush) {
  pavement(brush, 0, FEET - 4, LAP.village, KERB - FEET + 4)
  cobbles(brush, 0, ROAD, LAP.village, HIGH - ROAD)
  roadEdges(brush, 0, ROAD, LAP.village, HIGH - ROAD)
  kerb(brush, 0, KERB, LAP.village)
  tramAlong(brush, 0, RAILS, LAP.village)
  grass(brush, 212, FEET - 4, 190, 8)
  grass(brush, 814, FEET - 4, 146, 8)
}

/** Between the flats and the harbour, where there is only a railing and then the sea. */
function seaFront(brush: Brush) {
  fence(brush, 'seafront', 520, FEET, 181)
  put(brush, paintBench(), 562, FEET + 8)
  put(brush, paintBicycle(), 632, FEET + 6)
  put(brush, paintLobsterPot(), 672, FEET + 7)
}

/** Down the side of the cottage: a hedge, a tree and somebody's washing. */
function lane(brush: Brush) {
  put(brush, paintTree(), 224, FEET + 1)
  put(brush, paintHedge(50), 212, FEET + 3)
  put(brush, paintWashingLine(), 346, FEET - 1)
  put(brush, paintFence('picket', 55), 348, FEET + 4)
  flowers(brush, 350, FEET - 2, 50, 8)
}

function small(brush: Brush) {
  put(brush, paintPostBox(), 88, FEET + 6)
  put(brush, paintBarrel('fish'), 812, FEET + 4)
  put(brush, paintBush('pink'), 254, FEET + 5)
  for (const [index, x] of [824, 836].entries())
    put(brush, paintSunflower(index), x, FEET + 4)
  put(brush, paintBeanPole(0), 942, FEET + 3)
}

/** The same lap after dark, down to the pavement: whoever is in, and every lamp. */
export function paintVillageLit() {
  return picture(LAP.village, KERB, (brush) => {
    for (const { x, front, isIn } of ROW)
      buildingLit(brush, x, FEET, front(), isIn)
    greenhouseLit(brush, GREENHOUSE.x, GREENHOUSE.y)
    for (const x of LAMPS) {
      for (const size of [1, 0.66, 0.36])
        oval(brush, 'rgba(255, 226, 150, 0.17)', Math.round(x + 7 - 26 * size), Math.round(FEET - 32 - 22 * size), Math.round(52 * size), Math.round(44 * size))
      oval(brush, 'rgba(255, 226, 150, 0.2)', x - 13, FEET + 1, 40, 11)
      streetLampLit(brush, x, FEET + 6)
    }
  })
}
