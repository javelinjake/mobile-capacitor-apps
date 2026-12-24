import type { Save, Settings, Side } from '@ld/any-other-business-core'
import { clearProgress, decideMotion, monthOf, monthsInTheChair, MOTIONS, nextPage, stand } from '@ld/any-other-business-core'
import { game } from './save/game'
import { setAnalyticsConsent, telemetry } from './services/telemetry'

/**
 * Everything a player can do to the game. The rules are in core; this puts their answer in the save and counts it, if
 * counting is allowed.
 */

function newSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0]!
}

export function startTerm() {
  game.change(save => stand(MOTIONS, save, newSeed()))
  telemetry.track('term_started', { term: game.getView().save.term?.number ?? 1 })
}

export function vote(side: Side) {
  const before = game.getView().save.term
  game.change(save => decideMotion(MOTIONS, save, side))
  const after = game.getView().save.term
  if (!before || !after || before === after)
    return
  telemetry.track('motion_decided', { id: before.current, side })
  if (after.ending)
    telemetry.track('term_ended', { ending: after.ending, months: monthsInTheChair(after.count) })
  else if (monthOf(after.count) !== monthOf(before.count))
    telemetry.track('month_reached', { month: monthOf(after.count) })
}

/** On from the minutes, or from The Echo. */
export function turnThePage() {
  game.change(save => nextPage(MOTIONS, save))
}

export function changeSetting<Key extends keyof Settings>(setting: Key, value: Settings[Key]) {
  game.change((save: Save) => ({ ...save, settings: { ...save.settings, [setting]: value } }))
  telemetry.track('setting_changed', { setting })
}

/** Yes or no to anonymous counts. The answer is applied first, so a no is never counted itself. */
export function allowCounting(isAllowed: boolean) {
  void setAnalyticsConsent(isAllowed)
  changeSetting('shareCounts', isAllowed)
}

export function forgetEverything() {
  game.change(clearProgress)
}
