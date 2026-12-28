import type { Save } from '@ld/little-fixing-core'
import type { Moment, Place, Sprite } from '../../types'
import { isIn, landsProperly, monthOf, windsItself } from '@ld/little-fixing-core'
import { paintBench, paintStreetLamp, streetLampGlow, streetLampLit } from '../../../art/kit/street-things'
import { picture, scatter } from '../../../art/paint'
import { paintRailcar, paintRailcarLit } from '../../../art/railcar/outside'
import { buildingsLit } from '../../../art/villages/nether-creak/buildings'
import { paintBellPost, paintFerry, paintGangplank, paintOar, paintRope, paintRowing, paintWinder, ROPE } from '../../../art/villages/nether-creak/ferry'
import { paintPondside } from '../../../art/villages/nether-creak/ground'
import { FERRY, FRONTS, POND_PICTURE, STAGES, WHEEL } from '../../../art/villages/nether-creak/layout'
import { PADS, paintWater, WATER_PICTURE } from '../../../art/villages/nether-creak/pond'
import { FROGS_PICTURE, paintBridgeNotice, paintCreakName, paintFlourTub, paintFrogs, paintGate, paintGoose, paintMillstone, paintRoundabout, paintRowingBoat, paintShutter, paintWhirligig, ROUNDABOUT_TURNS } from '../../../art/villages/nether-creak/pond-things'
import { paintFlag, paintPitWall, paintSluice, paintWheel, WHEEL_FRAMES, WHEEL_SIZE } from '../../../art/villages/nether-creak/wheel'
import { turnsWith } from '../../backwards'
import { benchSprite, catSprite } from '../../common'
import { still } from '../../helpers'
import { takeTurns, untilMended } from '../../types'
import { goingBy } from './goes-by'
import { isTurning, sinceMorning, withTheWheel } from './goes-round'

/** Round the mill pond: what stands on both banks, what floats in between, and what goes round. */

const { left: LEFT, top: TOP, width, height } = POND_PICTURE

const WINTER = ['December', 'January', 'February']
const isWinter = ({ day }: Pick<Save, 'day'>) => WINTER.includes(monthOf(day))

/** Never the same number twice, until there is something worth looking at. Then all twelve come up for it. */
function frogs(moment: Moment): string | null {
  if (isWinter(moment.save))
    return null
  if (isTurning(moment.save))
    return 'w'.repeat(PADS.length)
  return PADS.map((_, frog) => scatter(frog, moment.isCalm ? 0 : Math.floor(moment.now / 1.9 + frog * 0.37), 499) < 0.2 ? '0' : '1').join('')
}

/** What is on the water, from the bottom of it up. */
const afloat: Sprite[] = [
  { name: 'water', layer: 'floor', x: WATER_PICTURE.x, feet: WATER_PICTURE.y + 40, at: () => ({ x: 0, y: WATER_PICTURE.height - 40 }), looks: paintWater, now: moment => isTurning(moment.save) ? `going/${takeTurns(moment, 4, 0.35)}` : `still/${takeTurns(moment, 4, 0.9)}` },
  { name: 'frogs', layer: 'floor', x: FROGS_PICTURE.x, feet: FROGS_PICTURE.y + FROGS_PICTURE.height, looks: paintFrogs, now: frogs },
  goingBy,
  { name: 'rope', layer: 'floor', breaksWith: 'ferry-winder', x: ROPE.x, feet: ROPE.y + ROPE.height - 6, at: () => ({ x: 0, y: 6 }), looks: paintRope, now: ({ save }) => isIn('ferry-winder')(save) ? 'tight' : 'slack' },
  {
    name: 'ferry',
    layer: 'floor',
    x: FERRY.home,
    feet: FERRY.feet + 1,
    looks: paintFerry,
    now: ({ ferry }) => ferry ? 'away' : 'tied',
    // Up and down a pixel while there is nothing for it to do.
    at: moment => moment.ferry ? { x: Math.round(moment.ferry.x), y: Math.round(moment.ferry.y) } : { x: 0, y: takeTurns(moment, 2, 1.7) },
  },
  // On top of the ferry and beside whoever has hold of it, for as long as somebody has to.
  {
    name: 'rowing',
    x: FERRY.home - 14,
    feet: FERRY.feet - 7,
    looks: paintRowing,
    now: moment => moment.ferry && !windsItself(moment.save) ? `${[0, 1, 2, 1][takeTurns(moment, 4, 0.29)]}` : null,
    at: ({ ferry }) => ({ x: ferry?.x ?? 0, y: (ferry?.y ?? 0) + 12 }),
  },
  // It has stopped a yard short of the mill's own stage, and there is a way over the last of it.
  still('gangplank', STAGES.mill.left - 25, FERRY.feet - 4, paintGangplank, { layer: 'floor', now: ({ save, ferry }) => ferry && ferry.x >= FERRY.goes - FERRY.short && ferry.y === 0 && !landsProperly(save) ? 'plain' : null }),
]

/** At the back of each landing stage, for coming home by. There is bunting from one to the other in the summer, and lights in December. */
const LAMPS = [{ name: 'lamp-home', x: 219, feet: 177 }, { name: 'lamp-mill', x: 455, feet: 177 }]

