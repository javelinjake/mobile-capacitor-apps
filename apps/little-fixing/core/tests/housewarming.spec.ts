import type { Save, Who } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { whereIs, whoIsIn } from '../src/places/people'
import { rooms } from '../src/places/rooms'
import { wayOn } from '../src/play/glance'
import { guide } from '../src/play/guide'
import { yetToGreet } from '../src/play/party'
import { playScene, sceneIn, sceneWith } from '../src/play/scenes'
import { sleepsInUntil } from '../src/play/sleeping-in'
import { talkTo } from '../src/play/talk'
import { whatsOn } from '../src/play/whats-on'
import { bigDayOn } from '../src/rules/big-days'
import { dayName } from '../src/rules/calendar'
import { sleep } from '../src/rules/day'
import { MEETING_MERRIN } from '../src/rules/other-light'
import { isFreeEvening, isHouseLit, isPartyOn, PARTY, PARTY_ASKED } from '../src/rules/party'
import { village } from '../src/rules/village'
import { arriving, villages } from '../src/rules/villages'
import { atTheParty } from '../src/story/party'
import { idle } from '../src/story/people'
import { scenes } from '../src/story/scenes'
import { afterwards, everywhere, fitted, lightAnswered, questsOver, saveWith, yourHouse } from './save-with'

const EVERYBODY = Object.keys(idle) as Who[]
const heardAll = scenes.map(({ id }) => id).filter(id => ![PARTY_ASKED, PARTY, 'after-the-housewarming'].includes(id))
/** You have met everybody down the line. */
const comingDownTheLine = villages.map(({ id }) => arriving(id))
/** Tuesday in October, with everything in the house mended and Bex with something to ask. */
function tuesday(changes: Partial<Save> = {}) {
  return saveWith({
    day: 58,
    minute: 10 * 60,
    open: everywhere,
    hasTicket: true,
    place: 'works-1',
    quests: questsOver,
    fitted: fitted(...village.parts.map(({ id }) => id), ...yourHouse, ...afterwards),
    flashes: lightAnswered,
    rewards: ['home-shelf', 'airing-cupboard', 'housewarming', 'big-plate'],
    seen: [...heardAll, ...comingDownTheLine],
    ...changes,
  })
}
function asked(changes: Partial<Save> = {}) {
  const save = tuesday()
  return { ...playScene(village, save, sceneWith(village, save, 'Bex')!).save, ...changes }
}

