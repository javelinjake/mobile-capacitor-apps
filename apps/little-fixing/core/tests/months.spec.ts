import type { Room, Use } from '../src/places/types'
import type { Month } from '../src/rules/calendar'
import type { Save, Who } from '../src/rules/types'
import type { Weather } from '../src/rules/weather'
import { describe, expect, it } from 'vitest'
import { rooms } from '../src/places/rooms'
import { allYear, look, rather, saysToday } from '../src/places/saying'
import { DAYS_IN_A_YEAR, monthOf, MONTHS } from '../src/rules/calendar'
import { howFarOn } from '../src/rules/planted'
import { village } from '../src/rules/village'
import { weatherOn, WEATHERS } from '../src/rules/weather'
import { idle } from '../src/story/people'
import { inMonths, weatherIs } from '../src/story/when'
import { fitted, kerbOver, saveWith } from './save-with'

/** A year in each of forty villages: every sky there is, in every month that has it. */
const DAYS: Save[] = Array.from({ length: 40 }, (_, seed) => Array.from({ length: DAYS_IN_A_YEAR }, (__, day) => saveWith({ seed, day: day + 1, apart: kerbOver }))).flat()
const SKIES = MONTHS.flatMap(month => WEATHERS.map(weather => DAYS.find(save => monthOf(save.day) === month && weatherOn(save) === weather)).filter(save => save !== undefined))

const on = (month: Month, weather: Weather) => SKIES.find(save => monthOf(save.day) === month && weatherOn(save) === weather)!
const saysOf = (who: Who, save: Save) => idle[who].filter(({ when }) => !when || when(village, save)).map(({ says }) => says)
const everybody = Object.keys(idle) as Who[]

type Look = Extract<Use, { kind: 'look' }>
const thing = (room: Room, id: string) => room.things.find(one => one.id === id)!.use as Look
const looks = Object.values(rooms).flatMap(room => room.things.flatMap(({ id, use }) => use.kind === 'look' ? [{ id: `${room.id} ${id}`, use }] : []))

describe('a line about a month', () => {
  it('is only said in its month, by twelve different people', () => {
    // 1. Set up: what everybody could say in each month, on a dry day in the first week of the game’s story
    const said = MONTHS.map(month => new Map(everybody.map(who => [who, new Set(saysOf(who, on(month, 'dry')))])))

    // 2. Do one thing: find the lines that can be heard in one month and no other
    const own = MONTHS.map((_, at) => everybody.flatMap(who => [...said[at]!.get(who)!].filter(line => said.every((heard, other) => other === at || !heard.get(who)!.has(line))).map(() => who)))

    // 3. Check: each month has one, and nobody has two
    expect(own.map(who => who.length)).toEqual(MONTHS.map(() => 1))
    expect(new Set(own.flat()).size).toBe(12)
  })

  it('never leaves anybody short of something to say', () => {
    // 1. Set up: every sky in every month
    expect(SKIES.length).toBeGreaterThan(40)

    // 2. Do one thing: count what each person has to say under it
    const short = SKIES.flatMap(save => everybody.filter(who => saysOf(who, save).length < 3).map(who => `${who} in ${monthOf(save.day)}`))

    // 3. Check: three things at least, always
    expect(short).toEqual([])
  })
})

describe('a line about the weather', () => {
  it('is not said about a day that is not like that', () => {
    // 1. Set up: a warm dry day, a wet one, a foggy one and a cold one
    const [warm, wet, foggy, cold] = [on('July', 'dry'), on('July', 'rain'), on('November', 'fog'), on('January', 'dry')]
    const has = (who: Who, save: Save, words: string) => saysOf(who, save).some(line => line.includes(words))

    // 2. Do one thing: listen for each line on the day it is for, and on one it is not
    const heard = [
      [has('Len', warm!, 'Weather’s holding'), has('Len', wet!, 'Weather’s holding')],
      [has('Bex', warm!, 'I know it’s warm'), has('Bex', cold!, 'I know it’s warm')],
      [has('Mags', wet!, 'Told you!'), has('Mags', warm!, 'Told you!')],
      [has('Mags', foggy!, 'end of my own boat'), has('Mags', cold!, 'end of my own boat')],
      [has('Joyce', warm!, 'won’t start without us'), has('Joyce', cold!, 'won’t start without us')],
    ]

    // 3. Check: only on its own day
    expect(heard).toEqual(heard.map(() => [true, false]))
  })
})

