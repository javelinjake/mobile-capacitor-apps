import type { UpgradeOnSale } from './buy'
import type { Queue } from './queue'
import { AWAY, REMINDER } from '../numbers'
import { buy, onSale } from './buy'
import { comeBack } from './grow'
import { isOnDoorstep } from './queue'

/** What While you were away says, kept until it has been read. */
export interface AwayCard {
  /** How long they were gone, however much of it counted. */
  seconds: number
  people: number
  money: number
  /** The queue stopped just short of the next place. */
  onDoorstep: boolean
}

/** Adds one stretch away to what hasn't been read yet. Nothing is said about a short one. */
export function awayCard(before: Queue, after: Queue, seconds: number, unread: AwayCard | null): AwayCard | null {
  if (!unread && seconds < AWAY.cardAfterSeconds)
    return null
  return {
    seconds: seconds + (unread?.seconds ?? 0),
    people: after.people - before.people + (unread?.people ?? 0),
    money: after.money - before.money + (unread?.money ?? 0),
    onDoorstep: isOnDoorstep(after),
  }
}

export interface Reminder {
  upgrade: UpgradeOnSale
  /** Seconds after leaving. */
  after: number
}

/** What they'll be able to afford while they're away that they can't now, soonest first: a day's reminders at most. */
export function remindersFor(q: Queue): Reminder[] {
  const reminders: Reminder[] = []
  let waiting = onSale(q).filter(upgrade => q.money < upgrade.price)
  let now = q
  for (let minute = 1; minute <= AWAY.mostSteps && waiting.length > 0 && reminders.length < REMINDER.mostADay; minute++) {
    now = comeBack(now, AWAY.stepSeconds)
    const ready = waiting.filter(upgrade => now.money >= upgrade.price)
    reminders.push(...ready.map(upgrade => ({ upgrade, after: minute * AWAY.stepSeconds })))
    waiting = waiting.filter(upgrade => !ready.includes(upgrade))
  }
  return reminders.slice(0, REMINDER.mostADay)
}

/** Buys everything there's money for, cheapest first. For the testing panel. */
export function buyAll(q: Queue): Queue {
  const next = onSale(q)[0]
  const after = next ? buy(q, next.id) : q
  return after === q ? q : buyAll(after)
}
