import type { Direction, Tile } from '@ld/little-fixing-core'
import type { playerOf } from '../play'
import type { RobotOptions } from '../robot'
import type { MomentId } from '@/features/playtest/moments'
import type { Shown } from '@/game/shown'
import { canPlay, canRide, DAYS_IN_A_MONTH, GAMES, hasBeenTo, isForJob, isVillage, onTheStep, questsOffered, questTaken, rooms, underWay, village } from '@ld/little-fixing-core'
import { goToTomorrow } from '@/features/playtest/helpers'

type Player = ReturnType<typeof playerOf>
const EVENING = 18 * 60
const LATE = 20 * 60

/** A robot, and the moments it is the one to get to. */
export interface Story {
  robot: RobotOptions
  /** The nights after the ending are slept through, as far as the last of these. */
  moments: MomentId[]
}

export const STORIES: Record<string, Story> = {
  /** Says "Not now" to everybody and never goes down the line, so that there is all of it still to do after the ending. */
  'only the story': {
    robot: { ordersByVan: true },
    moments: ['box', 'last-free-evening', 'after-the-ticket', 'june', 'parcel', 'july', 'which-way-up', 'pier-evening', 'august', 'no-hole', 'september', 'october', 'things-that-move', 'november', 'last-piece', 'after-the-light', 'december', 'january', 'february', 'march', 'april'],
  },
  'everything there is': {
    robot: { answer: 0, goesDownTheLine: true, goesToTheBeach: true },
    moments: ['tide-line', 'belt', 'side-quests', 'railcar', 'much-rattling', 'nether-creak', 'ferry', 'flag', 'mill-wheel'],
  },
}

/** With this in your pocket and nobody talking, somewhere in Nether Creak. */
const inTheCreakWith = (part: string, room = 'nether-creak') => ({ save, room: here, line, page, isRiding }: Shown) => here === room && line === null && page === null && !isRiding && save.carrying.some(isForJob(part))
/** Walks to this tile, and turns to face something there is no walking into. */
function standAt({ session, goTo, pass }: Player, at: Tile, way: Direction) {
  for (let tries = 0; tries < 4 && (session.getShown().at.x !== at.x || session.getShown().at.y !== at.y); tries++)
    goTo(at)
  session.hold('playtest', way)
  pass(0.1)
  session.hold('playtest', null)
  pass(0.5)
}

/** For a time of day the robot is never there at: when it is there, and what to do from then. */
export const FROM_THERE: Partial<Record<MomentId, { when: (shown: Shown) => boolean, then: (game: Player) => void }>> = {
  'last-free-evening': {
    when: ({ page }) => page?.kind === 'ticket',
    then: ({ session, waitUntil, goTo }) => {
      session.closePage()
      waitUntil(EVENING)
      goTo(rooms.street.things.find(({ id }) => id === 'tram-stop')!.at[0]!)
      session.closePage()
    },
  },
  /** It opens one the moment it is beside it, so it is stopped on the way there. A tap would open it as well. */
  'parcel': {
    when: ({ save, room, line, page }) => room === 'garden' && line === null && page === null && save.day > DAYS_IN_A_MONTH && onTheStep(save).length > 0,
    then: ({ session, goTo, pass }) => {
      const parcel = rooms.garden.things.find(({ id }) => id === 'parcel')!.at[0]!
      goTo({ x: parcel.x + 1, y: parcel.y })
      session.hold('playtest', 'left')
      pass(0.2)
      session.hold('playtest', null)
      pass(0.5)
    },
  },
  /** It has its goes the moment it gets there, whatever the time. */
  'pier-evening': {
    when: ({ save, room, line, page }) => room === 'pier' && line === null && page === null && save.minute < LATE && GAMES.every(game => canPlay(village, save, game)),
    then: ({ waitUntil }) => waitUntil(EVENING),
  },
  /** It gets there after tea. Going first thing, there is a day to look round in. Osk says hello as you step off, so that has been said. */
  'nether-creak': {
    when: ({ save, room, line, page, isRiding }) => line === null && page === null && !isRiding && !isVillage(rooms[room].area) && save.minute < 10 * 60 && canRide(save, 'nether-creak') && !hasBeenTo(save, 'nether-creak'),
    then: ({ session, shown, pass }) => {
      session.catchRailcar('nether-creak')
      for (let frame = 0; frame < 60 * 60 && shown().room !== 'nether-creak'; frame++) {
        if (shown().line)
          session.pressA()
        pass(1 / 60)
      }
      // A does nothing until it is light again.
      pass(1)
    },
  },
  /** It walks round by the bridge, and has everything in as soon as it is beside it. */
  'ferry': {
    when: shown => inTheCreakWith('oar-collar')(shown) && shown.at.x < 13 && shown.save.minute < 12 * 60,
    then: game => standAt(game, { x: 14, y: 11 }, 'right'),
  },
  'flag': { when: inTheCreakWith('flag-clips'), then: game => standAt(game, { x: 32, y: 6 }, 'up') },
  'mill-wheel': {
    when: shown => inTheCreakWith('mill-wheel', 'mill')(shown) && shown.save.fitted['mill-wheel-paddles'] !== undefined,
    then: game => standAt(game, { x: 2, y: 1 }, 'up'),
  },
  'side-quests': {
    when: ({ save, line }) => line === null && save.day >= 15 && questsOffered(village, save).length > 0,
    then: ({ session, shown, pass, listen }) => {
      for (let night = 0; night < 14 && underWay(village, shown().save).length < 2; night++) {
        const [quest] = questsOffered(village, shown().save)
        if (quest)
          session.act(save => questTaken(village, save, quest.id))
        listen()
        goToTomorrow(session)
        pass(4)
        listen()
      }
    },
  },
}
