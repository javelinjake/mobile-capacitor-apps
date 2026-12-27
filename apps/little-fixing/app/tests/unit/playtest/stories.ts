import type { RoomId } from '@ld/little-fixing-core'
import type { playerOf } from '../play'
import type { RobotOptions } from '../robot'
import type { MomentId } from '@/features/playtest/moments'
import type { Shown } from '@/game/shown'
import { arePlansOut, bigDayFor, bigDays, canGo, canPlay, canRide, DAY_STARTS, DAYS_IN_A_MONTH, findPlan, GAMES, hasBeenTo, isBuilt, isForJob, isPartyTonight, isVillage, kerb, messageWaiting, onTheStep, PARTY_OPENS, printsInYourBag, properlyDark, putInto, questsOffered, questTaken, ROOM_OF, rooms, underWay, village, waitingAtHome } from '@ld/little-fixing-core'
import { goToTomorrow } from '@/features/playtest/helpers'
import { goAt, standAtThing, standByAnybody } from './on-foot'

type Player = ReturnType<typeof playerOf>
const EVENING = 18 * 60
const LATE = 20 * 60
/** Late enough in the morning for the street to be light and people to be about. */
const KERB_BY = 9 * 60

/** Long enough to get anywhere from home, so that hardly any of a big day has gone by. */
const AN_HOUR = 60

/** Minutes for everybody to come in and find somewhere to stand. */
const UP_THE_STAIRS = 15

interface PlayedOn { when: (shown: Shown) => boolean, then: (game: Player) => void }

/** A robot, and the moments it is the one to get to. */
export interface Story {
  robot: RobotOptions
  /** The nights after the ending are slept through, as far as the last of these. */
  moments: MomentId[]
  /** It goes on playing after the ending, for something that takes longer than the story does. */
  playsOn?: true
}

export const STORIES: Record<string, Story> = {
  /** Says "Not now" to everybody and never goes down the line, so that there is all of it still to do after the ending. */
  'only the story': {
    robot: { ordersByVan: true },
    moments: ['box', 'last-free-evening', 'after-the-ticket', 'june', 'parcel', 'july', 'which-way-up', 'pier-evening', 'august', 'no-hole', 'september', 'october', 'things-that-move', 'november', 'last-piece', 'after-the-light', 'december', 'january', 'february', 'march', 'april', 'mending-morning', 'long-table', 'fete', 'regatta', 'marrow-show', 'lantern-walk', 'bonfire-night', 'longest-night', 'christmas-dinner', 'waking-the-trees', 'pancake-race', 'clocks-forward', 'egg-hunt', 'home-job', 'kerb', 'workbench'],
  },
  /** Answers its letters, reads the light by itself on dark evenings, and builds everything on the board. */
  'the other light': {
    robot: { ordersByVan: true, buildsPlans: true },
    playsOn: true,
    moments: ['plans-board', 'half-a-slide', 'all-the-plans', 'letter', 'other-light', 'boat', 'friday'],
  },
  'everything there is': {
    robot: { answer: 0, goesDownTheLine: true, goesToTheBeach: true },
    moments: ['tide-line', 'belt', 'side-quests', 'railcar', 'much-rattling', 'nether-creak', 'ferry', 'flag', 'mill-wheel'],
  },
  /** Mends whatever it comes across, so its own house is right before long, and everybody comes round. */
  'everything broken': {
    robot: { looksIntoThings: true },
    moments: ['housewarming'],
    playsOn: true,
  },
}

/** With this in your pocket and nobody talking, somewhere in Nether Creak. */
const inTheCreakWith = (part: string, room = 'nether-creak') => ({ save, room: here, line, page, isRiding }: Shown) => here === room && line === null && page === null && !isRiding && save.carrying.some(isForJob(part))
const toFit = (part: string) => (game: Player) => standAtThing(game, ({ use }) => use.kind === 'part' && use.part === part)

/** Somewhere it can be played on from: awake, with nobody talking and no page open. */
const isFree = ({ line, page, save }: Shown) => save.minute === DAY_STARTS || (line === null && page === null)

