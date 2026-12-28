import type { RoomId, VillageId } from '@ld/little-fixing-core'
import type { playerOf } from '../play'
import type { RobotOptions } from '../robot'
import type { MomentId } from '@/features/playtest/moments'
import type { Shown } from '@/game/shown'
import { arePlansOut, bigDayFor, bigDays, canGo, canPlay, canRide, DAY_STARTS, DAYS_IN_A_MONTH, findPlan, GAMES, hasBeenTo, hasStrap, isBuilt, isForJob, isMorwennaDriving, isPartyTonight, isPutRight, isTinHere, isVillage, kerb, messageWaiting, moneyToFind, onTheStep, partsOf, PARTY_OPENS, pitchToday, printsInYourBag, printsToFind, properlyDark, putInto, questsOffered, questTaken, readyFor, ROOM_OF, rooms, underWay, village, villageCalled, waitingAtHome } from '@ld/little-fixing-core'
import { goToTomorrow } from '@/features/playtest/helpers'
import { goAt, standAtThing, standByAnybody, standUnder } from './on-foot'
import { isOnTheStage, toSell } from './promises'

type Player = ReturnType<typeof playerOf>
const NOON = 12 * 60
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
    moments: ['nearly-a-quarter', 'box', 'last-free-evening', 'after-the-ticket', 'june', 'parcel', 'july', 'which-way-up', 'pier-evening', 'august', 'no-hole', 'september', 'october', 'things-that-move', 'november', 'last-piece', 'after-the-light', 'december', 'january', 'february', 'march', 'april', 'mending-morning', 'long-table', 'fete', 'regatta', 'marrow-show', 'lantern-walk', 'bonfire-night', 'longest-night', 'christmas-dinner', 'waking-the-trees', 'pancake-race', 'clocks-forward', 'egg-hunt', 'home-job', 'kerb', 'workbench'],
  },
  /** Answers its letters, reads the light by itself on dark evenings, and builds everything on the board. */
  'the other light': {
    robot: { ordersByVan: true, buildsPlans: true },
    playsOn: true,
    moments: ['puzzle', 'plans-board', 'from-away', 'half-a-slide', 'all-the-plans', 'letter', 'postcard', 'other-light', 'boat', 'friday'],
  },
  'everything there is': {
    robot: { answer: 0, goesDownTheLine: true, goesToTheBeach: true, tooBusyForStrangers: true },
    moments: ['tide-line', 'belt', 'side-quests', 'railcar', 'much-rattling', 'nether-creak', 'ferry', 'flag', 'mill-wheel', 'great-wobbling', 'cable-car', 'wobbling-last'],
    // The last village is more than anybody gets through before the light is on.
    playsOn: true,
  },
  /** Never misses a kerb day, and makes something for everybody out of what comes of it. */
  'a drawing of everything': {
    robot: { takesThingsApart: true, givesThings: true },
    moments: ['notice-board', 'pats-step', 'a-present'],
  },
  /** Mends whatever it comes across, so its own house is right before long, and everybody comes round. */
  'everything broken': {
    robot: { looksIntoThings: true },
    moments: ['housewarming'],
    playsOn: true,
  },
}

/** With this in your pocket and nobody talking, somewhere down the line. */
const inVillageWith = (part: string, room: RoomId) => ({ save, room: here, line, page, isRiding }: Shown) => here === room && line === null && page === null && !isRiding && save.carrying.some(isForJob(part))
const inTheCreakWith = (part: string, room: RoomId = 'nether-creak') => inVillageWith(part, room)
const leftIn = (id: VillageId, { save }: Shown) => partsOf(villageCalled(id)).filter(part => !isPutRight(village, save, part))
const toFit = (part: string) => (game: Player) => standAtThing(game, ({ use }) => use.kind === 'part' && use.part === part)

