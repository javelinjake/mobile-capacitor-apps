import type { Claw } from '../art/kit/arcade'
import type { Place, Sprite } from './types'
import { isIn } from '@ld/little-fixing-core'
import { paintClaw, paintCoinPusher, paintGame, paintGhost, paintLuckyDip } from '../art/kit/arcade'
import { paintBooth } from '../art/kit/counters'
import { ARCADE_PICTURE, BOOTH, CLAW, GAMES, paintArcade, paintArcadeLit, paintBucket, paintFortune, paintFortuneLit, paintGameLit, paintNotice, paintSaddest, paintSleeping, paintWallBulbs, PUSHER, SADDEST, TRAIN } from '../art/pier/arcade-inside'
import { MOUTH, paintGhostCar, paintTeeth } from '../art/pier/ghost-train'
import { catSprite } from './common'
import { through } from './harbour-helpers'
import { still } from './helpers'
import { visitor } from './pier-people'
import { takeTurns } from './types'

/** Mr Cole's arcade: his booth, the ghost train, and three machines that nearly pay out. */

const { left, top, width, height } = ARCADE_PICTURE
const picture = { x: -left, y: -top, width, height }

const games = GAMES.flatMap(({ name, x, feet, shows, tone }, index): Sprite[] => [
  { name, x, feet, looks: look => paintGame({ tone, shows, frame: Number(look) }), now: moment => String(takeTurns({ ...moment, now: moment.now + index * 0.4 }, 2, 0.6)) },
  { name: `${name}-lit`, x, feet, isLit: true, looks: look => paintGameLit(shows, Number(look)), now: moment => String(takeTurns({ ...moment, now: moment.now + index * 0.4 }, 2, 0.6)) },
])

const pays = isIn('coin-scoop')
const grips = isIn('claw-finger')
const hasJaw = isIn('ghost-train-jaw')

const FLICKERS = [...Array.from({ length: 16 }, () => true), false, true, false, false, true, true, false]

/** Up with him, a long think, and down again. When things should be calm it is always thinking. */
const BEAR: Claw[] = ['thinking', 'thinking', 'thinking', 'closing', 'open', 'closing']

const machines: Sprite[] = [
  { name: 'pusher', ...PUSHER, part: 'coin-scoop', looks: look => paintCoinPusher({ isMended: look !== 'broken', frame: Number(look) || 0 }), now: moment => pays(moment.save) ? String(takeTurns(moment, 2, 0.9)) : 'broken' },
  {
    // On, off, on again, and then it thinks about it.
    name: 'saddest-light',
    x: SADDEST.x,
    feet: SADDEST.y + 8,
    isLit: true,
    looks: { on: paintSaddest },
    now: moment => FLICKERS[takeTurns(moment, FLICKERS.length, 0.16)] ? 'on' : null,
  },
  still('bucket', 66, 113.2, paintBucket),
  { name: 'claw', ...CLAW, part: 'claw-finger', looks: look => paintClaw(look as Claw), now: moment => grips(moment.save) ? BEAR[takeTurns(moment, BEAR.length, 0.9)]! : 'pointing' },
  still('sleeping', 144, 112, paintSleeping),
]

/** He comes down on his string, has a look, and goes back up. Without the jaw he stays half way, looking surprised. */
const DROPS = { seconds: 7, far: 26 }
const ghost: Sprite[] = [
  {
    name: 'ghost',
    x: TRAIN.x + MOUTH.x + 4,
    feet: 32.1,
    part: 'ghost-train-jaw',
    looks: look => paintGhost({ hasJaw: look.startsWith('mended'), frame: Number(look.at(-1)) }),
    now: moment => `${hasJaw(moment.save) ? 'mended' : 'broken'}/${takeTurns(moment, 2, 0.8)}`,
    at: (moment) => {
      const time = hasJaw(moment.save) ? through(moment, DROPS.seconds) : null
      if (time === null)
        return { x: 0, y: -2 }
      const up = time < 0.12 ? 1 - time / 0.12 : time < 0.55 ? 0 : Math.min(1, (time - 0.55) / 0.3)
      return { x: 0, y: -2 - Math.round(up * 8) }
    },
  },
  still('teeth', TRAIN.x + MOUTH.x, 32.2, paintTeeth, { at: () => ({ x: 0, y: TRAIN.y + MOUTH.y + 10 - 32 }) }),
  { name: 'ghost-car', x: 177, feet: 47, looks: { empty: () => paintGhostCar(false), taken: () => paintGhostCar(true) }, now: ({ save }) => hasJaw(save) ? 'taken' : 'empty' },
]

export const arcade: Place = {
  paint: paintArcade,
  paintLit: paintArcadeLit,
  hasWayOutBelow: true,
  picture,
  bounds: picture,
  // It is the same time in here whatever time it is.
  light: () => ({ colour: [156, 138, 206], lamps: 1, shadows: 1 }),
  sprites: [
    still('booth', BOOTH.x, BOOTH.feet, () => paintBooth({ words: 'Change', tone: 'wine' })),
    ...games,
    ...ghost,
    ...machines,
    { name: 'wall-bulbs', x: 0, feet: 9, isLit: true, looks: look => paintWallBulbs(Number(look)), now: moment => String(takeTurns(moment, 2, 0.7)) },
    still('lucky-dip', 198, 112, paintLuckyDip),
    catSprite(182, 111),
    { name: 'fortune', x: 196, feet: 160, looks: look => paintFortune(Number(look)), now: moment => String(takeTurns(moment, 2, 1.6)) },
    { name: 'fortune-lit', x: 196, feet: 160, isLit: true, looks: look => paintFortuneLit(Number(look)), now: moment => String(takeTurns(moment, 2, 1.6)) },
    still('notice', 46, 160, paintNotice),
    visitor('arcade', 'penny-man', 3, 'up'),
    visitor('arcade', 'claw-girl', 1, 'up'),
    visitor('arcade', 'frightened', 0, 'up'),
  ],
  glows: [
    { x: 24, y: 26, reach: { x: 44, y: 40 } },
    { x: 78, y: 6, reach: { x: 44, y: 34 } },
    { x: 176, y: 20, reach: { x: 66, y: 52 } },
    { x: 32, y: 92, reach: { x: 54, y: 44 } },
    { x: 210, y: 144, reach: { x: 36, y: 30 } },
    { x: 96, y: 90, reach: { x: 44, y: 46 } },
    { x: 206, y: 100, reach: { x: 34, y: 26 } },
    { x: 120, y: 156, reach: { x: 44, y: 26 } },
  ].map(glow => ({ ...glow, x: glow.x + left, y: glow.y + top })),
}
