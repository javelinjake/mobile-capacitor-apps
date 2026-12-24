import type { Game } from '@ld/treble-top-core'
import { landlordsBeaten, nightPlayed, nightStarted, runPlayed, runStarted } from '@ld/treble-top-core'
import { telemetry } from '@/lib/services/telemetry'
import { anySeed, game } from './game'

/** Counts what has just happened in a run, from how it was before and how it is now. */
function count(before: Game, now: Game) {
  const picked = now.run.mats.length > before.run.mats.length ? now.run.mats.at(-1) : undefined
  if (picked)
    telemetry.track('mat_picked', { mat: picked, from: before.offer.join(' ') })
  if (now.stage === 'lost' && before.stage !== 'lost')
    telemetry.track('match_lost', { match: now.run.match + 1, short: now.match.target - now.match.score })
  const beaten = landlordsBeaten(now)
  if (beaten.length > landlordsBeaten(before).length)
    telemetry.track('landlord_beaten', { landlord: beaten.at(-1)! })
}

/** A new run, from The Anchor. Whatever was being played is gone, so ask first. */
export function startRun() {
  game.change(save => runStarted(save, anySeed()))
  telemetry.track('run_started', { tonight: false })
}

/** Writes down a dart, a mat or a step up to the oche. */
export function playRun(now: Game) {
  const before = game.getView().save.play?.game
  if (before)
    count(before, now)
  game.change(save => runPlayed(save, now))
}

export function startNight(date: string) {
  if (!game.getView().save.nights[date])
    telemetry.track('run_started', { tonight: true })
  game.change(save => nightStarted(save, date))
}

export function playNight(date: string, now: Game) {
  const before = game.getView().save.nights[date]?.game
  if (before)
    count(before, now)
  game.change(save => nightPlayed(save, date, now))
}
