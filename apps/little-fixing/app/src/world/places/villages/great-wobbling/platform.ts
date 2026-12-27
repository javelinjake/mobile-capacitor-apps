import type { Moment, Place, Sprite } from '../../types'
import { hasStrap, isStandingStill, weatherOn } from '@ld/little-fixing-core'
import { picture } from '../../../art/paint'
import { paintRailcar, paintRailcarLit } from '../../../art/railcar/outside'
import { KERB, paintBridgeRail, paintBridgeRope, paintBridgeRule, paintBubble, paintGoat, paintKerb, paintLantern, paintLanternLit, paintLevelSign, paintMenu, paintPea, paintPeaTable, paintShovel, paintTelescope, paintTippedTub, paintWindsock, paintWobblingName, paintWobblyTable } from '../../../art/villages/great-wobbling/deck-things'
import { paintPlatform, paintPlatformLit } from '../../../art/villages/great-wobbling/ground'
import { CAR, DOCK, LEVEL, PLATFORM_PICTURE, TROLLEY } from '../../../art/villages/great-wobbling/layout'
import { paintBraces, paintCarBack, paintCarFront, paintCocoa, paintStilts, paintStrapHook, paintTrolley, paintWinch, STILTS, TIPS } from '../../../art/villages/great-wobbling/machinery'
import { lowCloud } from '../../../art/villages/great-wobbling/mountain'
import { turnsWith } from '../../backwards'
import { benchSprite, catSprite } from '../../common'
import { isInBy, still } from '../../helpers'
import { takeTurns, untilMended } from '../../types'
import { sinceMorning } from '../nether-creak/goes-round'
import { hangsAt, slides, tipOf } from './leans'

/** The three decks. Whatever is not screwed down goes to whichever side you are on, and so does your workbench. */

const { left: LEFT, top: TOP, width, height } = PLATFORM_PICTURE

/** The village is level, and going to stay so. */
const isStill = ({ save }: Pick<Moment, 'save'>) => isStandingStill(save)

/** Four clouds under the village, in no hurry, and one that has got caught on the mountain. */
const clouds: Sprite[] = [[-60, 372, true, 3], [180, 398, false, 2], [420, 382, true, 3.4], [640, 404, false, 2.4], [330, -150, false, 1.2]].map(([x, feet, isBig, speed], index): Sprite => ({
  name: `cloud-${index}`,
  layer: 'floor',
  x: x as number,
  feet: feet as number,
  looks: { plain: () => picture(isBig ? 98 : 62, isBig ? 34 : 24, brush => lowCloud(brush, 0, 0, isBig as boolean)) },
  // Across the whole of the valley, and in again at the other side.
  at: ({ now, isCalm }) => ({ x: isCalm ? 0 : Math.round(((x as number) + now * (speed as number) + LEFT + 100) % (width + 100) - (x as number) - LEFT - 100), y: 0 }),
}))

const under: Sprite[] = [
  ...clouds,
  { name: 'stilts', layer: 'floor', x: STILTS.x, feet: STILTS.top + STILTS.height, looks: paintStilts, now: hangsAt },
  { name: 'braces', part: 'stilt-braces', x: 393, feet: 324, looks: { broken: () => paintBraces(false), mended: () => paintBraces(true) }, now: untilMended('stilt-braces'), at: slides(1.4) },
]

const LANTERNS = [{ x: 262, feet: 71 }, { x: 416, feet: 71 }, { x: 206, feet: 80 }, { x: 553, feet: 42 }, { x: 621, feet: 42 }]

const across: Sprite[] = [
  still('kerb', KERB.x, 257, paintKerb),
  ...[208, 448].map((x, bridge) => still(`rope-${bridge}`, x - 2, 203, paintBridgeRope, { sheet: 'rope' })),
  still('first-rail', 206, 161, () => paintBridgeRail('whole')),
  { name: 'rail', part: 'handrail-joints', x: 446, feet: 161, looks: paintBridgeRail, now: untilMended('handrail-joints') },
  still('rule', 190, 160, paintBridgeRule),
  ...LANTERNS.flatMap(({ x, feet }, index): Sprite[] => [
    { name: `lantern-${index}`, sheet: 'lantern', x, feet: 97, looks: paintLantern, now: hangsAt, at: () => ({ x: 0, y: feet - 97 }) },
    { name: `lantern-${index}-lit`, sheet: 'lantern-lit', isLit: true, x, feet: 97, looks: paintLanternLit, now: hangsAt, at: () => ({ x: 0, y: feet - 97 }) },
  ]),
]

const leftDeck: Sprite[] = [
  { name: 'railcar', x: 30, feet: 95, looks: { shut: () => paintRailcar(false), open: () => paintRailcar(true) }, now: ({ you }) => you.x <= 9 && you.y <= 8 ? 'open' : 'shut' },
  still('railcar-lit', 30, 95, paintRailcarLit, { isLit: true }),
  { name: 'name', x: 116, feet: 98, looks: { always: () => paintWobblingName(false), retired: () => paintWobblingName(true) }, now: moment => sinceMorning('stilt-braces')(moment) ? 'retired' : 'always' },
  { name: 'shovel', part: 'snow-shovel-edge', x: 179, feet: 99, looks: { broken: () => paintShovel(false), mended: () => paintShovel(true) }, now: untilMended('snow-shovel-edge') },
  // The other way from everything else. When everything else stopped, it did not.
  { name: 'goat', x: 31, feet: 207, looks: paintGoat, now: moment => `${isStill(moment) ? 1 : -Math.round(tipOf(moment))}/${takeTurns(moment, 2, 0.7)}` },
]