/** It gets there after tea. Going first thing, there is a day to look round in. Whoever says hello as you step off has said it. */
function onFirstRailcarTo(id: VillageId): PlayedOn {
  return {
    when: ({ save, room, line, page, isRiding }) => line === null && page === null && !isRiding && !isVillage(rooms[room].area) && save.minute < 10 * 60 && canRide(save, id) && !hasBeenTo(save, id),
    then: ({ session, shown, pass }) => {
      session.catchRailcar(id)
      for (let frame = 0; frame < 60 * 60 && shown().room !== id; frame++) {
        if (shown().line)
          session.pressA()
        pass(1 / 60)
      }
      // A does nothing until it is light again.
      pass(1)
    },
  }
}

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
  // A robot has no date to make a puzzle from, so it never opens the tin.
  'puzzle': {
    when: shown => shown.save.minute === DAY_STARTS && shown.room === 'bedroom' && isTinHere(shown.save),
    then: ({ goTo, listen }) => {
      listen()
      goTo(rooms.bedroom.things.find(({ id }) => id === 'puzzle-tin')!.at[0]!)
    },
  },
  /**
   * The robot is on its way there with the last of what it has printed. This puts all the money in, and leaves the prints in
   * the bag. The money is a present: whether the robot has it on that very walk goes by how the whole game went before.
   */
  'half-a-slide': {
    when: ({ save, room, line, page }) => room === 'street' && line === null && page === null && !isBuilt(save, 'slide') && printsToFind(save, findPlan('slide')) > 0 && printsInYourBag(save, findPlan('slide')) === printsToFind(save, findPlan('slide')),
    then: ({ session, goTo }) => {
      goTo(rooms.street.things.find(({ id }) => id === 'plan-slide')!.at[0]!)
      session.act((before) => {
        const money = moneyToFind(before, findPlan('slide'))
        return putInto({ ...before, cash: before.cash + money }, 'slide', { money })
      })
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
  /** It opens these the moment it gets there. */
  'notice-board': { when: ({ save, page }) => page?.kind === 'board' && save.cards.some(card => readyFor(save, card) >= card.count), then: ({ session }) => session.closePage() },
  /** On its way out that morning, before the notice board has had any of it. */
  'pats-step': {
    when: shown => isFree(shown) && pitchToday(shown.save)?.area === 'street' && shown.save.minute < NOON && toSell(shown.save) >= 2,
    then: (game) => {
      const { session, listen, goTo } = game
      goAt(game, NOON, 'street')
      listen()
      goTo(rooms.street.things.find(({ id }) => id === 'step-stall')!.at[0]!)
      session.closePage()
    },
  },
  'nether-creak': onFirstRailcarTo('nether-creak'),
  'great-wobbling': onFirstRailcarTo('great-wobbling'),
  /** It taps the car from wherever it is, and has gone up before it has stopped. */
  'cable-car': {
    when: ({ room, save, line, page, isRiding }) => room === 'great-wobbling' && line === null && page === null && !isRiding && save.minute < 15 * 60 && !hasStrap(save) && isMorwennaDriving(village, save) && !save.seen.includes('about-the-top'),
    then: game => standUnder(game, rooms['great-wobbling'].doors.find(({ rides }) => rides)!.at[0]!),
  },
  /** The braces are what the story ends with, and there can still be a job or two to do after them, so it is whichever is last. */
  'wobbling-last': {
    when: (shown) => {
      const [last, another] = leftIn('great-wobbling', shown)
      return last !== undefined && another === undefined && inVillageWith(last, ROOM_OF[last]!)(shown)
    },
    then: game => toFit(leftIn('great-wobbling', game.shown())[0]!)(game),
  },
  /** It walks round by the bridge, and has everything in as soon as it is beside it. Osk is there for a good while yet. */
  'ferry': {
    when: shown => inTheCreakWith('oar-collar')(shown) && shown.at.x < 13 && isOnTheStage(shown) && isOnTheStage({ ...shown, save: { ...shown.save, minute: shown.save.minute + 30 } }),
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