const ferrySide: Sprite[] = [
  { name: 'railcar', x: 30, feet: 95, looks: { shut: () => paintRailcar(false), open: () => paintRailcar(true) }, now: ({ you }) => you.x <= 9 && you.y <= 8 ? 'open' : 'shut' },
  still('railcar-lit', 30, 95, paintRailcarLit, { isLit: true }),
  { name: 'name', x: 113, feet: 95.5, looks: { pencil: () => paintCreakName(false), clean: () => paintCreakName(true) }, now: moment => sinceMorning('mill-wheel')(moment) ? 'clean' : 'pencil' },
  {
    name: 'shutter',
    part: 'shutter-dog',
    x: 190,
    feet: FRONTS + 0.2,
    looks: paintShutter,
    now: moment => isIn('shutter-dog')(moment.save) ? 'mended' : ['half', 'shut', 'half', 'half'][takeTurns(moment, 4, 0.6)]!,
    at: () => ({ x: 0, y: -4 }),
  },
  { name: 'bell', part: 'ferry-bell-bracket', x: 175, feet: 176, looks: paintBellPost, now: untilMended('ferry-bell-bracket') },
  { name: 'winder', part: 'ferry-winder', x: 202, feet: 175, looks: paintWinder, now: moment => isIn('ferry-winder')(moment.save) ? `mended/${moment.ferry ? turnsWith('ferry-winder', moment, 4, 0.1) : 0}` : 'broken/0' },
  { name: 'oar', part: 'oar-collar', x: 202, feet: 224, looks: paintOar, now: moment => moment.ferry && !windsItself(moment.save) ? null : untilMended('oar-collar')(moment) },
  benchSprite('nether-creak', 36, 176),
  { name: 'whirligig', breaksWith: 'mill-wheel', x: 123, feet: 223, looks: turn => paintWhirligig(Number(turn.split('/')[1] ?? 0)), now: withTheWheel(4, 0.09, 'still/1') },
  { name: 'boat', x: 31, feet: 240, looks: paintRowingBoat, now: moment => isWinter(moment.save) ? 'winter' : sinceMorning('flag-clips')(moment) ? 'up' : 'over' },
  still('seat', 103, 287, () => paintBench()),
  catSprite(160, 303),
]

const isInAScarf = isIn('loom')
const millSide: Sprite[] = [
  {
    name: 'wheel',
    part: 'mill-wheel-paddles',
    x: WHEEL.x - WHEEL_SIZE / 2,
    feet: FRONTS - 1,
    looks: paintWheel,
    now: moment => !isIn('mill-wheel-paddles')(moment.save) ? 'gaps/0' : isTurning(moment.save) ? `going/${turnsWith('mill-wheel', moment, WHEEL_FRAMES, 0.12)}` : 'still/0',
  },
  still('pit', WHEEL.x - 34, FRONTS + 0.1, paintPitWall),
  { name: 'sluice', part: 'sluice-handle', x: 442, feet: FRONTS + 2, looks: paintSluice, now: ({ save }) => !isIn('sluice-handle')(save) ? 'spoon' : isTurning(save) ? 'open' : 'handle' },
  { name: 'flag', part: 'flag-clips', mark: { x: 520, y: 52 }, x: 508, feet: FRONTS + 0.3, looks: paintFlag, now: moment => isIn('flag-clips')(moment.save) ? `up/${takeTurns(moment, 4, 0.22)}` : 'bare/0' },
  still('millstone', 607, FRONTS + 1, paintMillstone),
  still('tub', 638, 143, paintFlourTub),
  { name: 'roundabout', breaksWith: 'mill-wheel', x: 557, feet: 256, looks: turn => paintRoundabout(Number(turn.split('/')[1] ?? 0)), now: withTheWheel(ROUNDABOUT_TURNS, 0.16, 'still/0') },
  { name: 'goose', x: 490, feet: 256, looks: paintGoose, now: moment => `${['looking', 'looking', 'pecking', 'looking', 'pecking'][takeTurns(moment, 5, 1.1)]}/${isInAScarf(moment.save) ? 'scarf' : ''}` },
]

const wayRound: Sprite[] = [
  ...LAMPS.map(({ name, x, feet }) => still(name, x, feet, paintStreetLamp, { sheet: 'lamp' })),
  { name: 'gate', x: 461, feet: 336, looks: { shut: () => paintGate(false), propped: () => paintGate(true) }, now: moment => sinceMorning('flag-clips')(moment) ? 'propped' : 'shut' },
  still('notice', 283, 319, paintBridgeNotice),
]

export const pond: Place = {
  paint: paintPondside,
  picture: { x: -LEFT, y: -TOP, width, height },
  bounds: { x: -56, y: -126, width: 784, height: 566 },
  sprites: [...afloat, ...ferrySide, ...millSide, ...wayRound],
  glows: [
    { x: 184 + LEFT, y: 108 + TOP, reach: { x: 74, y: 40 } },
    { x: 211 + LEFT, y: 78 + TOP, reach: { x: 50, y: 34 } },
    { x: 86 + LEFT, y: 104 + TOP, reach: { x: 60, y: 34 } },
    ...LAMPS.map(({ x, feet }) => streetLampGlow(x + LEFT, feet + TOP)),
    { x: 608 + LEFT, y: 84 + TOP, reach: { x: 72, y: 48 } },
    { x: 558 + LEFT, y: 20 + TOP, reach: { x: 90, y: 50 } },
  ],
  paintLit: () => picture(width, height, (brush) => {
    brush.translate(LEFT, TOP)
    buildingsLit(brush)
    LAMPS.forEach(({ x, feet }) => streetLampLit(brush, x, feet))
  }),
}
