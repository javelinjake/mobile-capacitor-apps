import type { Tune } from '@/lib/sound/notes'
import { describe, expect, it } from 'vitest'
import { ENDING, ENDING_SECONDS } from '@/lib/sound/ending'
import { INSTRUMENTS, tailOf } from '@/lib/sound/instruments'
import { FAIR_ORGAN, MELODY, MISSING_KEYS, MUSIC_BOX } from '@/lib/sound/melody'
import { LEVELS } from '@/lib/sound/mixer'
import { barsOf, readBars, secondsOf, stepsTo } from '@/lib/sound/notes'
import { drawSmall } from '@/lib/sound/small'
import { tuneFor, TUNES } from '@/lib/sound/tunes'
import { BANDSTAND } from '@/lib/sound/tunes/bandstand'
import { decibels, loudestOf, peakOf, recordTune } from './sound-studio'

const EVERY_TUNE: [string, Tune][] = [...Object.entries(TUNES), ['music box', MUSIC_BOX], ['fair organ', FAIR_ORGAN], ['bandstand', BANDSTAND], ['ending', ENDING]]
const VILLAGE = EVERY_TUNE.filter(([name]) => name !== 'ending')
/** What the shared audio manager plays a small sound at. */
const EFFECTS = 0.8

/** The top line of a few bars, as places in the scale, with the rests left out. */
function topLine(notes: readonly string[]): number[] {
  return readBars(notes).flat().flatMap(written => written.notes.length ? [written.notes[0]!.place] : [])
}

/** Whether these notes come one after another somewhere in the line. */
function isIn(line: number[], run: number[]): boolean {
  return line.some((_, start) => run.every((place, index) => line[start + index] === place))
}

const melody = topLine(MELODY)
/** The last two bars: the only ones that come home. */
const homecoming = topLine(MELODY.slice(-2))

describe('the melody', () => {
  it('is sixteen bars of three, in its own scale and inside what anybody can sing', () => {
    // 1. Set up: the bars as they are written
    const bars = readBars(MELODY)

    // 2. Do one thing: read every note
    const notes = bars.flat().flatMap(written => written.notes)

    // 3. Check: sixteen full bars, no half steps, and a tenth from top to bottom
    expect(bars.map(bar => bar.reduce((sum, { beats }) => sum + beats, 0))).toEqual(Array.from({ length: 16 }, () => 3))
    expect(notes.every(({ shift }) => shift === 0)).toBe(true)
    expect([Math.min(...melody), Math.max(...melody)]).toEqual([1, 10])
  })
})

describe('every tune', () => {
  it.each(EVERY_TUNE)('fills its bars exactly: %s', (_, tune) => {
    // 1. Set up: each line of the tune
    const lines = tune.lines.map(({ notes }) => readBars(notes))

    // 2. Do one thing: add up the beats of every bar with anything in it
    const beats = lines.flatMap(bars => bars.filter(bar => bar.length > 0).map(bar => bar.reduce((sum, written) => sum + written.beats, 0)))

    // 3. Check: all the same, and every line is as long as the others
    expect(new Set(beats)).toEqual(new Set([tune.beats]))
    expect(new Set(lines.map(bars => bars.length)).size).toBe(1)
  })

  it.each(EVERY_TUNE)('keeps its top line in key: %s', (_, tune) => {
    // 1. Set up: the notes of its scale, whichever octave they are in
    const scale = new Set(Array.from({ length: 7 }, (_, place) => (tune.key + stepsTo(tune.mode, place + 1)) % 12))

    // 2. Do one thing: play its first line on its own
    const played = barsOf({ ...tune, lines: tune.lines.slice(0, 1) }).flatMap(({ notes }) => notes)

    // 3. Check: nothing outside the scale
    expect(played.length).toBeGreaterThan(5)
    expect(played.filter(({ key }) => !scale.has(key % 12))).toEqual([])
  })

  it.each(EVERY_TUNE)('never asks an old phone for more than twenty notes at once: %s', (_, tune) => {
    // 1. Set up: when each note starts, and when it can no longer be heard
    let start = 0
    const edges = barsOf(tune).flatMap((bar) => {
      const from = start
      start += bar.seconds
      return bar.notes.flatMap(({ at, seconds, instrument }) => [
        { at: from + at, more: 1 },
        { at: from + at + seconds + tailOf(INSTRUMENTS[instrument], seconds), more: -1 },
      ])
    }).sort((one, other) => one.at - other.at)

    // 2. Do one thing: count them all the way through
    let sounding = 0
    const counts = edges.map(({ more }) => sounding += more)

    // 3. Check: each is two parts for the phone to work out, so twenty is forty
    expect(Math.max(...counts)).toBeLessThanOrEqual(20)
    expect(sounding).toBe(0)
  })
})

