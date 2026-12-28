import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { inThePrintLetters } from '../src/check/sending'
import { inTheSmallThings } from '../src/check/small-things'
import { partWords } from '../src/story/parts'
import { questWords } from '../src/story/quests'
import { scenes } from '../src/story/scenes'

/** An hour by the clock, or whether it is morning or night. You can carry a part to somebody whenever you like. */
const AN_HOUR = /o’clock|(?:past|to) (?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b|in the morning|(?:nearly|past) (?:bedtime|midnight)|good (?:morning|evening|night)/i

describe('what is said as something goes in', () => {
  it('never names the time, because you could be there at any hour', () => {
    // 1. Set up: everything said as a part is fitted, and at the end of every side quest
    const mended = Object.entries(partWords).flatMap(([id, { fitted }]) => fitted.map(({ words }) => ({ id, words })))
    const ended = Object.entries(questWords).flatMap(([id, { answers }]) => Object.values(answers ?? {}).flatMap(({ ends }) => ends.map(({ words }) => ({ id, words }))))

    // 2. Do one thing: look for an hour in any of it
    const wrong = [...mended, ...ended].filter(({ words }) => AN_HOUR.test(words))

    // 3. Check: there is a lot of it, and none has one
    expect(mended.length + ended.length).toBeGreaterThan(150)
    expect(wrong).toEqual([])
  })
})

describe('something that has been going on for a while', () => {
  it('never says since which day of the week, because it could be that day', () => {
    // 1. Set up: every scene, side quest and small thing, which can come on any day. A big day is always on the same one, so it knows
    const said = [...scenes.flatMap(({ says }) => says), ...Object.values(questWords).flatMap(({ asks, yes }) => [...asks, ...yes]), ...inTheSmallThings()]

    // 2. Do one thing: look for one
    const wrong = said.filter(({ words }) => /since (?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day/.test(words))

    // 3. Check: there are none
    expect(wrong).toEqual([])
  })
})

describe('the time of year', () => {
  it('goes by its month, and nothing has been the matter since a season', () => {
    // 1. Set up: every word written for the village, as it is written down
    const folder = new URL('../src/story/', import.meta.url)
    const files = readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter(file => file.endsWith('.ts'))

    // 2. Do one thing: look for autumn, or for something that is since the spring, summer or winter
    const wrong = files.filter(file => /\bautumn\b|since the (?:spring|summer|winter)/i.test(readFileSync(new URL(file, folder), 'utf8')))

    // 3. Check: there is none
    expect(files.length).toBeGreaterThan(50)
    expect(wrong).toEqual([])
  })
})

describe('a letter about a printer, and a small thing to see to', () => {
  it('never names a day, a season or the time, because it may come on any of them', () => {
    // 1. Set up: every letter from everywhere, and everything said over a small thing
    const said = [...inThePrintLetters(), ...inTheSmallThings()]

    // 2. Do one thing: look for one in any of it
    const wrong = said.filter(({ words }) => /\b(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days?\b|\b(?:spring|summer|autumn|winter|noon|midnight|o’clock)\b/.test(words))

    // 3. Check: there is a lot of it, and none has one
    expect(said.length).toBeGreaterThan(200)
    expect(wrong).toEqual([])
  })
})

describe('where something goes', () => {
  it('is never only “the café”, because Great Wobbling has one as well, and you may be holding it at home', () => {
    // 1. Set up: where every part goes, as the bottom line and the notebook put it
    const places = Object.values(partWords).map(({ where }) => where)

    // 2. Do one thing: look for a café with no name
    const wrong = places.filter(where => where.includes('the café'))

    // 3. Check: there is none, and the one up the mountain goes by its own
    expect(wrong).toEqual([])
    expect(places).toContain('outside the Spirit Level')
  })
})

describe('what you see as you measure', () => {
  it('is never in anybody’s own voice, because it comes up with no name on it', () => {
    // 1. Set up: what is said about every part once it is measured, down the line as well
    const measured = Object.entries(partWords).map(([id, words]) => ({ id, words: words.measured }))

    // 2. Do one thing: look for an “I” in any of it
    const wrong = measured.filter(({ words }) => /\b(?:I|me|my)\b/i.test(words))

    // 3. Check: there are none
    expect(measured.length).toBeGreaterThan(100)
    expect(wrong).toEqual([])
  })
})

describe('fitz’s callipers', () => {
  it('are for practising with, because you may get them after the Marrow Show, where you were the judge', () => {
    // 1. Set up: everything said about them, whichever pair you make
    const { asks, about, steps, answers } = questWords['fairs-fair']!
    const measured = steps.flatMap(step => step.kind === 'make' ? [step.measured] : [])

    // 2. Do one thing: read what they are for, and what came of them
    const wanted = [asks.map(({ words }) => words).join(' '), about, ...measured]
    const ended = Object.values(answers!).map(({ ends }) => ends.map(({ words }) => words).join(' '))

    // 3. Check: it is a practice from beginning to end, so nobody wins a show you have already given the rosettes out at
    expect([...wanted, ...ended].filter(words => !/practi[cs]e/.test(words))).toEqual([])
  })
})
