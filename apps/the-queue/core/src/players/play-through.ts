import type { Queue } from '../rules/queue'
import type { Player } from './players'
import { LAST_PLACE } from '../content/places'
import { TAP } from '../numbers'
import { buy, canAfford, comeBack, newQueue, onSale, play, rumourHere, spread, tap, waveOn } from '../rules'

export interface PlayThrough {
  name: string
  /** Time played, in minutes. */
  minutes: number
  /** 1 is the day they started. */
  day: number
  /** The longest anybody waited to buy something, in minutes. */
  longestWait: number
  /** Minutes played on getting to each place after the first. */
  places: number[]
  bought: number
  end: Queue
}

const HOUR = 60 * 60
const DAY = 24 * HOUR
const PAID = { paid: true }
/** Nobody takes this long. It only stops a rule that has been broken from running for ever. */
const GIVE_UP_AFTER = 100 * HOUR

/** How long until the next sitting starts, in seconds, from a moment on the clock. */
function untilNextSitting(clock: number, startAt: number[]): number {
  const today = Math.floor(clock / DAY) * DAY
  const starts = [...startAt, startAt[0]! + 24].map(hour => today + hour * HOUR)
  return starts.find(start => start > clock)! - clock
}

/** Plays from three people to all the way round, or to an earlier place. `step` is how often the rules run, in seconds. */
export function playThrough(player: Player, step = 0.5, until = LAST_PLACE): PlayThrough {
  const sittings = player.sittings
  const firstDay = (sittings?.startAt[0] ?? 0) * HOUR
  let clock = firstDay
  let sittingFor = 0
  let sinceTap: number = TAP.everySeconds
  let lastBought = 0
  let longestWait = 0
  let q = newQueue(0)

  while (q.place < until && q.played < GIVE_UP_AFTER) {
    q = play(q, step, PAID)
    clock += step
    sittingFor += step
    sinceTap += step
    // Ten steps of 0.1 don't quite add up to 1, so near enough counts as a second.
    if (player.taps && sinceTap > TAP.everySeconds - step / 2) {
      q = tap(q, TAP.everySeconds, PAID)
      sinceTap = 0
    }
    if (rumourHere(q) && player.spreads(q))
      q = spread(q)
    for (let sale = onSale(q); sale.length > 0 && canAfford(q, player.wants(sale)); sale = onSale(q)) {
      q = buy(q, player.wants(sale).id)
      longestWait = Math.max(longestWait, q.played - lastBought)
      lastBought = q.played
    }
    if (sittings && sittingFor >= sittings.minutes * 60 && q.place < until) {
      const away = untilNextSitting(clock, sittings.startAt)
      q = waveOn(comeBack(q, away), PAID)
      clock += away
      sittingFor = 0
    }
  }

  return {
    name: player.name,
    minutes: q.played / 60,
    day: Math.floor(clock / DAY) + 1,
    longestWait: longestWait / 60,
    places: q.reached.slice(1).map(seconds => seconds / 60),
    bought: q.bought.length,
    end: q,
  }
}
