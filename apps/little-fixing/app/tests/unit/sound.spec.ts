import type { Who } from '@ld/little-fixing-core'
import type { LoopName, PlaceSound } from '@/lib/sound/places'
import { bonfireGame } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { ENDING } from '@/lib/sound/ending'
import { drawHum, humNotes, humRate } from '@/lib/sound/hum'
import { drawPurr, drawScrape, lineSound } from '@/lib/sound/line-player'
import { LEVELS } from '@/lib/sound/mixer'
import { toHertz } from '@/lib/sound/notes'
import { mouthOf, mumble, mumbleSeconds, VOICES } from '@/lib/sound/people'
import { drawGull, GULLS, LOOPS, soundOf } from '@/lib/sound/places'
import { drawClick, DRAWINGS, drawSmall, footstep, GROUNDS } from '@/lib/sound/small'
import { rightSound } from '@/lib/sound/small-beach'
import { TUNES } from '@/lib/sound/tunes'
import { decibels, loudestOf, peakOf, RATE, record, recordLoop, recordTune } from './sound-studio'

const EFFECTS = 0.8
const EVERYBODY = Object.keys(VOICES) as Who[]
const EVERY_LOOP = Object.keys(LOOPS) as LoopName[]
const LINE = 'My hatch won’t shut! Took a wave down it off Gannet Point, sat in soup for a week!'
const click = drawSmall('click')

/** Somebody saying something, recorded as loud as it is played. */
function recordVoice(who: Who, words = LINE): Float32Array {
  const mutters = mumble(who, words)
  const samples = new Float32Array(Math.ceil((mumbleSeconds(mutters) + 0.4) * RATE))
  for (const mutter of mutters)
    record(samples, mouthOf(who, mutter.mouth), mutter)
  return samples.map(sample => sample * LEVELS.voices)
}

/** How big the jump is where a loop goes round, against the usual ones either side of it. A big one is a tick you can hear. */
function tick(samples: Float32Array): number {
  const near = [...samples.slice(-1000), ...samples.slice(0, 1000)]
  const jumps = near.slice(1).map((sample, index) => sample - near[index]!)
  const usual = Math.sqrt(jumps.reduce((sum, jump) => sum + jump ** 2, 0) / jumps.length)
  return Math.abs(jumps[999]!) / usual
}

describe('the click', () => {
  it('can be heard, is over quickly, and is never loud enough to crackle', () => {
    // 1. Set up: a quarter of a second of silence
    const samples = new Float32Array(11025)

    // 2. Do one thing: draw the click into it
    drawClick(samples)

    // 3. Check: loud enough to hear, inside the limits, and quiet again by the end
    const loudest = Math.max(...samples.map(Math.abs))
    expect(loudest).toBeGreaterThan(0.2)
    expect(loudest).toBeLessThanOrEqual(1)
    expect(Math.max(...samples.slice(-1000).map(Math.abs))).toBeLessThan(0.01)
  })
})

describe('a small sound', () => {
  it.each(Object.keys(DRAWINGS).filter(name => name !== 'click'))('can be heard, never beats the click, and does not end with a tick: %s', (name) => {
    // 1. Set up: nothing but its name

    // 2. Do one thing: draw it
    const samples = drawSmall(name)

    // 3. Check: there, under the click, and gone before it stops
    expect(peakOf(samples)).toBeGreaterThan(0.015)
    expect(peakOf(samples)).toBeLessThan(peakOf(click))
    expect(peakOf(samples.slice(-20))).toBeLessThan(0.004)
  })

  it('is never much louder than the click, going by how loud it seems and not only its highest point', () => {
    // 1. Set up: every one there is
    const names = Object.keys(DRAWINGS)

    // 2. Do one thing: measure the loudest twentieth of a second in each against the click's
    const over = names.map(name => ({ name, over: decibels(loudestOf(drawSmall(name)), loudestOf(click)) }))

    // 3. Check: three decibels at the most, which is about as small a difference as anybody notices
    expect(over.filter(({ over }) => over > 3)).toEqual([])
  })

  it('leaves room for all seven fireworks, however quickly you light them', () => {
    // 1. Set up: one of each going off, as loud as they are played, because a second of the same takes over from the first
    const kinds = bonfireGame.KINDS.map(kind => drawSmall(`bonfire-${kind}`))

    // 2. Do one thing: light them a tenth of a second apart, up to more than half a second
    const peaks = [0.1, 0.2, 0.3, 0.4, 0.6].map((apart) => {
      const all = new Float32Array(10 * RATE)
      kinds.forEach((samples, place) => samples.forEach((sample, index) => all[Math.floor(place * apart * RATE) + index]! += sample * EFFECTS))
      return peakOf(all)
    })

    // 3. Check: the speaker is never asked for more than it has
    expect(Math.max(...peaks)).toBeLessThan(1)
  })

  it('goes up a note for each bit in the right tub, all the way to ten', () => {
    // 1. Set up: what each of ten right ones sounds like, on its way down a tub
    const played = Array.from({ length: 10 }, (_, index) => drawSmall(rightSound(index + 1)))

    // 2. Do one thing: count how often each one goes from under to over, once the knock has gone
    const wobbles = played.map(samples => samples.slice(Math.floor(samples.length * 0.75)).filter((sample, index, all) => index > 0 && all[index - 1]! < 0 && sample >= 0).length)

    // 3. Check: more every time
    expect(wobbles).toEqual([...wobbles].sort((first, second) => first - second))
    expect(new Set(wobbles).size).toBe(10)
  })

  it('is barely there when it is a step, and different on every ground', () => {
    // 1. Set up: both feet on every ground there is
    const steps = GROUNDS.flatMap(ground => [0, 1].map(foot => drawSmall(footstep(ground, foot))))

    // 2. Do one thing: hold each against the click
    const under = steps.map(step => decibels(loudestOf(step), loudestOf(click)))

    // 3. Check: at least 18 decibels less, and no two the same
    expect(Math.max(...under)).toBeLessThan(-18)
    expect(new Set(steps.map(step => step.join())).size).toBe(GROUNDS.length * 2)
  })
})

