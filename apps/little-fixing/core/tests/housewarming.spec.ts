import type { Save, Who } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { whereIs, whoIsIn } from '../src/places/people'
import { rooms } from '../src/places/rooms'
import { wayOn } from '../src/play/glance'
import { playScene, sceneIn, sceneWith } from '../src/play/scenes'
import { sleepsInUntil } from '../src/play/sleeping-in'
import { talkTo } from '../src/play/talk'
import { whatsOn } from '../src/play/whats-on'
import { bigDayOn } from '../src/rules/big-days'
import { dayName } from '../src/rules/calendar'
import { sleep } from '../src/rules/day'
import { isFreeEvening, isHouseLit, isPartyOn, PARTY, PARTY_ASKED } from '../src/rules/party'
import { village } from '../src/rules/village'
import { arriving } from '../src/rules/villages'
import { atTheParty } from '../src/story/party'
import { idle } from '../src/story/people'
import { scenes } from '../src/story/scenes'
import { everywhere, fitted, questsOver, saveWith, yourHouse } from './save-with'

const EVERYBODY = Object.keys(idle) as Who[]
const heardAll = scenes.map(({ id }) => id).filter(id => ![PARTY_ASKED, PARTY, 'after-the-housewarming'].includes(id))
/** Tuesday in October, with everything in the house mended and Bex with something to ask. */
function tuesday(changes: Partial<Save> = {}) {
  return saveWith({
    day: 58,
    minute: 10 * 60,
    open: everywhere,
    hasTicket: true,
    place: 'works-1',
    quests: questsOver,
    fitted: fitted(...village.parts.map(({ id }) => id), ...yourHouse),
    rewards: ['home-shelf', 'airing-cupboard', 'housewarming', 'big-plate'],
    seen: [...heardAll, arriving('much-rattling')],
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

    // 3. Check: hardly anybody, and then all twenty and the three from Much Rattling, each in one place
    expect(isPartyOn(before)).toBe(false)
    expect(inside[0]!.length).toBeLessThan(4)
    expect(inside[1]!.toSorted()).toEqual(EVERYBODY.toSorted())
  })

  it('has nobody there that you have never met', () => {
    // 1. Set up: somebody who has never been down the line
    const save = asked({ minute: 19 * 60, seen: [...heardAll, PARTY_ASKED].filter(id => id !== arriving('much-rattling')) })

    // 2. Do one thing: look for Hilda
    const hilda = whereIs(village, save, 'Hilda')

    // 3. Check: at home in her own shop, not in your garden
    expect(hilda?.room).not.toBe('garden')
  })

  it('has nobody there from a place you could never have been to', () => {
    // 1. Set up: a house that was finished first, with only the street and the harbour open past it, and then with the station as well
    const mended = (open: Save['open']) => fitted(...village.parts.filter(({ area }) => open.includes(area)).map(({ id }) => id), ...yourHouse)
    const evening = (...open: Save['open']) => asked({ minute: 19 * 60, open, fitted: mended(open), seen: [...heardAll.filter(id => id !== arriving('much-rattling')), PARTY_ASKED] })
    const guests = (save: Save) => Object.values(rooms).filter(({ area }) => area === 'home').flatMap(({ id }) => whoIsIn(village, save, id).map(({ who }) => who)).toSorted()

    // 2. Do one thing: see who has come
    const [few, more] = [guests(evening('home', 'street', 'harbour')), guests(evening('home', 'street', 'harbour', 'station'))]

    // 3. Check: the people you know, and Arthur and Tomasz once you could have met them
    expect(few).toEqual(['Bex', 'Dev', 'Dov', 'Kit', 'Len', 'Mags', 'Marta', 'Mrs Lall', 'Noor', 'Olwen', 'Pat', 'Sunita', 'Wren'])
    expect(more.filter(who => !few.includes(who))).toEqual(['Arthur', 'Ines', 'Tomasz'])
  })

  it('gives everybody one line, the first time you say hello', () => {
    // 1. Set up: the middle of it
    const save = asked({ minute: 19 * 60, seen: [...heardAll, arriving('much-rattling'), PARTY_ASKED, PARTY] })

    // 2. Do one thing: talk to all of them, twice
    const first = EVERYBODY.map(who => talkTo(village, save, who))
    const again = EVERYBODY.map((who, index) => talkTo(village, first[index]!.save, who))

    // 3. Check: what they came to say, once
    expect(first.map(({ says }) => says)).toEqual(EVERYBODY.map(who => [{ who, words: atTheParty[who] }]))
    expect(again.filter(({ says }, index) => says[0]?.words === atTheParty[EVERYBODY[index]!])).toEqual([])
  })

  it('has the line at the bottom count who is left to say hello to, and the footprints lead to them, until ten', () => {
    // 1. Set up: in the kitchen before Bex has said hers, after it, with one of them greeted, with all of them, and at ten
    const here = { following: null, isLed: false, here: 'kitchen' } as const
    const hellos = EVERYBODY.map(who => `party-${who}`)
    const heard = [...heardAll, arriving('much-rattling'), PARTY_ASKED, PARTY]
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

    // 3. Check: Wednesday, and there is no lying in past it
    expect(parties).toEqual([59])
    expect(sleepsInUntil(village, missed)).toBeNull()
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
