import type { RoomId, Save } from '@ld/little-fixing-core'
import type { playerOf } from '../play'
import type { MomentId } from '@/features/playtest/moments'
import type { Shown } from '@/game/shown'
import { bigDayFor, bigDayOn, canGo, canSend, DAY_STARTS, EVENING_FROM, farPlaces, find, hasWritten, isFarMapUp, isForJob, monthOf, printerSent, rooms, sendingCosts, smallThingToday, unread, village, whereIs } from '@ld/little-fixing-core'
import { goToTomorrow } from '@/features/playtest/helpers'
import { createRobot } from '../robot'
import { goAt, standAtThing, standBeside } from './on-foot'
import { TWO_SPOOLS } from './promises'

/** How to get to the moments after the light that no robot is there at by itself: printers sent, the small things, and fireworks a day late. */

type Player = ReturnType<typeof playerOf>
export interface PlayedOn { when: (shown: Shown) => boolean, then: (game: Player) => void }

const MID_MORNING = 10 * 60
/** Long enough to get anywhere from home, so that hardly any of a big day has gone by. */
const AN_HOUR = 60
const LAST = 'lens-gear'
const isWakingUp = ({ save, room }: Shown) => save.minute === DAY_STARTS && room === 'bedroom'

/** At Pat’s, where the robot goes with every parcel. It buys other things, so the money and the two spools are a present. */
const atPats = ({ save, room, line, page }: Shown) => room === 'post-office' && line === null && page === null && isFarMapUp(save) && hasWritten(save).length > 0
const dearest = (save: Save) => Math.max(...hasWritten(save).map(({ id }) => sendingCosts(village, id, TWO_SPOOLS)))
const withEnough = (save: Save): Save => ({ ...save, cash: Math.max(save.cash, dearest(save)), spools: { ...save.spools, ...Object.fromEntries(TWO_SPOOLS.map(id => [id, Math.max(1, save.spools[id])])) } })
function toTheMap(game: Player) {
  game.session.act(save => ({ save: withEnough(save), says: [] }), true)
  standAtThing(game, ({ id }) => id === 'far-map')
}

/** To the day the letter comes, which is two to four after it was sent. */
const WRITTEN_BY = 6
function untilTheyWrite({ session, shown, pass }: Player) {
  session.act(before => printerSent(village, withEnough(before), farPlaces.find(({ id }) => canSend(village, withEnough(before), id, TWO_SPOOLS))!.id, TWO_SPOOLS), true)
  for (let night = 0; night < WRITTEN_BY && !unread(shown().save).some(({ id }) => id.startsWith('print:')); night++) {
    goToTomorrow(session)
    pass(4)
  }
}

/** A January morning with something small on it. Which it is goes by the village, so it is changed for this one, and is all there is to do. */
function onAQuietMorning(id: string, minute: number, room: RoomId, then: (game: Player) => void): PlayedOn {
  return {
    when: shown => isWakingUp(shown) && monthOf(shown.save.day) === 'January' && smallThingToday(shown.save) !== null,
    then: (game) => {
      game.session.act(save => ({ save: { ...save, small: { ...save.small, id, came: { ...save.small.came, [id]: save.day } } }, says: [] }), true)
      goAt(game, minute, room)
      then(game)
    },
  }
}

/** From home on a big day, to standing at the first thing that starts it once it has begun. */
export function toTheBigDay(game: Player, id: string) {
  const { save } = game.shown()
  const { big: { opens }, setUp } = bigDayFor(save, save.day)!
  const first = setUp.things.find(({ room, starts }) => starts && canGo(save, rooms[room].area))!
  goAt(game, opens - AN_HOUR, first.room)
  goAt(game, opens, first.room)
  standAtThing(game, thing => thing.id === `${id}-${first.id}`)
}

/** All but the last piece is in, and that one is in your bag. */
function withTheLastPiece(save: Save): Save {
  const { plastic, pieces = 1 } = find(village, LAST)
  return {
    ...save,
    asked: [...new Set([...save.asked, LAST])],
    measured: [...new Set([...save.measured, LAST])],
    fitted: { ...save.fitted, [LAST]: { ...save.fitted[LAST], day: save.day - 1, plastic, pieces: pieces - 1 } },
    carrying: [...save.carrying.filter(one => !isForJob(LAST)(one)), { part: LAST, plastic }],
  }
}

/** The light comes on by its own rules that Friday evening, and those put the fireworks off. */
function lightThenFireworks(game: Player) {
  const { session, shown, pass } = game
  session.act(save => ({ save: withTheLastPiece(save), says: [] }), true)
  const robot = createRobot(session)
  for (let turn = 0; turn < 60 && !shown().save.seen.includes('the-light'); turn++)
    robot.doSomething()
  goToTomorrow(session)
  pass(4)
  toTheBigDay(game, 'bonfire-night')
}

export const IN_WINTER: Partial<Record<MomentId, PlayedOn>> = {
  'pats-map': { when: atPats, then: toTheMap },
  'they-wrote': { when: atPats, then: untilTheyWrite },
  'one-line': onAQuietMorning('line-street', MID_MORNING, 'street', game => standAtThing(game, ({ id }) => id === 'line-street')),
  'an-evening': onAQuietMorning('evening-len', EVENING_FROM + AN_HOUR, 'street', (game) => {
    standBeside(game, () => [whereIs(village, game.shown().save, 'Len')!.at])
    // He starts as soon as you are beside him, so he is heard out first.
    game.listen()
    game.session.closePage()
    game.pass(0.5)
  }),
  'a-rattle': onAQuietMorning('rattle-post', MID_MORNING, 'post-office', () => {}),
  'biscuits': {
    when: ({ save, room, line, page }) => room === 'cafe' && line === null && page === null && save.carrying.some(isForJob('biscuit-cutter')),
    then: game => standAtThing(game, ({ id }) => id === 'biscuit-trolley'),
  },
  'bonfire-put-off': { when: shown => isWakingUp(shown) && bigDayOn(shown.save.day)?.id === 'bonfire-night', then: lightThenFireworks },
}