/** From waking up on the day, to standing at the first thing that starts it once it has begun. */
function onTheDay(id: string): PlayedOn {
  const { opens } = bigDays.find(day => day.id === id)!
  return {
    when: ({ save, room }) => save.minute === DAY_STARTS && room === 'bedroom' && bigDayFor(save, save.day)?.big.id === id,
    then: (game) => {
      const { save } = game.shown()
      const first = bigDayFor(save, save.day)!.setUp.things.find(({ room, starts }) => starts && canGo(save, rooms[room].area))!
      goAt(game, opens - AN_HOUR, first.room)
      goAt(game, opens, first.room)
      standAtThing(game, thing => thing.id === `${id}-${first.id}`)
    },
  }
}

const isKerbMorning = ({ save, room }: Shown) => save.minute === DAY_STARTS && room === 'bedroom' && kerb.onTheKerb(save) !== null
function toTheKerb(game: Player) {
  const { save } = game.shown()
  const { id, room } = kerb.doorOnDay(save.day)
  goAt(game, KERB_BY, room as RoomId)
  standAtThing(game, thing => thing.id === id)
}

/** For a time of day the robot is never there at, or something it does the moment it gets there: when it could go, and what to do from then. */
export const FROM_THERE: Partial<Record<MomentId, PlayedOn>> = {
  ...Object.fromEntries(bigDays.map(({ id }) => [id, onTheDay(id)])),
  'home-job': {
    when: shown => isFree(shown) && waitingAtHome(village, shown.save) !== null,
    then: (game) => {
      const part = waitingAtHome(village, game.shown().save)!
      goAt(game, 0, ROOM_OF[part]!)
      standAtThing(game, ({ use }) => use.kind === 'part' && use.part === part)
    },
  },
  'housewarming': {
    when: shown => isFree(shown) && isPartyTonight(shown.save) && shown.save.minute < PARTY_OPENS,
    then: (game) => {
      goAt(game, 0, 'bedroom')
      goAt(game, PARTY_OPENS + UP_THE_STAIRS, 'bedroom')
      standByAnybody(game)
    },
  },
  'kerb': { when: isKerbMorning, then: toTheKerb },
  'workbench': {
    when: isKerbMorning,
    then: (game) => {
      toTheKerb(game)
      game.session.pressA()
      goAt(game, 0, 'bedroom')
      standAtThing(game, ({ use }) => use.kind === 'workbench')
    },
  },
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
  /** It goes up as soon as there is something to read, which is hours before anybody could see it properly. */
  'other-light': {
    when: ({ save, room, line, page }) => room === 'lens-room' && line === null && page === null && messageWaiting(save) !== null,
    then: ({ session, goTo, waitUntil, shown }) => {
      waitUntil(properlyDark(shown().save.day))
      const light = rooms['lens-room'].things.find(({ id }) => id === 'other-light')!
      goTo((light.tap ?? light.at)[0]!)
      session.closePage()
    },
  },
  /** The robot is on its way there with what it has printed. This puts the money in, and leaves the rest in the bag. */
  'half-a-slide': {
    when: ({ save, room, line, page }) => room === 'street' && line === null && page === null && !isBuilt(save, 'slide') && printsInYourBag(save, findPlan('slide')) > 0,
    then: ({ session, goTo }) => {
      goTo(rooms.street.things.find(({ id }) => id === 'plan-slide')!.at[0]!)
      session.act(before => putInto(before, 'slide', { money: findPlan('slide').money }))
      session.closePage()
    },
  },
  /** It has the page open the moment it is there. */
  'plans-board': {
    when: ({ save, room, line, page }) => room === 'post-office' && line === null && page === null && arePlansOut(save) && Object.keys(save.plans).length === 0,
    then: ({ session, goTo }) => {
      goTo(rooms['post-office'].things.find(({ id }) => id === 'plans-board')!.at[0]!)
      session.closePage()
    },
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
    then: game => standAtThing(game, ({ id }) => id === 'ferry'),
  },
  'flag': { when: inTheCreakWith('flag-clips'), then: toFit('flag-clips') },
  'mill-wheel': {
    when: shown => inTheCreakWith('mill-wheel', 'mill')(shown) && shown.save.fitted['mill-wheel-paddles'] !== undefined,
    then: toFit('mill-wheel'),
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