describe('a thing to look at', () => {
  it('says something else in some months, and goes back to what it said', () => {
    // 1. Set up: the lavender, in a summer, the winter after it, and the summer after that
    const lavender = thing(rooms.allotments, 'lavender')
    const [july, january] = [on('July', 'dry'), on('January', 'dry')]

    // 2. Do one thing: look at it in all three
    const said = [july, january, { ...july, day: july.day + DAYS_IN_A_YEAR }].map(save => saysToday(village, save, lavender)[0])

    // 3. Check: it hums, it stops, and it hums again
    expect(said[0]).toContain('It hums')
    expect(said[1]).toContain('stopped humming')
    expect(said[2]).toBe(said[0])
  })

  it('says what has happened to it since, whatever the month', () => {
    // 1. Set up: something with news about the radio, and something to say in January
    const use = allYear(look('Look', 'As ever.', { 'radio-knob': 'There’s news.' }), rather(inMonths('January'), 'It’s January.')) as Look
    const january = on('January', 'dry')

    // 2. Do one thing: look at it in January, before the radio is mended and after
    const said = [january, { ...january, fitted: fitted('radio-knob') }].map(save => saysToday(village, save, use)[0])

    // 3. Check: the news wins
    expect(said).toEqual(['It’s January.', 'There’s news.'])
  })

  it('has nothing written for it that can never be read', () => {
    // 1. Set up: everything that says something else in some months, or once the mill is turning and the stilts are standing still
    const turning = looks.filter(({ use }) => use.instead?.length)
    const hours = [7, 13, 20, 23]

    // 2. Do one thing: look at each one under every sky of every month, in the morning, the afternoon, the evening and at night, before the two biggest jobs down the line are done and after
    const unread = turning.flatMap(({ id, use }) => {
      const read = new Set([...SKIES, ...SKIES.map(save => ({ ...save, seen: ['nether-creak-mended', 'great-wobbling-mended'], fitted: fitted('mill-wheel', 'stilt-braces') }))].flatMap(save => hours.map(hour => saysToday(village, { ...save, minute: hour * 60 }, use)[0])))
      return [use.says[0]!, ...use.instead!.map(({ says }) => says[0]!)].filter(line => !read.has(line)).map(line => `${id}: ${line}`)
    })

    // 3. Check: all of it turns up some time in the year
    expect(turning.length).toBeGreaterThan(12)
    expect(unread).toEqual([])
  })
})

describe('what people have planted', () => {
  it('is all out in May, because that is how the game was drawn', () => {
    // 1. Set up: everything anybody grows
    const planted = ['beans', 'pumpkins', 'sunflowers', 'lavender', 'onions', 'geraniums', 'beds', 'maize'] as const

    // 2. Do one thing: see how far on each is in May, and in January
    const [may, january] = (['May', 'January'] as const).map(month => planted.map(what => howFarOn(what, month)))

    // 3. Check: all of it in May, and none of it in January
    expect(new Set(may)).toEqual(new Set(['out']))
    expect(january).not.toContain('out')
  })

  it('is never admired while there is nothing there', () => {
    // 1. Set up: everything to look at whose usual words are about something planted outdoors
    const NAMED = { 'geraniums': 'geraniums', 'Runner beans': 'beans', 'Three sunflowers': 'sunflowers', 'Pumpkins': 'pumpkins', 'Pat’s flowers': 'beds', 'Flowers, in half a barrel': 'beds', 'Fitz’s maize': 'maize' } as const
    const about = looks.flatMap(({ id, use }) => Object.entries(NAMED).filter(([words]) => use.says[0]!.includes(words)).map(([, what]) => ({ id, use, what })))

    // 2. Do one thing: look at each in every month, and find it called out when it is bare
    const wrong = about.flatMap(({ id, use, what }) => MONTHS.filter(month => howFarOn(what, month) === 'bare' && saysToday(village, on(month, 'dry'), use)[0] === use.says[0]).map(month => `${id} in ${month}`))

    // 3. Check: it never is, for any of the eleven
    expect(about.map(({ id }) => id)).toHaveLength(11)
    expect(wrong).toEqual([])
  })
})

describe('a test of the month or the sky', () => {
  it('counts on those days and no others', () => {
    // 1. Set up: a day in June and one in December, and a wet day and a dry one
    const days = [on('June', 'dry'), on('December', 'dry'), on('April', 'rain'), on('April', 'dry')]

    // 2. Do one thing: ask whether it is June, and whether it is wet
    const found = days.map(save => [inMonths('June')(village, save), weatherIs('rain', 'fog')(village, save)])

    // 3. Check: one of each
    expect(found).toEqual([[true, false], [false, false], [false, true], [false, false]])
  })
})