const middleDeck: Sprite[] = [
  still('level', LEVEL.x, 96.5, paintLevelSign, { at: () => ({ x: 0, y: LEVEL.y + LEVEL.height - 96 }) }),
  { name: 'bubble', x: LEVEL.x + LEVEL.width / 2 - 5, feet: 96.6, looks: { plain: paintBubble }, at: moment => ({ x: slides(-13)(moment).x, y: LEVEL.y + LEVEL.height - 100 }) },
  still('menu', 285, 104, paintMenu),
  { name: 'wobbly-table', part: 'table-feet', x: 287, feet: 208, looks: { broken: () => paintWobblyTable(false), mended: () => paintWobblyTable(true) }, now: untilMended('table-feet'), at: moment => isInBy('table-feet')(moment) ? { x: 0, y: 0 } : slides(7)(moment) },
  still('pea-table', 383, 208, paintPeaTable),
  { name: 'pea', x: 395, feet: 208.1, looks: { loose: () => paintPea(false), saucer: () => paintPea(true) }, now: moment => sinceMorning('stilt-braces')(moment) ? 'saucer' : 'loose', at: moment => ({ x: slides(10)(moment).x, y: -18 }) },
  { name: 'telescope', part: 'telescope-clamp', x: 284, feet: 266, looks: { broken: () => paintTelescope(false), mended: () => paintTelescope(true) }, now: untilMended('telescope-clamp') },
]

/** How far down the car is on one side, as its pictures count it. At the dock it goes over with the deck. */
const tipOfCar = ({ car, ...moment }: Moment) => String(Math.round(car ? car.tilt * 3 : tipOf(moment)) + 0)
/** Its picture is taller the further it is over, by the same at the top and the bottom. */
const carAt = (moment: Moment) => ({ x: moment.car?.x ?? 0, y: (moment.car?.y ?? 0) + Math.abs(Number(tipOfCar(moment))) * TIPS })
const holds = ({ save }: Pick<Moment, 'save'>) => hasStrap(save) ? 'strap' : 'none'

/** From the middle of the rail to as far as the cup slides, and up to the rail from the bottom of the car. */
const CUP = { slides: 14, up: 16 }
const cup: Sprite = {
  name: 'cocoa',
  x: DOCK.x - 6,
  feet: DOCK.feet + 0.7,
  looks: paintCocoa,
  now: moment => moment.car?.cocoa ? `${moment.car.cocoa}/${takeTurns(moment, 2, 0.5)}` : null,
  // Down whichever side is the low one, with the rail under it.
  at: ({ car }) => car ? { x: car.x + Math.round(car.tilt * CUP.slides), y: car.y - CUP.up + Math.round(Math.round(car.tilt * 3) * TIPS * CUP.slides * Math.abs(car.tilt) / (CAR.width / 2)) } : { x: 0, y: 0 },
}

export function carSprites(x: number, feet: number): Sprite[] {
  return [
    { name: 'car', x: x - CAR.width / 2, feet: feet - 0.5, looks: paintCarBack, now: tipOfCar, at: carAt },
    { name: 'car-front', x: x - CAR.width / 2, feet: feet + 0.6, looks: paintCarFront, now: moment => `${tipOfCar(moment)}/${holds(moment)}`, at: carAt },
  ]
}

/** Straight out when it is windy, hanging down when there is none, and most days half way with a gust now and then. */
function sock({ save, now, isCalm }: Moment): string {
  const weather = weatherOn(save)
  return weather === 'wind' ? '2' : weather === 'fog' || weather === 'snow' ? '0' : isCalm || now % 7 < 5 ? '1' : '2'
}

const rightDeck: Sprite[] = [
  { name: 'winch', part: 'cable-car', x: 495, feet: 96, looks: paintWinch, now: moment => isInBy('cable-car')(moment) ? `mended/${moment.car ? turnsWith('cable-car', moment, 4, 0.1) : 0}` : 'broken/0' },
  ...carSprites(DOCK.x, DOCK.feet),
  cup,
  { name: 'strap', part: 'cable-car-strap', x: 623, feet: 96, looks: { broken: () => paintStrapHook(false), mended: () => paintStrapHook(true) }, now: untilMended('cable-car-strap') },
  { name: 'windsock', x: 638, feet: 191, looks: paintWindsock, now: sock },
  still('tub', 637, 240, paintTippedTub),
  catSprite(514, 223),
]

/** It goes along the rail to wherever you have gone. */
const rolls: Sprite['at'] = (moment) => {
  const tip = tipOf(moment)
  return { x: Math.round(tip * (tip < 0 ? TROLLEY.level - TROLLEY.left : TROLLEY.right - TROLLEY.level)), y: 0 }
}
const trolley: Sprite[] = [
  { ...benchSprite('great-wobbling', TROLLEY.level, TROLLEY.feet - 6), at: rolls },
  { name: 'wheels', x: TROLLEY.level - 3, feet: TROLLEY.feet, looks: { off: () => paintTrolley(false), on: () => paintTrolley(true) }, now: moment => isStill(moment) ? 'on' : 'off', at: rolls },
]

export const platform: Place = {
  paint: paintPlatform,
  picture: { x: -LEFT, y: -TOP, width, height },
  bounds: { x: -56, y: -TOP, width: 784, height },
  sprites: [...under, ...across, ...leftDeck, ...middleDeck, ...rightDeck, ...trolley],
  glows: [
    ...LANTERNS.map(({ x, feet }) => ({ x: x + 5 + LEFT, y: feet + 4 + TOP, reach: { x: 58, y: 40 } })),
    { x: 344 + LEFT, y: 92 + TOP, reach: { x: 90, y: 46 } },
    { x: 86 + LEFT, y: 104 + TOP, reach: { x: 60, y: 34 } },
  ],
  paintLit: paintPlatformLit,
}
