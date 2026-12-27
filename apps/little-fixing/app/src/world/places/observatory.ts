import type { Moment, Place, Sprite } from './types'
import { hasGotRound, isIn } from '@ld/little-fixing-core'
import { paintHill, paintSkyline } from '../art/hill/ground'
import { DOME, HILL_PICTURE, SKYLINE } from '../art/hill/layout'
import { OBSERVATORY, paintObservatory, paintObservatoryLit } from '../art/hill/observatory'
import { paintSheep, paintSheepGrazing, paintSheepHiding, paintSheepLying } from '../art/hill/sheep'
import { paintFallingStar, paintSky, paintStars, SKY } from '../art/hill/sky'
import { paintGlowWorm, paintLetterbox, paintMilestone, paintMolehills, paintPlate, paintSeatBack, paintSeatFront, paintStick, paintStump, paintVegetables, paintWeathercock } from '../art/hill/things'
import { FAR_LIGHT } from '../art/hill/valley'
import { paintBeam, paintVillageLit } from '../art/hill/valley-lit'
import { paintPine, paintRock } from '../art/kit/nature'
import { paintStreetLamp, paintWashingLine, streetLampGlow, streetLampLit } from '../art/kit/street-things'
import { picture } from '../art/paint'
import { benchSprite, catSprite } from './common'
import { isLightOn } from './harbour-helpers'
import { still } from './helpers'
import { isDusk, isGold, isNight, looping, starlight } from './hill-helpers'
import { takeTurns } from './types'

/** The hill, with Ida's dome at the top and the whole village at the bottom. */

const { x: left, y: top } = HILL_PICTURE
const sky = { x: left, feet: top + SKY.height }

const above: Sprite[] = [
  still('gold', sky.x, sky.feet, () => paintSky('gold'), { layer: 'floor', alpha: isGold }),
  still('dusk', sky.x, sky.feet, () => paintSky('dusk'), { layer: 'floor', alpha: isDusk }),
  still('night', sky.x, sky.feet, () => paintSky('night'), { layer: 'floor', alpha: isNight }),
  still('skyline', left, top + SKYLINE.tall, paintSkyline, { layer: 'floor' }),
  { name: 'stars', ...sky, isLit: true, alpha: isNight, ...looping(paintStars, 2, 1.3) },
  { name: 'falling-star', x: 60, feet: 14, isLit: true, alpha: isNight, looks: frame => paintFallingStar(Number(frame)), now: fallingStar, at: whereItFalls },
]

/** Every eleven seconds, somewhere else, and gone before you can say so. */
const FALLS = [{ x: 0, y: 0 }, { x: 250, y: -6 }, { x: 96, y: 14 }, { x: 330, y: 8 }]
function fallingStar({ now, isCalm }: Moment) {
  const frame = Math.floor(now % 11 / 0.09)
  return isCalm || frame > 3 ? null : String(frame)
}
function whereItFalls({ now }: Moment) {
  return FALLS[Math.floor(now / 11) % FALLS.length]!
}

const wheel = isIn('dome-wheel')
const stick = isIn('walking-stick-foot')
/** Round as far as it goes, and back. It is in no hurry, and nobody has told it to stop. */
const ROUND = ['1', '2', '1', '0']

const byTheDoor: Sprite[] = [
  // With its wheel cracked it stops part of the way round, and does not go back to north.
  { name: 'dome', ...OBSERVATORY, breaksWith: 'dome-wheel', cracked: () => '1', looks: paintObservatory, now: moment => wheel(moment.save) ? ROUND[takeTurns(moment, ROUND.length, 4)]! : 'north' },
  still('dome-lit', OBSERVATORY.x, OBSERVATORY.feet, paintObservatoryLit, { isLit: true }),
  { name: 'stick', x: 239, feet: DOME.feet + 0.1, part: 'walking-stick-foot', looks: paintStick, now: moment => stick(moment.save) ? String([1, 0, 1, 2][takeTurns(moment, 4, 0.7)]) : 'broken', cracked: () => 'cracked' },
  { name: 'seat-back', x: 288, feet: 157, looks: { wrapped: () => paintSeatBack(true), worn: () => paintSeatBack(false) }, now: ({ save }) => hasGotRound('walking-stick-foot')(save) ? 'worn' : 'wrapped' },
  still('seat-front', 288, 161, paintSeatFront),
  { name: 'weathercock', x: 123, feet: 143, looks: way => paintWeathercock(Number(way)), now: moment => wheel(moment.save) ? String([2, 1, 0, 0, 3, 2][takeTurns(moment, 6, 0.8)]) : '0' },
  benchSprite('observatory', 356, 126),
  { name: 'washing', x: 47, feet: 111, ...looping(paintWashingLine, 2, 0.7) },
  still('vegetables', 46, 159, paintVegetables),
]