describe('a voice', () => {
  it('has a pitch nobody else has', () => {
    // 1. Set up: everybody, at home and down the line
    const keys = EVERYBODY.map(who => VOICES[who].key)

    // 2. Do one thing: put them in order
    const inOrder = keys.toSorted((one, other) => one - other)

    // 3. Check: one each, at least half a step apart, and the youngest is the highest
    expect(new Set(inOrder).size).toBe(EVERYBODY.length)
    expect(inOrder.every((key, index) => index === 0 || key - inOrder[index - 1]! >= 1)).toBe(true)
    expect(inOrder.at(-1)).toBe(VOICES.Wren.key)
  })

  it.each(EVERYBODY)('stays near its own pitch the whole way through: %s', (who) => {
    // 1. Set up: a long line
    const own = toHertz(VOICES[who].key)

    // 2. Do one thing: mumble it
    const mutters = mumble(who, LINE)

    // 3. Check: never as much as half an octave away, and nearly all of it closer than that
    const steps = mutters.map(({ hertz }) => Math.abs(12 * Math.log2(hertz / own)))
    expect(Math.max(...steps)).toBeLessThan(6)
    expect(steps.reduce((sum, step) => sum + step, 0) / steps.length).toBeLessThan(2.5)
  })

  it('goes on for longer when there is more to say, and never for long', () => {
    // 1. Set up: a short line, a middling one and the longest there can be
    const lines = ['Oh.', 'Well. All aboard, then.', 'a'.repeat(110)]

    // 2. Do one thing: have Joyce, the slowest talker, say each
    const seconds = lines.map(line => mumbleSeconds(mumble('Joyce', line)))

    // 3. Check: each longer than the last, and under three seconds
    expect(seconds).toEqual(seconds.toSorted((one, other) => one - other))
    expect(new Set(seconds).size).toBe(3)
    expect(seconds.at(-1)).toBeLessThan(3)
  })

  it('goes up at the end of a question and down at the end of anything else', () => {
    // 1. Set up: the same words, twice
    const [asked, said] = ['You came back?', 'You came back.']

    // 2. Do one thing: have Pat say both
    const [question, answer] = [mumble('Pat', asked).at(-1)!, mumble('Pat', said).at(-1)!]

    // 3. Check: up, and down
    expect(question.slidesTo).toBeGreaterThan(question.hertz)
    expect(answer.slidesTo).toBeLessThan(answer.hertz)
  })

  it('says the same line the same way every time, and nothing at all for no words', () => {
    // 1. Set up: a line heard once
    const before = mumble('Len', LINE)

    // 2. Do one thing: say it again, and say nothing
    const [again, nothing] = [mumble('Len', LINE), mumble('Len', '  ')]

    // 3. Check: the same, and silence
    expect(again).toEqual(before)
    expect(nothing).toEqual([])
  })

  it('is under the click and does not crackle, whoever it is', () => {
    // 1. Set up: everybody saying the same thing
    const recorded = EVERYBODY.map(who => recordVoice(who))

    // 2. Do one thing: find the loudest
    const peaks = recorded.map(peakOf)

    // 3. Check: under the click, and nobody missing
    expect(Math.max(...peaks)).toBeLessThan(peakOf(click) * EFFECTS)
    expect(Math.min(...peaks)).toBeGreaterThan(0.04)
  })
})

