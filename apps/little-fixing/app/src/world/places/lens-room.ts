import type { Save } from '@ld/little-fixing-core'
import type { Time } from '../art/lighthouse/lens-room'
import type { Moment, Place, Sprite } from './types'
import { flashing, weatherOn } from '@ld/little-fixing-core'
import { LENS, LENS_RING, paintGreatLens, paintGreatLensLit, paintLensRing, paintOldGear, paintPolish, paintSpyglass } from '../art/lighthouse/lens'
import { ARM_STEPS, LENS_ROOM_PICTURE, LENS_ROOM_TALL, paintArms, paintFogOutside, paintLensRoom, paintPanes, paintPanesLit, paintPostLamp, paintPostLampLit, paintShips } from '../art/lighthouse/lens-room'
import { turnsWith } from './backwards'
import { seeThrough } from './harbour-helpers'
import { still } from './helpers'
import { isDusk, isGold, isNight, looping } from './hill-helpers'
import { takeTurns } from './types'

/** The top of the lighthouse. It takes eight goes to fill the ring, and then it all turns, and the lamp comes on when it gets dark. */

const { left, top, width, height } = LENS_ROOM_PICTURE
const picture = { x: -left, y: -top, width, height }
const whole = { x: -left, feet: height - top }

const pieces = (save: Save) => save.fitted['lens-gear']?.pieces ?? 0
/**
 * Not when the last piece goes in, but once the light has been round. Up here is the one place you can stand and look at
 * it in between, while Len says to give it a minute, and nothing is to happen until it has.
 */
const hasComeOn = (save: Save) => save.seen.includes('the-light')
/** Eight goes to a place, eight places round, and it isn’t in any hurry. */
const TURNS = 8
const TURN = 0.3
const turn = (moment: Moment) => turnsWith('lens-gear', moment, TURNS, TURN)

const panes = (time: Time, alpha: Sprite['alpha']): Sprite => still(`panes-${time}`, whole.x, whole.feet, () => paintPanes(time), { layer: 'floor', alpha })

/** From January on. Before that every window is as clear as it always was, so that nothing is ever between you and the ending. */
const isFoggy = ({ save }: Pick<Moment, 'save'>) => flashing(save) !== null && weatherOn(save) === 'fog'
const fog = (name: string, night: boolean, alpha: Sprite['alpha']): Sprite => ({ name, ...whole, layer: 'floor', looks: { plain: () => paintFogOutside(night) }, now: moment => isFoggy(moment) ? 'plain' : null, alpha })

/** The middle of the ring is on the middle of its fifteen tiles. */
const MIDDLE = { x: 104, y: 92 }
/** Flat, so whoever stands beside it stands on top of it. */
const ring = { x: MIDDLE.x - LENS_RING.wide / 2, feet: MIDDLE.y + LENS_RING.foot }
/** Tall, and in front of the window, so you can see yourself through it while you look out. */
const lens = { x: MIDDLE.x - LENS.wide / 2, feet: MIDDLE.y + LENS.foot, alpha: seeThrough(4, 8, [0, 1, 2, 3]) }
/** Once one of its pieces has split. It still goes round, and the lamp stays lit. */
const ONE_SHORT = 7
/** All full, one place on looks like where it started. With a gap in it the gap has to go all the way round, two at a time. */
const gapAt = (moment: Moment) => 2 * turnsWith('lens-gear', moment, TURNS * 4, TURN * 2)

const post = { x: 111, feet: 129 }
const untilItIsLit = ({ save }: Pick<Moment, 'save'>) => hasComeOn(save) ? null : 'plain'

export const lensRoom: Place = {
  paint: paintLensRoom,
  picture,
  bounds: { ...picture, height: LENS_ROOM_TALL },
  hasWayOutBelow: true,
  sprites: [
    panes('day', () => 1),
    panes('gold', isGold),
    panes('dusk', isDusk),
    panes('night', isNight),
    // Nobody can see the stars through it, or a ship, or anybody else’s light.
    fog('fog-outside', false, () => 1),
    fog('fog-outside-dark', true, isNight),
    { name: 'panes-lit', ...whole, isLit: true, looks: { plain: paintPanesLit }, now: moment => isFoggy(moment) ? null : 'plain', alpha: isNight },
    { name: 'ships', x: 48, feet: -37, isLit: true, alpha: isNight, looks: { dim: () => paintShips(false), bright: () => paintShips(true) }, now: moment => !hasComeOn(moment.save) || isFoggy(moment) ? null : takeTurns(moment, 5, 0.6) === 1 ? 'bright' : 'dim' },
    { name: 'arms', ...whole, isLit: true, looks: step => paintArms(Number(step)), now: moment => hasComeOn(moment.save) ? String(turnsWith('lens-gear', moment, ARM_STEPS, TURN * 2)) : null },
    {
      name: 'lens-ring',
      ...ring,
      layer: 'floor',
      part: 'lens-gear',
      // On the front of the ring. In the middle of it there is a lens.
      mark: { x: MIDDLE.x + 16, y: MIDDLE.y + 18 },
      looks: paintLensRing,
      now: moment => hasComeOn(moment.save) ? `8/${turn(moment)}` : `${pieces(moment.save)}/0`,
      cracked: moment => `${ONE_SHORT}/${gapAt(moment)}`,
    },
    { name: 'lens', ...lens, looks: round => paintGreatLens(Number(round)), now: moment => hasComeOn(moment.save) ? String(turn(moment)) : '0' },
    { name: 'lens-lit', ...lens, isLit: true, looks: frame => paintGreatLensLit(Number(frame)), now: moment => hasComeOn(moment.save) ? String(turn(moment)) : null },
    // Until the big one is lit, somebody has to bring one.
    { name: 'post-lamp', ...post, looks: { plain: paintPostLamp }, now: untilItIsLit },
    { name: 'post-lamp-lit', ...post, isLit: true, ...looping(paintPostLampLit, 2, 0.8, moment => untilItIsLit(moment) !== null) },
    still('old-gear', 3, 62, paintOldGear),
    still('spyglass', 172, 63, paintSpyglass),
    still('polish', 40, 34, paintPolish, { layer: 'floor' }),
  ],
  glows: [
    { x: left + 104, y: top + 40, reach: { x: 150, y: 120 }, when: hasComeOn },
    { x: left + 104, y: top + 132, reach: { x: 84, y: 56 }, when: save => !hasComeOn(save) },
  ],
}