describe('the housewarming', () => {
  it('is Bex asking on a free day, and never on one with something else that evening', () => {
    // 1. Set up: every day of a year with the house done, at ten in the morning. The light came back on the first of them
    const days = Array.from({ length: 84 }, (_, index) => index + 2)

    // 2. Do one thing: see when she would ask
    const free = days.filter(day => sceneWith(village, tuesday({ day }), 'Bex')?.id === PARTY_ASKED)
    const late = sceneWith(village, tuesday({ minute: 18 * 60 }), 'Bex')

    // 3. Check: never a Friday, a Saturday or a big day, never an hour before, and there is always one inside a week
    expect(free.filter(day => ['Friday', 'Saturday'].includes(dayName(day)) || bigDayOn(day))).toEqual([])
    expect(free).toEqual(days.filter(day => isFreeEvening({ day, fitted: {} })))
    expect(Math.max(...free.slice(1).map((day, index) => day - free[index]!))).toBeLessThanOrEqual(4)
    expect(late?.id).not.toBe(PARTY_ASKED)
  })

  it('has every single person in your house at six, and not before', () => {
    // 1. Set up: the same day once she has asked, just before six and on the dot
    const [before, six] = [asked({ minute: 18 * 60 - 1 }), asked({ minute: 18 * 60 })]
    const yours = Object.values(rooms).filter(({ area }) => area === 'home')

    // 2. Do one thing: count who is in your rooms and your garden
    const inside = [before, six].map(save => yours.flatMap(({ id }) => whoIsIn(village, save, id).map(({ who }) => who)))

    // 3. Check: hardly anybody, and then all twenty, the three from Much Rattling, and Merrin from across the water, each in one place
    expect(isPartyOn(before)).toBe(false)
    expect(inside[0]!.length).toBeLessThan(4)
    expect(inside[1]!.toSorted()).toEqual(EVERYBODY.toSorted())
  })

  it('is not on an evening with something else on it, though you were asked and missed the first one', () => {
    // 1. Set up: seven in the evening on Thursday, when you were asked, and on the three evenings after it. She has asked you once
    const evenings = [60, 61, 62, 63].map(day => asked({ day, minute: 19 * 60 }))

    // 2. Do one thing: see whether they are round
    const on = evenings.map(isPartyOn)

    // 3. Check: not on the market’s evening or the stall’s, and on Sunday they are back
    expect(evenings.map(({ day }) => dayName(day))).toEqual(['Thursday', 'Friday', 'Saturday', 'Sunday'])
    expect(on).toEqual([true, false, false, true])
  })

  it('has nobody there that you have never met', () => {
    // 1. Set up: somebody who has never been down the line
    const save = asked({ minute: 19 * 60, seen: [...heardAll, PARTY_ASKED].filter(id => !comingDownTheLine.includes(id)) })

    // 2. Do one thing: look for Hilda
    const hilda = whereIs(village, save, 'Hilda')

    // 3. Check: at home in her own shop, not in your garden
    expect(hilda?.room).not.toBe('garden')
  })

  it('has nobody there from a place you could never have been to', () => {
    // 1. Set up: a house that was finished first, with only the street and the harbour open past it, and then with the station as well
    const mended = (open: Save['open']) => fitted(...village.parts.filter(({ area }) => open.includes(area)).map(({ id }) => id), ...yourHouse)
    const evening = (...open: Save['open']) => asked({ minute: 19 * 60, open, fitted: mended(open), seen: [...heardAll.filter(id => ![...comingDownTheLine, MEETING_MERRIN].includes(id)), PARTY_ASKED] })
    const guests = (save: Save) => Object.values(rooms).filter(({ area }) => area === 'home').flatMap(({ id }) => whoIsIn(village, save, id).map(({ who }) => who)).toSorted()

    // 2. Do one thing: see who has come
    const [few, more] = [guests(evening('home', 'street', 'harbour')), guests(evening('home', 'street', 'harbour', 'station'))]

    // 3. Check: the people you know, and Arthur and Tomasz once you could have met them
    expect(few).toEqual(['Bex', 'Dev', 'Dov', 'Kit', 'Len', 'Mags', 'Marta', 'Mrs Lall', 'Noor', 'Olwen', 'Pat', 'Sunita', 'Wren'])
    expect(more.filter(who => !few.includes(who))).toEqual(['Arthur', 'Ines', 'Tomasz'])
  })

  it('gives everybody one line, the first time you say hello', () => {
    // 1. Set up: the middle of it
    const save = asked({ minute: 19 * 60, seen: [...heardAll, ...comingDownTheLine, PARTY_ASKED, PARTY] })

    // 2. Do one thing: talk to all of them, twice
    const first = EVERYBODY.map(who => talkTo(village, save, who))
    const again = EVERYBODY.map((who, index) => talkTo(village, first[index]!.save, who))

    // 3. Check: what they came to say, once
    expect(first.map(({ says }) => says)).toEqual(EVERYBODY.map(who => [{ who, words: atTheParty[who] }]))
    expect(again.filter(({ says }, index) => says[0]?.words === atTheParty[EVERYBODY[index]!])).toEqual([])
  })

  it('has nobody saying what day of the week it is, as it can be any of them', () => {
    // 1. Set up: everybody’s line, and the words for a sort of day
    const days = /week-?(?:day|night|end)|(?:mon|tues|wednes|thurs|fri|satur|sun)day/i

    // 2. Do one thing: look for one in each of them
    const said = Object.values(atTheParty).filter(line => days.test(line))

    // 3. Check: nobody does
    expect(said).toEqual([])
  })

  it('has the line at the bottom count who is left to say hello to, and the footprints lead to them, until ten', () => {
    // 1. Set up: in the kitchen before Bex has said hers, after it, with one of them greeted, with all of them, and at ten
    const here = { following: null, isLed: false, here: 'kitchen' } as const
    const hellos = EVERYBODY.map(who => `party-${who}`)
    const heard = [...heardAll, ...comingDownTheLine, PARTY_ASKED, PARTY]
    const party = (seen: string[], minute = 19 * 60) => asked({ minute, seen })
    const evenings = [party(heard.filter(id => id !== PARTY)), party(heard), party([...heard, 'party-Pat']), party([...heard, ...hellos]), party(heard, 22 * 60)]

    // 2. Do one thing: read the line for each, and see where somebody who is led would be sent
    const lines = evenings.map(save => wayOn(village, save, here).words)
    const led = wayOn(village, evenings[1]!, { ...here, isLed: true })

    // 3. Check: Bex first, then everybody, then one fewer, and nothing about it once they are done or it is late
    expect(lines.slice(0, 3)).toEqual(['Everybody’s round at yours', `Everybody’s here, ${EVERYBODY.length} to say hello to`, `Everybody’s here, ${EVERYBODY.length - 1} to say hello to`])
    expect(lines.slice(3).filter(line => line.includes('hello'))).toEqual([])
    expect(led.words).toMatch(/^Say hello to /)
    expect(whereIs(village, evenings[1]!, (led.to as { who: Who }).who)?.room).toBe('kitchen')
  })

  it('plays as you walk into the kitchen, and there are three drawings in a tin', () => {
    // 1. Set up: ten past six, at the bottom of the stairs
    const save = asked({ minute: 18 * 60 + 10 })

    // 2. Do one thing: walk in
    const scene = sceneIn(village, save, 'kitchen')!
    const after = playScene(village, save, scene)

    // 3. Check: the three of them, and only from then on
    expect(scene.id).toBe(PARTY)
    expect(save.designs).toEqual([])
    expect(after.save.designs).toEqual(['lighthouse-night-light', 'door-key-ring', 'postcard-holder'])
  })

  it('comes round again if you miss it, and is something to get up for', () => {
    // 1. Set up: Tuesday evening, and you went to bed
    const missed = sleep(village, asked({ minute: 21 * 60 }))

    // 2. Do one thing: look at the calendar, and at the bed
    const parties = Array.from({ length: 7 }, (_, index) => missed.day + index).filter(day => whatsOn(village, missed, day).some(({ kind }) => kind === 'party'))

    // 3. Check: Wednesday
    expect(parties).toEqual([59])
  })

  it('is something to get up for, on a morning when there is nothing else', () => {
    // 1. Set up: a Tuesday in June and a Friday in February with nobody needing anything. She has asked everybody, and on the last of them they have been
    const seen = [...heardAll, ...comingDownTheLine, PARTY_ASKED]
    const nothingOn = { fitted: fitted(...village.parts.map(({ id }) => id).filter(id => id !== 'lens-gear'), ...yourHouse), seen, lastFitted: { Ida: 9 } }
    const saves = [asked({ ...nothingOn, day: 9 }), asked({ ...nothingOn, day: 68 }), asked({ ...nothingOn, day: 9, seen: [...seen, PARTY] })]

    // 2. Do one thing: see how far the bed would go
    const until = saves.map(save => sleepsInUntil(village, save))

    // 3. Check: nowhere on the day itself, to Sunday and no further from the Friday, and as far as it likes once they have been
    expect(until[0]).toBeNull()
    expect(until[1]).toBe(70)
    expect(until[2]).toBeGreaterThan(9)
  })

  it('is what the line at the bottom says all day, when there is nothing else to do before six', () => {
    // 1. Set up: the same quiet Tuesday at eleven in the morning, before Bex has said anything and after
    const seen = [...heardAll, ...comingDownTheLine]
    const quiet = asked({ day: 9, minute: 11 * 60, fitted: fitted(...village.parts.map(({ id }) => id).filter(id => id !== 'lens-gear'), ...yourHouse), lastFitted: { Ida: 9 }, place: 'works-3' })
    const saves = [{ ...quiet, seen }, { ...quiet, seen: [...seen, PARTY_ASKED] }, { ...quiet, asked: ['radio-knob'], seen: [...seen, PARTY_ASKED] }]

    // 2. Do one thing: ask what is next
    const lines = saves.map(save => guide(village, save).words)

    // 3. Check: nothing about it, then when they are coming, and never before a job
    expect(lines[0]).not.toContain('coming round')
    expect(lines[1]).toBe('Everybody’s coming round at 6:00pm')
    expect(lines[2]).not.toContain('coming round')
  })

  it('is never on the night the light comes back', () => {
    // 1. Set up: a Tuesday, and the same one if the lens gear went in this morning
    const save = tuesday()
    const lit = { ...save, fitted: { ...save.fitted, 'lens-gear': { ...save.fitted['lens-gear']!, day: save.day } } }

    // 2. Do one thing: ask whether the evening is free
    const free = [save, lit].map(isFreeEvening)

    // 3. Check: only the ordinary one
    expect(free).toEqual([true, false])
  })

  it('leads to whoever is in the room with you first', () => {
    // 1. Set up: the middle of it, with everybody still to say hello to
    const save = asked({ minute: 19 * 60, seen: [...heardAll, ...comingDownTheLine, PARTY_ASKED, PARTY] })
    const yours = ['bedroom', 'bathroom', 'kitchen', 'garden'] as const

    // 2. Do one thing: stand in each room, and see where the first of them is
    const first = yours.map(room => whereIs(village, save, yetToGreet(village, save, room)[0]!)!.room)

    // 3. Check: in that one
    expect(first).toEqual(yours)
  })

  it('has nobody talking shop: what they have to tell you keeps until the morning', () => {
    // 1. Set up: Fitz with maize to tell you about, that afternoon, at the party, and the day after
    const seen = [...heardAll, ...comingDownTheLine, PARTY_ASKED, PARTY].filter(id => !id.startsWith('reward-maize'))
    const at = (changes: Partial<Save>) => asked({ rewards: [...tuesday().rewards, 'maize'], seen, ...changes })

    // 2. Do one thing: talk to him at each
    const heard = [at({ minute: 15 * 60 }), at({ minute: 19 * 60 }), at({ day: 59, seen: [...seen, 'housewarming-over'] })].map(save => talkTo(village, save, 'Fitz').says[0]!.words)

    // 3. Check: his news, his marrow, and his news
    expect(heard[1]).toBe(atTheParty.Fitz)
    expect(heard[0]).toBe(scenes.find(({ id }) => id === 'reward-maize')!.says[0]!.words)
    expect(heard[2]).toBe(heard[0])
  })

  it('has Ida at it, and not up at the light waiting to show you the boats', () => {
    // 1. Set up: the night boats still to be told about, and seven in the evening
    const save = asked({ minute: 19 * 60, rewards: [...tuesday().rewards, 'night-boats'], seen: [...heardAll, PARTY_ASKED].filter(id => id !== 'reward-night-boats') })

    // 2. Do one thing: look for her from your kitchen, and then from the lens room
    const rooms = [whereIs(village, save, 'Ida', 'kitchen')?.room, whereIs(village, save, 'Ida', 'lens-room')?.room]

    // 3. Check: at yours, unless you have gone all the way up there
    expect(rooms).toEqual(['bedroom', 'lens-room'])
  })

  it('is over in the morning, and there is a lamp in every window ever after', () => {
    // 1. Set up: the day before, the party, and the same with you at it
    const there = playScene(village, asked({ minute: 19 * 60 }), sceneIn(village, asked({ minute: 19 * 60 }), 'kitchen')!).save

    // 2. Do one thing: go to bed twice
    const morning = sleep(village, { ...there, minute: 23 * 60 })
    const next = sleep(village, { ...morning, minute: 21 * 60 })

    // 3. Check: lit from the moment they come, and nobody comes again
    expect([tuesday(), there, morning, next].map(isHouseLit)).toEqual([false, true, true, true])
    expect([{ ...morning, minute: 19 * 60 }, { ...next, minute: 19 * 60 }].map(isPartyOn)).toEqual([false, false])
    expect(sceneIn(village, morning, 'bedroom')?.id).toBe('after-the-housewarming')
  })
})
