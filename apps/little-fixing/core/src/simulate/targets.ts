import type { Village } from '../rules/types'
import type { Kind } from './kinds'
import type { Played } from './play'
import { DAYS_IN_A_MONTH } from '../rules/calendar'
import { mostSpentOn } from './activities'
import { workingIn } from './business'
import { grid } from './columns'
import { daysWithEnoughOpen, daysWithSomethingNew, daysWithSomethingToDo, stalest } from './diary'
import { BUYS_AND_FILLS, DOES_EVERY_QUEST, GOES_DOWN_THE_LINE, HALF_THE_BOXES, KINDS, LAZY, TAKES_THINGS_APART } from './kinds'
import { median } from './table'

/** What the finished game is held to, from the plan’s own table. `pnpm simulate` fails when one is missed. */

const TARGETS = {
  may: [50, 75],
  lightOn: [43, 52],
  daysWithSomethingNew: 0.9,
  dullDaysRunning: 1,
  open: [3, 9],
  daysWithThatManyOpen: 0.8,
  walking: 1 / 3,
  onOneThing: 1 / 4,
  idleMinutes: 10,
  everythingBoughtBy: 45,
  lastPrinterBusy: 1 / 4,
  lazyIsLaterBy: 6,
  questsAreLaterBy: 3,
} as const

/** One kind of player, over all of their games. */
export interface Measured {
  kind: Kind
  games: number
  finished: number
  /** Minutes, with the reading in. The middle game. */
  may: number
  /** The fewest days of May with something to do on them, in any village. */
  busyInMay: number
  /** The day of the light: the soonest, the middle one and the latest. */
  light: [number, number, number]
  /** Shares of the days up to the light, in the middle game. */
  somethingNew: number
  enoughOpen: number
  /** The most in any game, and so are the next two. */
  dullDaysRunning: number
  moreOfTheSame: number
  idleMinutes: number
  walking: number
  /** Whatever took most of the time up to the light, besides getting about. */
  mostlyOn: string
  onOneThing: number
  /** The latest anybody had one of everything. Never, for somebody who did not. */
  boughtAll: number
  /** How often the last printer to be bought had something on. */
  lastPrinter: number
}

const theLight = ({ save }: Played) => save.fitted['lens-gear']?.day ?? Number.POSITIVE_INFINITY

export function measure(village: Village, kind: Kind, games: readonly Played[], reading: number): Measured {
  const middle = (of: (game: Played) => number) => median(games.map(of))
  const most = (of: (game: Played) => number) => Math.max(...games.map(of))
  const until = (game: Played) => Math.min(theLight(game), game.save.day)
  const spentIn = (game: Played) => game.spentByTheLight ?? game.spent
  const lights = games.map(theLight)
  return {
    kind,
    games: games.length,
    finished: games.filter(({ finished }) => finished).length,
    may: middle(({ may }) => (may + reading) / 60),
    busyInMay: Math.min(...games.map(({ diary }) => daysWithSomethingToDo(diary, DAYS_IN_A_MONTH))),
    light: [Math.min(...lights), median(lights), Math.max(...lights)],
    somethingNew: middle(game => daysWithSomethingNew(game.diary, until(game))),
    enoughOpen: middle(game => daysWithEnoughOpen(game.diary, until(game), TARGETS.open)),
    dullDaysRunning: most(game => stalest(game.diary, until(game))),
    moreOfTheSame: most(({ diary }) => diary.moreOfTheSame),
    idleMinutes: most(({ longestIdle }) => longestIdle / 60),
    walking: middle(({ walking, seconds }) => walking / seconds),
    mostlyOn: mostSpentOn(spentIn(games[0]!)).on,
    onOneThing: middle(game => mostSpentOn(spentIn(game)).share),
    boughtAll: most(({ boughtAll = Number.POSITIVE_INFINITY }) => boughtAll),
    lastPrinter: workingIn(village, games)[village.places.at(-1)!.id]?.at(-1) ?? 0,
  }
}

interface Target {
  what: string
  target: string
  /** Who it is about. Everybody, unless it says. */
  about?: (kind: Kind) => boolean
  now: (one: Measured, everything: Measured) => string
  /** How far over it is. Nothing at all, or less, when it is held. */
  over: (one: Measured, everything: Measured) => number
}

const percent = (share: number) => `${Math.round(share * 100)}%`
const isOne = (...kinds: Kind[]) => ({ name }: Kind) => kinds.some(kind => kind.name === name)
/** Lays boxes out by hand and has something to ride. The walks are as long for anybody else, with less in between them. */
const doesABitOfEverything = ({ parts, plates, boxes, without, takesTram }: Kind) => parts === 'all' && plates === 'well' && !boxes && without.length === 0 && takesTram

