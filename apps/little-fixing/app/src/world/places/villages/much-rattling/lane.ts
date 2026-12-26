import type { Save } from '@ld/little-fixing-core'
import type { Moment, Place, Sprite } from '../../types'
import { isRattling, isTrainOver, openPitch, stallsDownTheLine } from '@ld/little-fixing-core'
import { paintSheep } from '../../../art/hill/sheep'
import { paintBench, streetLampGlow } from '../../../art/kit/street-things'
import { water } from '../../../art/kit/water'
import { picture } from '../../../art/paint'
import { paintRailcar, paintRailcarLit } from '../../../art/railcar/outside'
import { buildingsLit, paintTower } from '../../../art/villages/much-rattling/buildings'
import { paintLane, paintPlanks } from '../../../art/villages/much-rattling/ground'
import { paintDrum, paintDrumsticks, paintDuck, paintGnome, paintHandcart, paintLampGlass, paintLaneTable, paintMilk, paintName, paintNoddingLamp, paintNotices, paintRings, paintSocks, paintTeapotSign, paintTowerHand, paintWindowBox } from '../../../art/villages/much-rattling/lane-things'
import { BROOK, CLOCK, FRONTS, GOOD_LAMP, LAMP_POST, LANE_PICTURE, PIERS, POND, TOWER, VIADUCT } from '../../../art/villages/much-rattling/layout'
import { paintFoot, paintTrainOver } from '../../../art/villages/much-rattling/viaduct'
import { benchSprite, catSprite } from '../../common'
import { isIn, still } from '../../harbour-helpers'
import { onShow } from '../../pier-stall'
import { takeTurns, untilMended } from '../../types'
import { hasPads, rattles, trainBelow, trainOverAt } from './trains'

/** The lane. Everything in it is loose, and then a train goes over. */

const { left: LEFT, top: TOP, width, height } = LANE_PICTURE

/** Overhead and at the back. The tower comes after the train, because it stands in front of it. */
const high: Sprite[] = [
  { name: 'train-over', layer: 'floor', x: 0, feet: VIADUCT.rails + 4, looks: frame => paintTrainOver(Number(frame)), now: moment => trainOverAt(moment) === null ? null : String(takeTurns(moment, 2, 0.08)), at: moment => ({ x: trainOverAt(moment) ?? 0, y: 0 }) },
  still('tower', TOWER.x - 6, FRONTS, paintTower, { layer: 'floor' }),
]

const turn = (share: (save: Save) => number, isHour: boolean) => ({ looks: (look: string) => paintTowerHand(CLOCK.size, Number(look) / 24, isHour), now: ({ save }: Pick<Moment, 'save'>) => String(share(save)) })
const hands: Sprite[] = [
  { name: 'hour-hand', x: CLOCK.x, feet: FRONTS + 0.2, at: () => ({ x: 0, y: CLOCK.y + CLOCK.size - FRONTS }), ...turn(({ minute }) => Math.floor(minute % 720 / 30), true) },
  { name: 'minute-hand', x: CLOCK.x, feet: FRONTS + 0.3, at: () => ({ x: 0, y: CLOCK.y + CLOCK.size - FRONTS }), ...turn(({ minute }) => Math.floor(minute % 60 / 5) * 2, false) },
]

const fronts: Sprite[] = [
  { name: 'railcar', x: 30, feet: 95, looks: { shut: () => paintRailcar(false), open: () => paintRailcar(true) }, now: ({ you }) => you.x <= 9 && you.y <= 8 ? 'open' : 'shut' },
  still('railcar-lit', 30, 95, paintRailcarLit, { isLit: true }),
  still('name', 127, 95, paintName, { at: rattles(1) }),
  still('notices', 172, 95.5, paintNotices, { at: rattles(2) }),
  { name: 'milk', x: 202, feet: 103, looks: { socks: () => paintMilk(true), bare: () => paintMilk(false) }, now: ({ save }) => hasPads(save) ? 'bare' : 'socks', at: rattles(3) },
  still('window-box', 260, 96.1, paintWindowBox, { at: moment => ({ x: rattles(4)(moment).x, y: -7 }) }),
  {
    name: 'sign',
    part: 'shop-sign-hook',
    x: 287,
    feet: 96.2,
    looks: paintTeapotSign,
    now: (moment) => {
      const look = untilMended('shop-sign-hook')(moment)
      return look === 'broken' && takeTurns(moment, 5, 0.3) === 4 ? 'drip' : look
    },
    at: moment => ({ x: rattles(5)(moment).x, y: -2 }),
  },
  ...hands,
  ...hands.map((hand): Sprite => ({ ...hand, name: `${hand.name}-lit`, sheet: hand.name, isLit: true })),
  { name: 'drumsticks', part: 'drumstick-tips', x: 318, feet: 110, looks: { broken: () => paintDrumsticks(false), mended: () => paintDrumsticks(true) }, now: untilMended('drumstick-tips'), at: rattles(6) },
  {
    name: 'drum',
    part: 'drum-foot',
    x: 334,
    feet: 111,
    looks: paintDrum,
    now: moment => isIn('drum-foot')(moment.save) ? 'mended' : 'broken',
    // A bit further along the step each time, and she puts it back.
    at: moment => rattles(7, save => !isIn('drum-foot')(save))(moment),
  },
  benchSprite('much-rattling', 468, 97),
  { name: 'foot', part: 'viaduct-pads', x: PIERS.foot - 6, feet: 98, looks: paintFoot, now: moment => !hasPads(moment.save) ? 'broken' : isTrainOver(moment.save) && !moment.isCalm && takeTurns(moment, 2, 0.3) === 1 ? 'squashed' : 'mended' },
]

