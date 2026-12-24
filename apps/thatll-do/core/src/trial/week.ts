import type { Save, TrialWeek } from '../save/save'
import type { TrialGo } from './score'
import { addDays, weekday } from '@ld/utils/date/local-time'
import { TRIAL_GOES } from './score'

/** The Monday of the week a date is in. It names the trial: everyone with the same week gets the same field. */
export function trialWeekOf(date: string): string {
  return addDays(date, -weekday(date))
}

/** The last day of a trial. */
export function lastDayOf(week: string): string {
  return addDays(week, 6)
}

/** What somebody has done this week. Nothing yet, on a Monday morning. */
export function thisWeek(save: Save, week: string): TrialWeek {
  return save.trial?.week === week ? save.trial : { week, begun: 0, goes: [] }
}

export function goesLeft(save: Save, week: string): number {
  return Math.max(0, TRIAL_GOES - thisWeek(save, week).begun)
}

/** A go counts from when it starts, so nobody can walk away from a bad one and try again. */
export function trialBegun(save: Save, week: string): Save {
  if (goesLeft(save, week) === 0)
    return save
  const trial = thisWeek(save, week)
  return { ...save, trial: { ...trial, begun: trial.begun + 1 } }
}

/** Adds the trials the server says were won to the ones already known. A win is never taken away. */
export function trialsWon(save: Save, weeks: readonly string[]): Save {
  const all = [...new Set([...save.trialsWon, ...weeks])].sort()
  return all.length === save.trialsWon.length ? save : { ...save, trialsWon: all }
}

/** Keeps the result of the go under way. A second result for the same go is ignored. */
export function trialDone(save: Save, week: string, result: Omit<TrialGo, 'go'>): { save: Save, go?: TrialGo } {
  const trial = thisWeek(save, week)
  if (trial.begun === 0 || trial.goes.some(({ go }) => go === trial.begun))
    return { save }
  // Whole tenths of a second, so the phone and the server agree to the last digit.
  const go = { go: trial.begun, seconds: Math.round(result.seconds * 10) / 10, lost: result.lost }
  return { save: { ...save, trial: { ...trial, goes: [...trial.goes, go] } }, go }
}