describe('a place', () => {
  it.each(EVERY_LOOP)('goes round without a tick, and stays behind everything else: %s', (name) => {
    // 1. Set up: the whole loop
    const samples = recordLoop(name)

    // 2. Do one thing: go from its end back to its beginning
    const jump = tick(samples)

    // 3. Check: much the same as any other moment, and a long way under the click
    expect(jump).toBeLessThan(3)
    expect(peakOf(samples)).toBeGreaterThan(0.05)
    expect(decibels(loudestOf(samples) * LEVELS.place, loudestOf(click) * EFFECTS)).toBeLessThan(-15)
  })

  it('has bees at the allotments, a draught at the station, and the sea under the pier', () => {
    // 1. Set up: what each of the three is told to play
    const loopsIn = ({ loops }: PlaceSound) => Object.keys(loops)

    // 2. Do one thing: go to each
    const [allotments, station, pier] = [soundOf('allotments', 'allotments'), soundOf('station', 'station'), soundOf('pier', 'pier')].map(loopsIn)

    // 3. Check: the right noises, and no gulls among the bees
    expect(allotments).toContain('bees')
    // It used to rain there always. Now it rains when it is raining: see `sound-weather.spec.ts`.
    expect(station).toContain('wind')
    expect(pier).toEqual(expect.arrayContaining(['sea', 'planks']))
    expect(soundOf('allotments', 'allotments').gulls).toBeUndefined()
  })

  it('has more than one gull, none of them near enough to startle', () => {
    // 1. Set up: how many there are
    const gulls = Array.from({ length: GULLS }, (_, which) => which)

    // 2. Do one thing: draw each
    const drawn = gulls.map(drawGull)

    // 3. Check: all different, and all quiet
    expect(new Set(drawn.map(samples => samples.join())).size).toBe(GULLS)
    expect(Math.max(...drawn.map(peakOf)) * LEVELS.place).toBeLessThan(0.05)
  })
})

describe('the printer’s hum', () => {
  it('climbs one note of the scale when the print is nearly done', () => {
    // 1. Set up: a print with a while to go
    const before = humNotes('major', false)

    // 2. Do one thing: let it get near the end
    const after = humNotes('major', true)

    // 3. Check: three notes, and each a step or half a step higher
    expect(before).toHaveLength(3)
    expect(after.every((key, index) => [1, 2].includes(key - before[index]!))).toBe(true)
  })

  it('is in tune with the music wherever you are', () => {
    // 1. Set up: a printer humming in C
    const c = toHertz(60)

    // 2. Do one thing: turn it to the speed for each place
    const steps = Object.values(TUNES).map(({ key }) => (12 * Math.log2(toHertz(key) / (c * humRate(key)))))

    // 3. Check: whole octaves apart, every time
    expect(steps.every(step => Math.abs(step / 12 - Math.round(step / 12)) < 1e-9)).toBe(true)
  })

  it('goes round without a tick', () => {
    // 1. Set up: the loop
    const samples = drawHum('major', false)

    // 2. Do one thing: go from its end back to its beginning
    const jump = tick(samples)

    // 3. Check: much the same as any other moment
    expect(jump).toBeLessThan(3)
  })
})

describe('the first layer going down', () => {
  it('purrs when it is right, scrapes when it is squashed, and goes thin and low in the air', () => {
    // 1. Set up: a line that is right, one squashed nearly flat, and one three times as high as it should be
    // 2. Do one thing: work out what each sounds like
    const [right, flat, loose] = [1, 0.1, 3].map(lineSound)

    // 3. Check: each is different, in the way it says
    expect(right).toEqual({ rate: 1, purr: 1, scrape: 0 })
    expect(flat!.scrape).toBeGreaterThan(0.5)
    expect(flat!.rate).toBeGreaterThan(1.3)
    expect(loose!.scrape).toBe(0)
    expect(loose!.rate).toBeLessThan(0.8)
    expect(loose!.purr).toBeLessThan(0.5)
  })

  it('goes round without a tick, and stays under the click', () => {
    // 1. Set up: both halves of it, as loud as they are played
    const both = [drawPurr(), drawScrape()].map(samples => samples.map(sample => sample * LEVELS.line))

    // 2. Do one thing: measure where each goes round, and how loud it gets
    const measures = both.map(samples => ({ jump: tick(samples), peak: peakOf(samples) }))

    // 3. Check: no seam, and never the loudest thing there is
    for (const { jump, peak } of measures) {
      expect(jump).toBeLessThan(4)
      expect(peak).toBeLessThan(peakOf(click))
    }
  })
})

describe('everything at once', () => {
  it('still does not crackle', () => {
    // 1. Set up: the loudest each thing can ever be
    const loudest = {
      click: peakOf(click) * EFFECTS,
      ending: peakOf(recordTune(ENDING)) * LEVELS.music,
      voice: Math.max(...EVERYBODY.map(who => peakOf(recordVoice(who)))),
      sea: (peakOf(recordLoop('sea')) + peakOf(recordLoop('planks'))) * LEVELS.place,
      hum: peakOf(drawHum('major', true)) * LEVELS.hum,
    }

    // 2. Do one thing: have them all happen in the same instant
    const together = Object.values(loudest).reduce((sum, peak) => sum + peak, 0)

    // 3. Check: the speaker has room to spare
    expect(together).toBeLessThan(0.9)
  })
})