/** Yours, once it has been given to you: open on the day, and with a card out for the rest of the week. */
const HERE = 'much-rattling'
const table = (save: Save) => !stallsDownTheLine(save).some(({ area }) => area === HERE) ? null : openPitch(save)?.area === HERE ? ['open', ...onShow(save)].join('/') : 'shut'
const NODS = ['up', 'up', 'down', 'up', 'up', 'up', 'down', 'down']

const road: Sprite[] = [
  {
    name: 'lamp-post',
    part: 'lamp-post-collar',
    x: LAMP_POST.x - 5,
    feet: LAMP_POST.feet,
    looks: paintNoddingLamp,
    now: moment => isIn('lamp-post-collar')(moment.save) ? 'mended' : NODS[takeTurns(moment, isRattling(moment.save) ? 4 : NODS.length, isRattling(moment.save) ? 0.12 : 0.5)]!,
  },
  { name: 'lamp-glass', breaksWith: 'lamp-post-collar', isLit: true, x: LAMP_POST.x - 5, feet: LAMP_POST.feet, looks: paintLampGlass, now: moment => isIn('lamp-post-collar')(moment.save) ? 'mended' : NODS[takeTurns(moment, NODS.length, 0.5)]! },
  still('good-lamp', GOOD_LAMP.x - 5, GOOD_LAMP.feet, () => paintNoddingLamp('straight')),
  still('good-lamp-glass', GOOD_LAMP.x - 5, GOOD_LAMP.feet, () => paintLampGlass('mended'), { isLit: true }),
  { name: 'handcart', x: 572, feet: 160, looks: { book: () => paintHandcart(true), plain: () => paintHandcart(false) }, now: ({ save }) => hasPads(save) ? 'plain' : 'book', at: rattles(8) },
  {
    name: 'table',
    x: 220,
    feet: 160,
    looks: (look) => {
      const [state, ...goods] = look.split('/')
      return paintLaneTable(state === 'open', goods)
    },
    now: ({ save }) => table(save),
  },
]

const POND_TURN = 9
/** Up and down on the hour. Once it is flat she goes round, slowly, looking for the bumps. */
const duck: Sprite = {
  name: 'duck',
  x: POND.x + 40,
  feet: POND.y + 32,
  looks: paintDuck,
  now: moment => String(takeTurns(moment, 2, 0.5)),
  at: (moment) => {
    const { now, save, isCalm } = moment
    if (isCalm)
      return { x: 0, y: 0 }
    if (!hasPads(save))
      return isRattling(save) ? { x: 0, y: -Math.floor(now * 7) % 4 } : { x: 0, y: Math.floor(now / 1.3) % 2 }
    return { x: Math.round(Math.sin(now / POND_TURN * Math.PI * 2) * 26), y: Math.round(Math.cos(now / POND_TURN * Math.PI * 2) * 9) }
  },
}

const down: Sprite[] = [
  { name: 'brook', layer: 'floor', x: -LEFT, feet: BROOK.bottom - 5, looks: frame => picture(width, 22, brush => water(brush, 0, 0, width, 22, Number(frame))), now: moment => String(takeTurns(moment, 2, 0.7)) },
  still('planks', BROOK.planks - 2, BROOK.bottom + 5, paintPlanks, { layer: 'floor' }),
  { name: 'gnome', x: 66, feet: 239, looks: { away: () => paintGnome(false), here: () => paintGnome(true) }, now: ({ save }) => hasPads(save) ? 'here' : 'away', at: rattles(9) },
  { name: 'socks', x: 191, feet: 239, looks: paintSocks, now: moment => `${hasPads(moment.save) ? 1 : 5}/${takeTurns(moment, 2, isRattling(moment.save) ? 0.1 : 0.8)}` },
  { name: 'rings', layer: 'floor', x: POND.x, feet: POND.y + POND.height, looks: paintRings, now: moment => isRattling(moment.save) && !moment.isCalm ? String(takeTurns(moment, 3, 0.16)) : null },
  duck,
  still('seat', 359, 336, () => paintBench()),
  { name: 'sheep', x: 146, feet: 351, looks: { looking: () => paintSheep('looking'), chewing: () => paintSheep('chewing'), blinking: () => paintSheep('blinking') }, now: moment => isTrainOver(moment.save) ? 'looking' : (['chewing', 'looking', 'chewing', 'blinking'] as const)[takeTurns(moment, 4, 0.6)]! },
  catSprite(448, 336),
]

const lamp = streetLampGlow(LAMP_POST.x + LEFT, LAMP_POST.feet + TOP)

export const lane: Place = {
  paint: paintLane,
  picture: { x: -LEFT, y: -TOP, width, height },
  bounds: { x: -56, y: -152, width: 752, height: 560 },
  shakes: isRattling,
  sprites: [...high, ...trainBelow('train', moment => trainOverAt(moment)), ...fronts, ...road, ...down],
  glows: [
    lamp,
    streetLampGlow(GOOD_LAMP.x + LEFT, GOOD_LAMP.feet + TOP),
    { x: 250 + LEFT, y: 104 + TOP, reach: { x: 84, y: 40 } },
    { x: CLOCK.x + 17 + LEFT, y: CLOCK.y + 17 + TOP, reach: { x: 40, y: 34 } },
    { x: 392 + LEFT, y: 106 + TOP, reach: { x: 40, y: 26 } },
    { x: 86 + LEFT, y: 104 + TOP, reach: { x: 60, y: 34 } },
  ],
  paintLit: () => picture(width, height, (brush) => {
    brush.translate(LEFT, TOP)
    buildingsLit(brush)
  }),
}
