import type { Facing, Happened, Move, SealedDay, StallView } from '@ld/flea-market-core'
import { canDoNextJob, faced, fairFaced, fairOpened, fairPackedUp, fairTapped, firstGame, jobPaidFor, JOBS, lookAt, morningCame, newSave, nextJob, packedUp, playFair, resultOf, stallOpened, tapped } from '@ld/flea-market-core'
import { telemetry } from '@/lib/services/telemetry'
import { anySeed, game } from './game'

/** Everything a player can do, each written to the phone before the screen shows it. */

/** What came of a tap, and how the stall stands after it. */
export interface Tapped { happened: Happened, view: StallView }

const NOTHING: Happened = { kind: 'nothing' }

/** One finished bit of haggling, and who it was with. */
function countHaggle(happened: Happened) {
  if (happened.kind === 'sold')
    telemetry.track('haggle_done', { who: happened.sale.who, how: happened.sale.isFirstOffer ? 'first offer' : 'pushed' })
  else if (happened.kind === 'gone')
    telemetry.track('haggle_done', { who: happened.who, how: 'gone' })
}

/** Opens the stall, or goes back to it. */
export function openStall() {
  game.change(save => stallOpened(save, save.game || firstGame(anySeed())))
}

export function tapStall(move: Move): Tapped {
  let happened = NOTHING
  game.change((save) => {
    const after = tapped(save, move)
    happened = after.happened
    return after.save
  })
  countHaggle(happened)
  return { happened, view: lookAt(game.getView().save.today!) }
}

export function faceStall(facing: Facing | null) {
  game.change(save => faced(save, facing))
}

export function packUpStall() {
  game.change(packedUp)
  const { night } = game.getView().save
  if (night)
    telemetry.track('day_done', { day: night.day, sales: night.sales, walked: night.walked })
}

/** Pays for the next job on the hall. Says which it was, or null if it could not be done. */
export function payForJob() {
  const { save } = game.getView()
  const job = nextJob(save)
  if (!job || !canDoNextJob(save))
    return null
  game.change(jobPaidFor)
  telemetry.track('job_done', { job: job.id, day: save.day })
  if (job === JOBS.at(-1))
    telemetry.track('finished', { days: save.day })
  return job
}

export function startTomorrow() {
  game.change(morningCame)
}

/** The one go at a Sunday, or back to it. */
export function openFair(date: string) {
  game.change(save => fairOpened(save, date))
}

/** `day` is how the fair stands, from playing everything done so far. */
export function tapFair(date: string, day: SealedDay, move: Move): Tapped {
  let after = { day, happened: NOTHING }
  game.change((save) => {
    const { save: next, ...rest } = fairTapped(save, date, day, move)
    after = rest
    return next
  })
  countHaggle(after.happened)
  return { happened: after.happened, view: lookAt(after.day) }
}

export function faceFair(date: string, facing: Facing | null) {
  game.change(save => fairFaced(save, date, facing))
}

export function packUpFair(date: string) {
  game.change(save => fairPackedUp(save, date))
  const day = playFair(date, game.getView().save.fairs[date]?.moves ?? [])
  if (day) {
    const { sold, walked } = resultOf(day)
    telemetry.track('fair_done', { sales: sold, walked })
  }
}

/** Day one again. What was bought, what was joined and how the game is set up are kept. */
export function startAgain() {
  game.change(({ settings, unlocked, offered, fairs, freeFair, name }) => ({ ...newSave(), settings, unlocked, offered, fairs, freeFair, name }))
}