const flock: Sprite[] = [
  { name: 'sheep-lying', x: 60, feet: 271, looks: { looking: () => paintSheepLying(false), blinking: () => paintSheepLying(true) }, now: ({ now, isCalm }) => !isCalm && now % 6 < 0.2 ? 'blinking' : 'looking' },
  // On top of it. The sheep has decided to allow this.
  { ...catSprite(76, 271.1), at: () => ({ x: 0, y: -14 }) },
  { name: 'sheep-hiding', x: 198, feet: 291, looks: { hidden: () => paintSheepHiding(false), looking: () => paintSheepHiding(true) }, now: ({ now, isCalm, you }) => !isCalm && now % 7 < 1.4 && Math.abs(you.x - 13) > 3 ? 'looking' : 'hidden' },
  still('rock', 194, 303, () => paintRock('big')),
  { name: 'sheep-west', x: 1, feet: 288, ...looping(paintSheepGrazing, 2, 0.9) },
  { name: 'sheep-east', x: 418, feet: 176, ...looping(paintSheepGrazing, 2, 1.2) },
  { name: 'sheep-top', x: 420, feet: 270, looks: look => paintSheep(look as 'looking'), now: ({ now, isCalm }) => isCalm ? 'looking' : now % 5 < 0.2 ? 'blinking' : now % 0.8 < 0.4 ? 'chewing' : 'looking' },
]

/** Where the path has to go round something. You can walk behind these. */
const pines = [{ x: 208, feet: 254 }, { x: 376, feet: 260 }, { x: 398, feet: 270 }, { x: 326, feet: 366 }, { x: 392, feet: 206 }].map(({ x, feet }, one) => still(`pine-${one}`, x, feet, () => paintPine(one % 2 === 0 ? 'blue' : 'green'), { sheet: `pine-${one % 2}` }))
const rocks = [still('rock-low', 356, 380, () => paintRock('big')), still('rock-pine', 236, 255, () => paintRock('small'))]

/** One at each flight of steps, and one so that you can see what you are mending. */
const LAMPS = [{ x: 129, feet: 216 }, { x: 257, feet: 312 }, { x: 401, feet: 127 }]
const lamps = LAMPS.map(({ x, feet }, one) => still(`lamp-${one}`, x, feet, paintStreetLamp, { sheet: 'lamp' }))

const WORMS = [[104, 262], [110, 268], [246, 290], [356, 258], [300, 176], [306, 181], [58, 196], [250, 398], [258, 395], [372, 350], [380, 356], [396, 188], [148, 190], [40, 268], [330, 280]] as const
const worms = WORMS.map(([x, feet], one): Sprite => ({ name: `worm-${one}`, sheet: 'worm', x, feet, isLit: true, alpha: isNight, ...looping(paintGlowWorm, 2, 0.8 + one * 0.13) }))

const lowerDown: Sprite[] = [
  still('milestone', 295, 303, paintMilestone),
  still('stump', 348, 287, paintStump),
  still('letterbox', 34, 351, paintLetterbox),
  still('molehills', 176, 350, paintMolehills),
  { name: 'plate', x: 192, feet: 399, looks: { short: () => paintPlate(false), long: () => paintPlate(true) }, now: ({ save }) => hasGotRound('lens-gear')(save) ? 'long' : 'short' },
  // It goes round once the lens does, and you can see that from here.
  { name: 'far-beam', x: FAR_LIGHT.x - 80, feet: FAR_LIGHT.lamp + 20, isLit: true, ...looping(paintBeam, 4, 0.9, ({ save }) => isLightOn(save)) },
]

export const observatory: Place = {
  paint: paintHill,
  paintLit: () => picture(HILL_PICTURE.width, HILL_PICTURE.height, (brush) => {
    brush.translate(-left, -top)
    paintVillageLit(brush)
    LAMPS.forEach(({ x, feet }) => streetLampLit(brush, x, feet))
  }),
  picture: HILL_PICTURE,
  bounds: { x: -128, y: -20, width: 704, height: 508 },
  hasWayOutBelow: true,
  light: starlight,
  sprites: [...above, ...byTheDoor, ...flock, ...pines, ...rocks, ...lamps, ...worms, ...lowerDown],
  glows: [
    ...LAMPS.map(({ x, feet }) => streetLampGlow(x - left, feet - top)),
    // Over Ida's door, and out of her two windows.
    { x: DOME.middle - left, y: 158 - top, reach: { x: 66, y: 44 } },
    { x: 182 - left, y: 132 - top, reach: { x: 34, y: 30 } },
    { x: 266 - left, y: 132 - top, reach: { x: 34, y: 30 } },
  ],
}
