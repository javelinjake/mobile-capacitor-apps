import type { Save } from '@ld/little-fixing-core'
import type { Shown } from '@/game/shown'
import { NOD_OFF } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { changedSettings, countGame } from '@/game/counting'
import { newGame } from '@/game/store'
import { DEFAULTS } from '@/lib/prefs'

const { save: fresh } = newGame(1)
const fitted = (plastic: 'ASA' | 'PLA' | 'Nylon', pieces = 1) => ({ day: 1, plastic, pieces })

/** A game twelve minutes in that says only what a test tells it to, and everything it was heard to count. */
function counting(from: Partial<Save> = {}) {
  const counted: [string, unknown][] = []
  let shown = { save: { ...fresh, ...from }, page: null } as Shown
  let tell = () => {}
  countGame({
    getShown: () => shown,
    subscribe: (listener) => {
      tell = listener
      return () => {}
    },
    kept: () => ({ ...newGame(1), played: 12 * 60 }),
  }, (name, ...says) => void counted.push([name, says[0]]))
  const then = ({ save, ...rest }: Partial<Omit<Shown, 'save'>> & { save?: Partial<Save> }) => {
    counted.length = 0
    shown = { ...shown, ...rest, save: { ...shown.save, ...save } }
    tell()
    return [...counted]
  }
  return { then }
}

describe('what is counted', () => {
  it('is a part going in and the place it opens, with nothing about who you are', () => {
    // 1. Set up: the first morning
    const { then } = counting()

    // 2. Do one thing: mend the gate, in the right plastic
    const counted = then({ save: { cash: 27, open: ['home', 'street'], fitted: { 'gate-handle': fitted('ASA') } } })

    // 3. Check: two counts, and every word of them
    expect(counted).toEqual([
      ['part_fitted', { part: 'gate-handle', day: 1, minutes: 12 }],
      ['area_opened', { area: 'street', minutes: 12 }],
    ])
  })

  it('says when the plastic was wrong, each time, and counts the part itself only once', () => {
    // 1. Set up: the gate is mended, in the wrong plastic
    const { then } = counting()
    const first = then({ save: { fitted: { 'gate-handle': fitted('PLA') } } })

    // 2. Do one thing: mend it again when it cracks, wrong again
    const second = then({ save: { fitted: { 'gate-handle': fitted('PLA') } } })

    // 3. Check: the part once, and the plastic twice
    expect(first.map(([name]) => name)).toEqual(['part_fitted', 'wrong_plastic'])
    expect(second).toEqual([['wrong_plastic', { part: 'gate-handle', plastic: 'PLA' }]])
  })

  it('waits for the last of the eight pieces of the lens gear', () => {
    // 1. Set up: six pieces are in
    const { then } = counting({ fitted: { 'lens-gear': fitted('Nylon', 6) } })

    // 2. Do one thing: fit the seventh, and then the eighth
    const counts = [7, 8].map(pieces => then({ save: { fitted: { 'lens-gear': fitted('Nylon', pieces) } } }).length)

    // 3. Check: only the last one counts
    expect(counts).toEqual([0, 1])
  })

  it('knows whether you went to bed or nodded off', () => {
    // 1. Set up: ten at night, and one in the morning
    const nights = [counting({ minute: 22 * 60 }), counting({ minute: NOD_OFF - 1 })]

    // 2. Do one thing: wake up the next day
    const counted = nights.map(({ then }) => then({ save: { day: 2, minute: 420 } })[0])

    // 3. Check: the day that ended, and how
    expect(counted).toEqual([
      ['day_ended', { day: 1, minutes: 12, how: 'slept' }],
      ['day_ended', { day: 1, minutes: 12, how: 'nodded off' }],
    ])
  })

  it('counts a bigger place when you buy it, and the ticket the first time it is held out', () => {
    // 1. Set up: enough for the garage
    const { then } = counting()

    // 2. Do one thing: buy it, and look at the ticket twice
    const counted = [then({ save: { place: 'garage' } }), then({ page: { kind: 'ticket' } }), then({ page: null }), then({ page: { kind: 'ticket' } })]

    // 3. Check: one of each
    expect(counted).toEqual([[['place_bought', { place: 'garage', day: 1 }]], [['ticket_seen', { minutes: 12 }]], [], []])
  })

  it('is nothing at all while you only walk about', () => {
    // 1. Set up: a game
    const { then } = counting()

    // 2. Do one thing: take a step, and let a minute go by
    const counted = then({ at: { x: 3, y: 3 }, save: { minute: fresh.minute + 1 } })

    // 3. Check: nothing
    expect(counted).toEqual([])
  })
})

describe('a setting that has changed', () => {
  it('is counted by its name, never by what it was changed to', () => {
    // 1. Set up: large words, and a joystick when upright
    const now = { ...DEFAULTS, words: 'large' as const, upright: { ...DEFAULTS.upright, walk: 'joystick' as const } }

    // 2. Do one thing: ask what is different
    const names = changedSettings(DEFAULTS, now)

    // 3. Check: two names
    expect(names.sort()).toEqual(['walk', 'words'])
  })
})
