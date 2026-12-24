import type { Go, Job, LostWheel, Stop, StopOptions, Touch } from './types'
import { NUMBERS, NUT_CLICKS } from './numbers'
import { JOBS } from './types'

/** A car on its way in, with nobody touching anything. */
export function newStop(go: Go, { jobs = JOBS, isForgiving = false }: StopOptions = {}): Stop {
  return {
    go,
    jobs,
    isForgiving,
    job: jobs[0] ?? 'away',
    startedAt: 0,
    at: Number.NEGATIVE_INFINITY,
    clearAt: 0,
    jackSince: null,
    upAt: null,
    droppedAt: null,
    gunSince: null,
    gunOffAt: 0,
    turned: 0,
    swipes: [],
    oldOffSince: null,
    newOnSince: null,
    refusedAt: null,
    splits: {},
  }
}

export const isAway = ({ job }: Stop) => job === 'away'
export const isOver = (stop: Stop) => isAway(stop) || stop.lost !== undefined

/** The whole time, once the car is away. The five parts added up, so they always agree. */
export function timeOf({ job, splits }: Stop): number | undefined {
  return job === 'away' ? Object.values(splits).reduce((sum, part) => sum + part, 0) : undefined
}

/** How long the nut being worked on needs the gun for, if there is one. */
export function nutNeeds({ job, go }: Stop): number | undefined {
  return job === 'nutOff' ? go.nutOff : job === 'nutOn' ? go.nutOn : undefined
}

/** When this hold of the gun started to turn the nut: not before the car is up, or before there is a nut to turn. */
export function bitesAt({ gunSince, startedAt, upAt }: Stop): number | undefined {
  return gunSince === null || upAt === null ? undefined : Math.max(gunSince, startedAt, upAt)
}

/** How long the gun has spent on this nut by a moment, all holds together. */
export function turnedBy(stop: Stop, at: number): number {
  const from = bitesAt(stop)
  return stop.turned + (from === undefined ? 0 : Math.max(0, at - from))
}

function finish(stop: Stop, job: Job, at: number): Stop {
  return {
    ...stop,
    job: stop.jobs[stop.jobs.indexOf(job) + 1] ?? 'away',
    startedAt: at,
    turned: 0,
    splits: { ...stop.splits, [job]: at - stop.startedAt },
  }
}

interface Happening { at: number, then: (at: number) => Stop }

/** The next thing the machine does if no finger moves, and when. */
function nextHappening(stop: Stop): Happening | undefined {
  const { go, job, jackSince, upAt, droppedAt, gunSince, gunOffAt, clearAt, swipes, oldOffSince, newOnSince } = stop

  if (jackSince !== null && upAt === null) {
    return {
      at: Math.max(jackSince, clearAt) + go.jackUp,
      then: at => job === 'jackUp' ? finish({ ...stop, upAt: at }, job, at) : { ...stop, upAt: at },
    }
  }

  const needs = nutNeeds(stop)
  const from = bitesAt(stop)
  if (needs !== undefined)
    return from === undefined ? undefined : { at: from + needs - stop.turned, then: at => finish(stop, job as Job, at) }

  if (job === 'swap') {
    if (newOnSince !== null)
      return { at: newOnSince + go.tyre, then: at => finish(stop, job, at) }
    if (oldOffSince !== null)
      return swipes[1] === undefined ? undefined : { at: Math.max(swipes[1], oldOffSince + go.tyre), then: at => ({ ...stop, newOnSince: at }) }
    // The tyre cannot come off round the gun, so a quick swipe waits for it.
    return swipes[0] === undefined || gunSince !== null ? undefined : { at: Math.max(swipes[0], gunOffAt), then: at => ({ ...stop, oldOffSince: at }) }
  }

  // The car comes down once the jack is let go and the gun is out of the way.
  if (job === 'jackDown' && droppedAt !== null && gunSince === null)
    return { at: Math.max(droppedAt, gunOffAt) + go.jackDown, then: at => finish(stop, job, at) }
  return undefined
}

