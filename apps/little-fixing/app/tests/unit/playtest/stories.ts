import type { playerOf } from '../play'
import type { RobotOptions } from '../robot'
import type { MomentId } from '@/features/playtest/moments'
import type { Shown } from '@/game/shown'
import { arePlansOut, canPlay, DAYS_IN_A_MONTH, findPlan, GAMES, isBuilt, messageWaiting, onTheStep, printsInYourBag, properlyDark, putInto, questsOffered, questTaken, rooms, underWay, village } from '@ld/little-fixing-core'
import { goToTomorrow } from '@/features/playtest/helpers'

type Player = ReturnType<typeof playerOf>
const EVENING = 18 * 60
const LATE = 20 * 60

/** A robot, and the moments it is the one to get to. */
export interface Story {
  robot: RobotOptions
  /** Carries on after the ending, for as long as it takes. */
  playsOn?: true
  /** The nights after the ending are slept through, as far as the last of these. */
  moments: MomentId[]
}

export const STORIES: Record<string, Story> = {
  /** Says "Not now" to everybody and never goes down the line, so that there is all of it still to do after the ending. */
  'only the story': {
    robot: { ordersByVan: true },
    moments: ['box', 'last-free-evening', 'after-the-ticket', 'june', 'parcel', 'july', 'which-way-up', 'pier-evening', 'august', 'no-hole', 'september', 'october', 'things-that-move', 'november', 'last-piece', 'after-the-light', 'december', 'january', 'february', 'march', 'april'],
  },
  /** Answers its letters, reads the light by itself on dark evenings, and builds everything on the board. */
  'the other light': {
    robot: { ordersByVan: true, buildsPlans: true },
    playsOn: true,
    moments: ['plans-board', 'half-a-slide', 'all-the-plans', 'letter', 'other-light', 'boat', 'friday'],
  },
  'everything there is': {
    robot: { answer: 0, goesDownTheLine: true, goesToTheBeach: true },
    moments: ['tide-line', 'belt', 'side-quests', 'railcar', 'much-rattling'],
  },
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
