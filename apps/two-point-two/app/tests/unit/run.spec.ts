import type { Go, Stop } from '@ld/two-point-two-core'
import type { Moment } from '@/features/play/run'
import { goFor, slowGo, timeOf } from '@ld/two-point-two-core'
import { describe, expect, it, vi } from 'vitest'
import { COMING, LEAVING } from '@/features/play/drawing'
import { createRun } from '@/features/play/run'
import { shownFor } from '@/features/play/shown'

const GO = goFor(22)
/** The page had been open for a while, and not a whole number of thousandths. */
const STARTED = 48_213.7

type Step = readonly ['jack' | 'gun' | 'tyre', 'down' | 'up' | 'swipe', number]

/** What a good player does, from the car stopping. Their times are nothing to do with any frame. */
function goodStop(go: Go): Step[] {
  const up = 180.4 + go.jackUp
  const loose = up + 90.3 + go.nutOff
  const off = loose + 60
  const on = off + go.tyre + 150.6
  const green = on + go.tyre + 80 + go.nutOn
  return [
    ['jack', 'down', 180.4],
    ['gun', 'down', up + 90.3],
    ['gun', 'up', loose + 40.2],
    ['tyre', 'swipe', off],
    ['tyre', 'swipe', on],
    ['gun', 'down', on + go.tyre + 80],
    ['gun', 'up', green + 100],
    ['jack', 'up', green + 130.9],
  ]
}

/** Runs a stop on a screen drawing every `frame` milliseconds, with each touch at its own time and frames wherever they fall. */
function runAt(frame: number, steps: readonly Step[], go = GO) {
  const onBegin = vi.fn()
  const run = createRun({ go, startsAt: STARTED, onBegin })
  const stopsAt = STARTED + go.stopsAfter
  const waiting = [...steps]
  const moments: Moment[] = []
  for (let now = STARTED; now < stopsAt + 12_000; now += frame) {
    // The page hears about touches just before it draws, however long ago they were.
    while (waiting[0] && stopsAt + waiting[0][2] <= now) {
      const [pad, kind, at] = waiting.shift()!
      run.touch(pad, kind, stopsAt + at, kind === 'swipe' ? { x: 0, y: 1 } : undefined)
    }
    const moment = run.momentAt(now)
    moments.push(moment)
    if (moment.isFinished)
      break
  }
  return { stop: run.stop(), moments, onBegin, run }
}

const partsOf = ({ splits }: Stop) => splits

describe('a stop on a screen', () => {
  it('is worth the same at 60 frames a second, at 120, and on a phone that manages 11', () => {
    const steps = goodStop(GO)
    const [slow, sixty, fast] = [90, 1000 / 60, 1000 / 120].map(frame => runAt(frame, steps).stop) as [Stop, Stop, Stop]
    expect(timeOf(sixty)).toBeGreaterThan(1000)
    expect(partsOf(fast)).toEqual(partsOf(sixty))
    expect(partsOf(slow)).toEqual(partsOf(sixty))
  })

  it('loses the wheel by the same amount at any of them', () => {
    const early = goodStop(GO).slice(0, 6)
    const [, , at] = early[5]!
    const steps: Step[] = [...early, ['jack', 'up', at + GO.nutOn - 90]]
    const lost = [1000 / 60, 1000 / 120, 50].map(frame => runAt(frame, steps).stop.lost)
    expect(lost[0]).toMatchObject({ early: 90, during: 'nutOn' })
    expect(lost[1]).toEqual(lost[0])
    expect(lost[2]).toEqual(lost[0])
  })

  it('begins once, when the car comes into sight', () => {
    const { onBegin, run } = runAt(1000 / 60, [])
    expect(onBegin).toHaveBeenCalledTimes(1)
    expect(run.hasBegun()).toBe(true)
    const waiting = createRun({ go: GO, startsAt: STARTED, onBegin })
    waiting.momentAt(STARTED + GO.stopsAfter - COMING - 1)
    expect(waiting.hasBegun()).toBe(false)
  })

  it('begins at a touch, if somebody is on the jack before there is a car', () => {
    const onBegin = vi.fn()
    const run = createRun({ go: GO, startsAt: STARTED, onBegin })
    run.touch('jack', 'down', STARTED + 5)
    expect(onBegin).toHaveBeenCalledTimes(1)
  })

  it('lets the car drive off before it ends, and takes no notice of a touch after it', () => {
    const { moments, run } = runAt(1000 / 60, goodStop(GO))
    const over = moments.filter(({ overFor }) => overFor !== undefined)
    expect(over.at(-1)!.overFor).toBeGreaterThanOrEqual(LEAVING)
    const stop = run.stop()
    run.touch('jack', 'down', STARTED + 11_000)
    expect(run.stop()).toBe(stop)
  })

  it('makes every noise once, however fast the screen is', () => {
    const steps = goodStop(GO)
    const heard = [1000 / 60, 1000 / 120].map(frame => runAt(frame, steps).moments.flatMap(({ noises }) => noises.map(({ sound }) => sound)))
    for (const sound of ['arrive', 'clank', 'loose', 'whip', 'thud', 'tight', 'drop', 'leave'])
      expect(heard.map(all => all.filter(one => one === sound).length), sound).toEqual([1, 1])
    // Eight clicks to a nut, and the last of them has a sound of its own.
    expect(heard[1]!.filter(sound => sound.startsWith('click'))).toHaveLength(14)
  })
})

describe('what the screen says', () => {
  const promptsOf = (steps: readonly Step[], go = GO) => [...new Set(runAt(1000 / 120, steps, go).moments.map(({ seen, at }) => shownFor(seen, at, false).prompt))]

  it('goes through the five jobs in order', () => {
    expect(promptsOf(goodStop(GO))).toEqual([
      'Box, box',
      'Hold the jack',
      'Up it goes',
      'Gun on the nut',
      'Wait for the click.',
      'Loose. Let go of the gun.',
      'Old tyre off',
      'New tyre on',
      'Gun on. Wait for green.',
      'Green! Drop the jack.',
      'Go, go, go.',
    ])
  })

  it('does not ask for the gun back when it is only waiting for the new wheel', () => {
    const go = slowGo()
    const steps = goodStop(go)
    // Back on the gun as soon as the new wheel has been sent, with the wheel still on its way.
    const again = steps.map((step, index): Step => index === 5 ? ['gun', 'down', steps[4]![2] + 5] : step)
    const { moments } = runAt(1000 / 60, again, go)
    const waiting = moments.filter(({ seen: { stop } }) => stop.job === 'swap' && stop.swipes.length === 2 && stop.gunSince !== null)
    expect(waiting.length).toBeGreaterThan(5)
    for (const { seen, at } of waiting)
      expect(shownFor(seen, at, false)).toMatchObject({ prompt: 'Gun on. Wait for green.', gun: { isHeld: true, word: 'ready' } })
  })

  it('says so when a pad was pressed before the car stopped', () => {
    expect(promptsOf([['jack', 'down', -200]])).toEqual(['Box, box', 'Not yet', 'Too soon. Half a second.', 'Up it goes', 'Gun on the nut'])
  })

  it('says a tap where a tap is what is wanted', () => {
    const { moments } = runAt(1000 / 60, [])
    const { seen, at } = moments.at(-1)!
    expect(shownFor(seen, at, true).jack.word).toBe('tap it')
    expect(shownFor(seen, at, false).jack.word).toBe('hold it')
  })
})