/**
 * Everything the machine has done by a moment, with the fingers where they are. Each thing happens at its own exact time,
 * however late anybody looks, so a slow screen and a fast one agree.
 */
export function settle(stop: Stop, now: number): Stop {
  let settled = stop
  for (;;) {
    const next = isOver(settled) ? undefined : nextHappening(settled)
    if (!next || next.at > now)
      return settled
    settled = next.then(next.at)
  }
}

/** How long the jack was still needed, if every finger did the right thing from here on. */
function machineTimeLeft(stop: Stop, at: number): number {
  const { go, job, oldOffSince, newOnSince } = stop
  if (job === 'nutOn')
    return go.nutOn - turnedBy(stop, at)
  if (job === 'swap')
    return (newOnSince !== null ? newOnSince + go.tyre - at : oldOffSince !== null ? Math.max(0, oldOffSince + go.tyre - at) + go.tyre : 2 * go.tyre) + go.nutOn
  return go.nutOff - turnedBy(stop, at) + 2 * go.tyre + go.nutOn
}

function loseWheel(stop: Stop, at: number): LostWheel {
  const early = machineTimeLeft(stop, at)
  const during = stop.job as LostWheel['during']
  const clicksLeft = during === 'nutOn' ? Math.ceil(early / (stop.go.nutOn / NUT_CLICKS)) : NUT_CLICKS
  return { at, during, early, would: at + early + stop.go.jackDown, clicksLeft }
}

function letGoOfJack(stop: Stop, at: number): Stop {
  const { job } = stop
  if (stop.jackSince === null)
    return stop
  if (job === 'jackDown')
    return { ...stop, jackSince: null, droppedAt: at }
  const isSafe = job === 'jackUp' || stop.isForgiving || (job === 'nutOff' && turnedBy(stop, at) === 0)
  if (isSafe)
    return { ...stop, jackSince: null, upAt: null, turned: nutNeeds(stop) === undefined ? 0 : turnedBy(stop, at) }
  return { ...stop, jackSince: null, lost: loseWheel(stop, at) }
}

function touchJack(stop: Stop, { kind, at }: Touch): Stop {
  if (kind === 'up')
    return letGoOfJack(stop, at)
  if (stop.jackSince !== null)
    return stop
  // Grabbed again before the car started down, because the gun was still on it.
  return { ...stop, jackSince: at, droppedAt: null }
}

function touchGun(stop: Stop, { kind, at }: Touch): Stop {
  if (kind === 'down')
    return stop.gunSince === null ? { ...stop, gunSince: at } : stop
  if (stop.gunSince === null)
    return stop
  return { ...stop, gunSince: null, gunOffAt: at, turned: nutNeeds(stop) === undefined ? 0 : turnedBy(stop, at) }
}

function swipeTyre(stop: Stop, at: number): Stop {
  if (stop.job === 'swap' && stop.upAt !== null)
    return stop.swipes.length < 2 ? { ...stop, swipes: [...stop.swipes, at] } : stop
  return stop.job === 'jackUp' || stop.job === 'nutOff' ? { ...stop, refusedAt: at } : stop
}

/**
 * One touch. There is no clock in here: the time is the touch’s own, so what a stop is worth depends on what the fingers
 * did and nothing else.
 */
export function play(stop: Stop, touch: Touch): Stop {
  // Phones hand touches over in order. One that is not cannot undo what has happened since.
  const at = Math.max(Math.round(touch.at), stop.at)
  const settled = settle(stop, at)
  if (isOver(settled))
    return settled === stop ? stop : settled
  const isTooSoon = at < 0 && touch.kind === 'down'
  const ready = { ...settled, at, ...(isTooSoon ? { clearAt: NUMBERS.tooSoon } : {}) }
  const next = { ...touch, at }
  if (touch.pad === 'jack')
    return touchJack(ready, next)
  return touch.pad === 'gun' ? touchGun(ready, next) : swipeTyre(ready, at)
}

export const playAll = (stop: Stop, touches: readonly Touch[]): Stop => touches.reduce(play, stop)
