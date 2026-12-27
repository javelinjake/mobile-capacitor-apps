import type { Laying } from '@/features/plate/words'
import { describe, expect, it } from 'vitest'
import { hoursOnOneLine } from '@/components/plate/names'
import { TO_SETTLE } from '@/components/plate/waits-for'
import { LONGEST, sayingFor } from '@/features/plate/words'
import { boxOf } from './box'

/** Five things, with three of them on a plate and room for the rest. */
const PART_WAY: Laying = { knack: 'hint', box: boxOf('box-1', ['cable-clips']), left: 2, hasRoom: true, on: 3, height: 1, best: 2, minutes: 180, bestMinutes: 360, isNeat: false, isFlat: true, isAlone: false, hasPopped: false, hasGone: false, isCube: false }
const ALL_ON: Laying = { ...PART_WAY, left: 0, on: 5 }

describe('what the page says while you lay out a plate', () => {
  it.each<[string, Laying, string]>([
    ['nothing on, the first time', { ...PART_WAY, knack: 'new', on: 0, left: 5 }, 'Drag them on. They all print at once.'],
    ['nothing on, once you know that', { ...PART_WAY, on: 0, left: 5 }, 'Drag them on. A tap turns one over.'],
    ['some still to go, the first time', { ...PART_WAY, knack: 'new' }, 'Two to go. A tap turns one over.'],
    ['some still to go', { ...PART_WAY, left: 1 }, 'One to go.'],
    ['something two high on it, for somebody who is learning', { ...PART_WAY, knack: 'learning', height: 2 }, 'It takes as long as the tallest thing on it.'],
    ['no room for the last two', { ...PART_WAY, hasRoom: false }, 'No room for the last two. Turn something?'],
    ['no room for the last one', { ...PART_WAY, left: 1, hasRoom: false }, 'No room for the last one. Turn something?'],
    ['turned over where there is no room for it', { ...PART_WAY, hasPopped: true }, 'No room that way round. It’s beside the plate.'],
    ['something for the stall turned where there is no room for it', { ...PART_WAY, hasGone: true }, 'No room that way round. It’s off the plate.'],
    ['a cube that was tapped to turn it', { ...PART_WAY, isCube: true }, 'That one’s the same every way up.'],
    ['all on, and slower than it need be', { ...ALL_ON, height: 3, minutes: 540 }, 'All on, in 9h. It can be done in 6h.'],
    ['all on, as quick as can be', { ...ALL_ON, height: 2, minutes: 360, isNeat: true }, 'Nobody could lay them any quicker.'],
    ['a plate of your own with one thing on it', { ...ALL_ON, box: null, on: 1, isAlone: true }, 'It’s quicker on its own. The plus adds something.'],
    ['a plate of your own with more', { ...ALL_ON, box: null }, 'Whatever’s on it prints at once.'],
  ])('is right for %s', (_, laying, words) => {
    // 1. Set up: how far it has got
    // 2. Do one thing: ask what to say
    const says = sayingFor(laying)

    // 3. Check: one short thing, with nothing about which of them to turn, and room kept for it
    expect(says).toBe(words)
    expect(says.length).toBeLessThanOrEqual(LONGEST.length)
  })

  it('only says that they are all lying down when they are', () => {
    // 1. Set up: somebody’s first box, laid as well as it goes: all of it flat, and with one thing on its side
    const [flat, onItsSide] = [true, false].map((isFlat): Laying => ({ ...ALL_ON, knack: 'new', height: 2, minutes: 360, isNeat: true, isFlat }))

    // 2. Do one thing: ask what to say about each
    const says = [flat!, onItsSide!].map(sayingFor)

    // 3. Check: nobody is told what they can see is not so
    expect(says).toEqual(['All lying down. That’s as quick as it gets.', 'Nobody could lay them any quicker.'])
  })

  it('gives the time beside the title in few enough letters to stay on its line', () => {
    // 1. Set up: a plate in whole hours, and the same three with the old patterns, which take a fifth off
    const plates = [180, 360, 1260, 144, 288, 1008]

    // 2. Do one thing: write the time that goes beside “A box of 13”
    const times = plates.map(hoursOnOneLine)

    // 3. Check: words when it is hours and nothing else, and never more than eight letters
    expect(times).toEqual(['3 hours', '6 hours', '21 hours', '2h24', '4h48', '16h48'])
    expect(Math.max(...times.map(time => time.length))).toBeLessThanOrEqual(8)
  })

  it('has room for the longest line there is, and that is no longer than a speech box', () => {
    // 1. Set up: a box of thirteen with no room for twelve of them, and a very long plate
    const long = [{ ...PART_WAY, left: 12, hasRoom: false }, { ...ALL_ON, height: 7, minutes: 1230, bestMinutes: 1050 }]

    // 2. Do one thing: ask what to say
    const says = [...long.map(sayingFor), ...Object.values(TO_SETTLE)]

    // 3. Check: none of them is longer than the room that is kept
    expect(says.filter(words => words.length > LONGEST.length)).toEqual([])
    expect(LONGEST.length).toBeLessThanOrEqual(110)
  })
})