describe('the nine places, and the villages down the line', () => {
  it('each have a tune of their own', () => {
    // 1. Set up: all of them
    const tunes = Object.values(TUNES)

    // 2. Do one thing: list what makes each one itself
    const keys = new Set(tunes.map(({ key }) => key % 12))
    const tempos = new Set(tunes.map(({ tempo }) => tempo))
    const bands = new Set(tunes.map(({ lines }) => lines.map(({ instrument }) => instrument).join(' ')))

    // 3. Check: no two share a key or a tempo, and hardly any a band
    expect([keys.size, tempos.size]).toEqual([tunes.length, tunes.length])
    expect(bands.size).toBeGreaterThanOrEqual(8)
  })

  it.each(Object.entries(TUNES))('take theirs from the organ’s melody: %s', (_, tune) => {
    // 1. Set up: its top line
    const line = topLine(tune.lines[0]!.notes)

    // 2. Do one thing: look for four notes in a row of the melody
    const quoted = melody.some((_, start) => start + 4 <= melody.length && isIn(line, melody.slice(start, start + 4)))

    // 3. Check: they are there
    expect(quoted).toBe(true)
  })

  it.each(Object.entries(TUNES))('leave gaps, so they can be heard for an hour: %s', (_, tune) => {
    // 1. Set up: how much of the tune the top line is playing for
    const bars = readBars(tune.lines[0]!.notes)
    const played = bars.flat().reduce((sum, { beats, notes }) => sum + (notes.length ? beats : 0), 0)

    // 2. Do one thing: compare it with how long the tune is
    const share = played / (bars.length * tune.beats)

    // 3. Check: never much more than half, and it does not come round again in under three quarters of a minute
    expect(share).toBeLessThan(0.65)
    expect(secondsOf(tune)).toBeGreaterThan(45)
  })
})

describe('the end of the melody', () => {
  it.each(VILLAGE)('is not given away early: %s', (_, tune) => {
    // 1. Set up: every line of the tune
    const lines = tune.lines.map(({ notes }) => topLine(notes))

    // 2. Do one thing: look for the last two bars in any of them
    const found = lines.filter(line => isIn(line, homecoming))

    // 3. Check: nobody has heard it
    expect(found).toEqual([])
  })

  it('is heard when the lighthouse turns, with all the rest, in a little over a minute', () => {
    // 1. Set up: the ending's lines
    const lines = ENDING.lines.map(({ notes }) => topLine(notes))

    // 2. Do one thing: look for all sixteen bars
    const whole = lines.filter(line => isIn(line, melody))

    // 3. Check: the box has it first and the organ after, and it lasts as long as the scene needs
    expect(whole.length).toBeGreaterThanOrEqual(2)
    expect(ENDING_SECONDS).toBeGreaterThanOrEqual(60)
    expect(ENDING_SECONDS).toBeLessThanOrEqual(75)
  })
})

describe('the fair organ', () => {
  it('has six keys missing until it is mended, and is still a tune without them', () => {
    // 1. Set up: every key the organ plays, and the ones in its melody
    const played = barsOf(FAIR_ORGAN).flatMap(({ notes }) => notes.map(({ key }) => key))
    const tune = barsOf({ ...FAIR_ORGAN, lines: FAIR_ORGAN.lines.slice(0, 1) }).flatMap(({ notes }) => notes.map(({ key }) => key))

    // 2. Do one thing: take the teeth out
    const left = tune.filter(key => !MISSING_KEYS.includes(key))

    // 3. Check: six, all of them used, and between a fifth and a third of the melody gone
    expect(new Set(MISSING_KEYS).size).toBe(6)
    expect(MISSING_KEYS.every(key => played.includes(key))).toBe(true)
    expect(left.length / tune.length).toBeGreaterThan(0.66)
    expect(left.length / tune.length).toBeLessThan(0.8)
  })
})

describe('how loud the music is', () => {
  const click = drawSmall('click').map(sample => sample * EFFECTS)

  it.each(VILLAGE)('stays well under the click and never crackles: %s', (_, tune) => {
    // 1. Set up: the tune, recorded, at the volume it is played
    const samples = recordTune(tune).map(sample => sample * LEVELS.music)

    // 2. Do one thing: hold its loudest moment against the click's
    const under = decibels(loudestOf(samples), loudestOf(click))

    // 3. Check: about 12 decibels less, and quiet by the end
    expect(under).toBeLessThan(-11.5)
    expect(under).toBeGreaterThan(-18)
    expect(peakOf(samples)).toBeLessThan(0.12)
    expect(peakOf(samples.slice(-1000))).toBeLessThan(0.0005)
  })

  it('leaves room for everything else at once, even in the ending', () => {
    // 1. Set up: the loudest thing the music ever does
    const ending = recordTune(ENDING).map(sample => sample * LEVELS.music)

    // 2. Do one thing: measure it
    const peak = peakOf(ending)

    // 3. Check: louder than any place, and still a long way from the most a speaker can do
    expect(decibels(peak, peakOf(click))).toBeLessThan(-8)
    expect(peak).toBeGreaterThan(peakOf(recordTune(TUNES.pier)) * LEVELS.music)
  })
})

describe('the dark months', () => {
  it('have the same tunes, a little slower and a little lower, and as loud', () => {
    // 1. Set up: every place in May, which is as it was written
    const areas = Object.keys(TUNES) as (keyof typeof TUNES)[]
    const [bright, march] = [areas.map(area => tuneFor(area, 'May')), areas.map(area => tuneFor(area, 'March'))]

    // 2. Do one thing: go to each in December
    const dark = areas.map(area => tuneFor(area, 'December'))

    // 3. Check: the same notes, taking under a tenth longer, two keys down, within two decibels, and gone again by March
    expect(bright).toEqual(Object.values(TUNES))
    expect(march).toEqual(bright)
    dark.forEach((tune, index) => {
      const before = bright[index]!
      expect(tune.lines).toBe(before.lines)
      expect(secondsOf(tune) / secondsOf(before)).toBeGreaterThan(1.04)
      expect(secondsOf(tune) / secondsOf(before)).toBeLessThan(1.1)
      expect(tune.key).toBe(before.key - 2)
    })
    expect(Math.abs(decibels(loudestOf(recordTune(dark[0]!)), loudestOf(recordTune(bright[0]!))))).toBeLessThan(2)
  })
})