const targetList: Target[] = [
  {
    what: 'The free month, for somebody new',
    target: '50 to 75 minutes',
    // Seeing to every card on the board, or every favour, is a minute or two more, and nobody has to.
    about: isOne(KINDS[0]!, TAKES_THINGS_APART),
    now: ({ may }) => `${Math.round(may)} minutes`,
    over: ({ may }) => Math.max(may - TARGETS.may[1], TARGETS.may[0] - may),
  },
  {
    what: 'Something to do in the free month',
    target: 'On all seven days',
    now: ({ busyInMay }) => `${busyInMay} days`,
    over: ({ busyInMay }) => DAYS_IN_A_MONTH - busyInMay,
  },
  {
    what: 'The light comes on',
    target: 'Day 43 to 52',
    now: ({ light }) => `day ${light[0]} to ${light[2]}`,
    over: ({ light }) => Math.max(TARGETS.lightOn[0] - light[0], light[2] - TARGETS.lightOn[1]),
  },
  {
    what: 'Every game finishes',
    target: 'All of them',
    now: ({ finished, games }) => `${finished} of ${games}`,
    over: ({ finished, games }) => games - finished,
  },
  {
    what: 'Days with something new, up to the light',
    target: '9 in 10',
    now: ({ somethingNew }) => percent(somethingNew),
    over: ({ somethingNew }) => TARGETS.daysWithSomethingNew - somethingNew,
  },
  {
    what: 'Days running with nothing new',
    target: 'Never two',
    now: ({ dullDaysRunning }) => String(dullDaysRunning),
    over: ({ dullDaysRunning }) => dullDaysRunning - TARGETS.dullDaysRunning,
  },
  {
    what: 'Three to nine jobs open at once',
    target: '8 days in 10',
    // The villages down the line are half of what there is to have open.
    about: isOne(GOES_DOWN_THE_LINE),
    now: ({ enoughOpen }) => percent(enoughOpen),
    over: ({ enoughOpen }) => TARGETS.daysWithThatManyOpen - enoughOpen,
  },
  {
    what: 'The same skill three jobs running, with nothing else open',
    target: 'Never',
    now: ({ moreOfTheSame }) => String(moreOfTheSame),
    over: ({ moreOfTheSame }) => moreOfTheSame,
  },
  {
    what: 'Time walking',
    target: 'Under a third',
    about: doesABitOfEverything,
    now: ({ walking }) => percent(walking),
    over: ({ walking }) => walking - TARGETS.walking,
  },
  {
    what: 'Time on any one thing, up to the light',
    target: 'Under a quarter',
    now: ({ onOneThing, mostlyOn }) => `${percent(onOneThing)}, ${mostlyOn}`,
    over: ({ onOneThing }) => onOneThing - TARGETS.onOneThing,
  },
  {
    what: 'Longest wait with nothing at all to do',
    target: '10 minutes',
    now: ({ idleMinutes }) => `${idleMinutes.toFixed(1)} minutes`,
    over: ({ idleMinutes }) => idleMinutes - TARGETS.idleMinutes,
  },
  {
    what: 'Everything bought, on half the boxes',
    target: 'By day 45',
    about: isOne(HALF_THE_BOXES),
    now: ({ boughtAll }) => Number.isFinite(boughtAll) ? `day ${boughtAll}` : 'never',
    over: ({ boughtAll }) => boughtAll - TARGETS.everythingBoughtBy,
  },
  {
    what: 'The last printer there is to buy',
    target: 'Busy a quarter of the time',
    about: isOne(BUYS_AND_FILLS),
    now: ({ lastPrinter }) => percent(lastPrinter),
    over: ({ lastPrinter }) => TARGETS.lastPrinterBusy - lastPrinter,
  },
  {
    what: 'Always pressing the lazy button',
    target: 'No more than 6 days later',
    about: isOne(LAZY),
    now: ({ light }, everything) => `${light[1] - everything.light[1]} days`,
    over: ({ light }, everything) => light[1] - everything.light[1] - TARGETS.lazyIsLaterBy,
  },
  {
    what: 'Doing every side quest',
    target: 'No more than 3 days later',
    about: isOne(...DOES_EVERY_QUEST),
    now: ({ light }, everything) => `${light[1] - everything.light[1]} days`,
    over: ({ light }, everything) => light[1] - everything.light[1] - TARGETS.questsAreLaterBy,
  },
]

export interface Checked {
  what: string
  target: string
  /** Whoever is nearest to missing it, or has missed it by most. */
  who: string
  now: string
  isHeld: boolean
}

/** Every target, by whoever does worst at it. The first of them is somebody who does everything, to hold the others up against. */
export function checkTargets(all: readonly [Measured, ...Measured[]]): Checked[] {
  const [everything] = all
  return targetList.flatMap(({ what, target, about = () => true, now, over }) => {
    const them = all.filter(({ kind }) => about(kind))
    if (them.length === 0)
      return []
    const worst = them.reduce((most, one) => over(one, everything) > over(most, everything) ? one : most)
    // Shares are worked out in fractions, and a hair over is not over.
    return [{ what, target, who: worst.kind.name, now: now(worst, everything), isHeld: over(worst, everything) < 1e-9 }]
  })
}

export function checkedTable(checked: readonly Checked[]): string {
  return grid([['Targets for the finished game', 'Target', 'Now', 'Held', 'Whoever does worst'], ...checked.map(({ what, target, now, isHeld, who }) => [what, target, now, isHeld ? 'yes' : 'NO', who])])
}
