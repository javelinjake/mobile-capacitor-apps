import type { Stop } from './types'
import { NUT_CLICKS } from './numbers'
import { isAway, nutNeeds, settle, turnedBy } from './play'

export type NutState = 'tight' | 'loosening' | 'off' | 'loose' | 'tightening' | 'green'

/** What there is to see, hear and feel at a moment. */
export interface Look {
  stop: Stop
  /** What the clock says. */
  clock: number
  /** 0 on the ground, 1 right up. */
  height: number
  nut: { state: NutState, share: number, clicks: number }
  /** The tyre by the hub, and how far off it is from 0 to 1. The old one is gone at 1. */
  tyre: { kind: 'old' | 'new', away: number }
  isPenalty: boolean
}

const share = (part: number, whole: number) => Math.min(1, Math.max(0, part / whole))

function nutAt(stop: Stop, now: number): Look['nut'] {
  const { job, jobs } = stop
  const needs = nutNeeds(stop)
  if (needs !== undefined) {
    // A lost wheel stops where it was. Otherwise the gun is still turning.
    const done = share(turnedBy(stop, stop.lost ? stop.lost.at : now), needs)
    const isTurning = done > 0 && stop.gunSince !== null && !stop.lost
    const clicks = Math.floor(done * NUT_CLICKS)
    return job === 'nutOff' ? { state: isTurning ? 'loosening' : 'tight', share: done, clicks } : { state: isTurning ? 'tightening' : 'loose', share: done, clicks }
  }
  if (job === 'swap')
    return { state: 'off', share: 0, clicks: 0 }
  // Practising the end of a stop, the new wheel is already on and its nut is not.
  if (job === 'jackUp')
    return { state: jobs.includes('nutOff') ? 'tight' : 'loose', share: 0, clicks: 0 }
  return { state: 'green', share: 1, clicks: NUT_CLICKS }
}

function tyreAt({ job, jobs, go, oldOffSince, newOnSince }: Stop, now: number): Look['tyre'] {
  if (newOnSince !== null)
    return { kind: 'new', away: 1 - share(now - newOnSince, go.tyre) }
  if (oldOffSince !== null)
    return { kind: 'old', away: share(now - oldOffSince, go.tyre) }
  const isOld = jobs.includes('swap') && (job === 'jackUp' || job === 'nutOff' || job === 'swap')
  return { kind: isOld ? 'old' : 'new', away: 0 }
}

function heightAt({ go, job, jackSince, upAt, clearAt, droppedAt, gunSince, gunOffAt, lost }: Stop, now: number): number {
  if (lost)
    return 1 - share(now - lost.at, go.jackDown)
  if (job === 'away')
    return 0
  if (droppedAt !== null && gunSince === null)
    return 1 - share(now - Math.max(droppedAt, gunOffAt), go.jackDown)
  if (upAt !== null)
    return 1
  return jackSince === null ? 0 : share(now - Math.max(jackSince, clearAt), go.jackUp)
}

/**
 * The stop as it stands at a moment, for drawing. It changes nothing: a touch that turns up later but happened earlier is
 * still played from where the last touch left things.
 */
export function look(stop: Stop, now: number): Look {
  const at = Math.round(now)
  const settled = settle(stop, at)
  const total = Object.values(settled.splits).reduce((sum, part) => sum + part, 0)
  return {
    stop: settled,
    clock: isAway(settled) ? total : settled.lost ? settled.lost.at : Math.max(0, at),
    height: heightAt(settled, at),
    nut: nutAt(settled, at),
    tyre: tyreAt(settled, at),
    isPenalty: settled.clearAt > at && at >= 0,
  }
}
