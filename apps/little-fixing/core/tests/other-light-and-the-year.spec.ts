import type { RoomId, Save } from '../src'
import { describe, expect, it } from 'vitest'
import { bigDayOn, chapterStories, DAYS_IN_A_YEAR, decodeSave, guide, labelFor, messageWaiting, messageWords, monthOf, MONTHS, press, rooms, sceneIn, scenes, sleep, storySoFar, village, villages, wake, wayOn, weatherOn, whereIs, whoIsIn } from '../src'
import { canWaitForTheDark, properlyDark } from '../src/rules/after-dark'
import { isMonday } from '../src/rules/calendar'
import { BOAT_IN, FOR_THE_SKERRY, MEETING_MERRIN } from '../src/rules/other-light'
import { afterTheLight, beenToTheBigDay } from './other-light-player'
import { fitted } from './save-with'

/** Where The Other Light meets the big days, the weather and everything else a year has in it. */

const EGG_HUNT = 83
const PANCAKE_RACE = 65
const WAKING_THE_TREES = 62
const BONFIRE_NIGHT = 47 + DAYS_IN_A_YEAR
const TEN = 10 * 60
const upTo = (...parts: string[]) => ({ ...afterTheLight(50, 0).fitted, ...fitted(...parts) })
const light = rooms['lens-room'].things.find(({ id }) => id === 'other-light')!

/** The wheel is made, and the light has something new to say. */
const somethingToRead = (day: number, changes: Partial<Save> = {}): Save => ({ ...afterTheLight(50, day - 50, { seen: ['another-light', 'answering'] }), minute: TEN, fitted: upTo('shutter-slats', 'shutter-handle', 'code-wheel'), ...changes })
/** The handle for the shutter went in the day before, and Wren wants a go. */
const wrenWantsAGo = (day: number, changes: Partial<Save> = {}): Save => ({ ...somethingToRead(day), seen: afterTheLight(50, 0, { seen: ['another-light'] }).seen, ...changes })
const isOffered = (save: Save) => labelFor(village, save, { thing: light }) === 'Read the light'
const met = (day: number, minute: number): Save => ({ ...somethingToRead(day, { minute }), seen: scenes.map(({ id }) => id), fitted: upTo('mooring-ring', FOR_THE_SKERRY) })

describe('ida’s letter about it', () => {
  it('is what you are sent to first, wherever you are, because it asks you up to see what you would by then have seen', () => {
    // 1. Set up: the first morning of it, out at the works, with her letter on the mat, and then with it read
    const morning = { ...afterTheLight(50, 7), minute: TEN, letters: [{ id: 'chapter:other-light', day: 57 }] } as Save
    const read = { ...morning, letters: [{ id: 'chapter:other-light', day: 57, isRead: true }] } as Save

    // 2. Do one thing: ask what is next
    const next = [morning, read].map(save => guide(village, save, null, 'works').words)

    // 3. Check: the letter, and then the lens room
    expect(next).toEqual(['There’s a letter on the mat', 'Wren’s seen something from the lens room'])
  })

  it('finds somebody who saved the evening before it comes, and somebody with no room on the mat for it goes up without', () => {
    // 1. Set up: the evening before the first morning of it, saved and opened again: with nothing on the mat, and with two letters there already
    const evening = { ...afterTheLight(50, 6), minute: 21 * 60 }
    const full = { ...evening, letters: ['away:1', 'away:2'].map(id => ({ id, day: 55 })) }
    const opened = [evening, full].map((save) => {
      const read = decodeSave(village, JSON.parse(JSON.stringify(save)))
      return read.ok ? read.value : expect.fail('it would not open')
    })

    // 2. Do one thing: go to bed, and read the line at the bottom from the works
    const mornings = opened.map(save => sleep(village, save))
    const next = mornings.map(save => wayOn(village, save, { following: null, isLed: false, here: 'works' }).words)

    // 3. Check: the letter is there for the first, with one from away, and is said first, and the second is sent straight up to the lens room
    expect(mornings.map(({ letters }) => letters.some(({ id }) => id === 'chapter:other-light'))).toEqual([true, false])
    expect(next).toEqual(['There are two letters on the mat', 'Wren’s seen something from the lens room'])
  })

  it('is old news once you have been up there, so it keeps until you are home, and nobody down the line is told about it', () => {
    // 1. Set up: her letter still on the mat, out at the works when Wren wants a go of the shutter, and at Much Rattling before you have been up at all
    const unread = [{ id: 'chapter:other-light', day: 57 }]
    const been = wrenWantsAGo(57, { letters: unread })
    const away = { ...afterTheLight(50, 7), minute: TEN, letters: unread }
    const look = (save: Save, here: RoomId) => wayOn(village, save, { following: null, isLed: false, here }).words

    // 2. Do one thing: read the line at the bottom, out and about and then in your own kitchen
    const lines = [look(been, 'works'), guide(village, been, null, 'works').words, look(away, 'tea-room'), look(been, 'kitchen')]

    // 3. Check: only your own kitchen has the letter in it
    expect(lines.map(words => words === 'There’s a letter on the mat')).toEqual([false, false, false, true])
  })
})

describe('the other light, on a day with something else on', () => {
  it.each([['the Pancake Race', PANCAKE_RACE], ['the Egg Hunt', EGG_HUNT]])('waits until you have been to %s, and is there as soon as you have', (_, day) => {
    // 1. Set up: ten in the morning, with something new to read, and Wren after a go of the shutter
    const [toRead, toWatch] = [somethingToRead(day), wrenWantsAGo(day)]

    // 2. Do one thing: go up to the light, before the day’s doings and after them
    const before = press(village, toRead, { thing: light }, 0, [])

    // 3. Check: beforehand it keeps, says so, and sends nobody up there. Afterwards it is all waiting
    expect(messageWaiting(toRead)).not.toBeNull()
    expect([before.then, before.save, before.says.length]).toEqual([undefined, toRead, 1])
    expect(guide(village, toRead).to).not.toMatchObject({ thing: 'other-light' })
    expect([isOffered(toRead), sceneIn(village, toWatch, 'lens-room')?.id]).toEqual([false, undefined])
    expect([isOffered(beenToTheBigDay(toRead)), sceneIn(village, beenToTheBigDay(toWatch), 'lens-room')?.id]).toEqual([true, 'answering'])
  })

  it('does not wait for something that is still going on after dark', () => {
    // 1. Set up: the morning of Waking the Trees, which goes on until eight
    const save = somethingToRead(WAKING_THE_TREES)

    // 2. Do one thing: ask whether there is time to stop until it is dark
    const isTime = canWaitForTheDark(save)

    // 3. Check: there is, and there is an hour or more left of the trees by then
    expect(isTime).toBe(weatherOn(save) !== 'fog')
    expect(bigDayOn(save.day)!.closes - properlyDark(save.day)).toBeGreaterThanOrEqual(60)
  })

  it.each(MONTHS)('never takes you past a big day you have not been to, at any hour of any day in %s', (month) => {
    // 1. Set up: every hour of the month, in the second year, from breakfast to bedtime
    const days = Array.from({ length: DAYS_IN_A_YEAR }, (_, index) => index + 1 + DAYS_IN_A_YEAR).filter(day => monthOf(day) === month)
    const moments = days.flatMap(day => Array.from({ length: 14 }, (_, hour) => somethingToRead(day, { minute: (8 + hour) * 60 })))

    // 2. Do one thing: find where you could stop until it is dark, on a day with something still to go to
    const waits = moments.filter(save => canWaitForTheDark(save) && bigDayOn(save.day) && save.minute < bigDayOn(save.day)!.closes && save.minute < properlyDark(save.day))

    // 3. Check: there is an hour left of it, every time, and on an ordinary clear day you never have to wait
    expect(waits.filter(({ day }) => bigDayOn(day)!.closes - properlyDark(day) < 60)).toEqual([])
    expect(moments.filter(save => !bigDayOn(save.day) && weatherOn(save) !== 'fog').every(canWaitForTheDark)).toBe(true)
  })

  it('cannot be read or answered through fog, and has not gone anywhere when it lifts', () => {
    // 1. Set up: a foggy day in February or March, and the first clear one after it
    const days = Array.from({ length: 400 }, (_, seed) => somethingToRead(67, { seed }))
    const foggy = days.find(save => weatherOn(save) === 'fog')!
    const clear = Array.from({ length: 7 }, (_, on) => ({ ...foggy, day: foggy.day + on })).find(save => weatherOn(save) !== 'fog')!

    // 2. Do one thing: look out at it on both
    const [inFog, after] = [foggy, clear].map(save => press(village, save, { thing: light }, 0, []))

    // 3. Check: nothing but fog on the first, with nobody sent up to look at it, and the same thing to read on the second
    expect([inFog!.then, inFog!.says[0]!.words]).toEqual([undefined, expect.stringContaining('fog')])
    expect(guide(village, foggy).to).not.toMatchObject({ thing: 'other-light' })
    expect(sceneIn(village, { ...foggy, seen: wrenWantsAGo(67).seen }, 'lens-room')).toBeNull()
    expect([after!.then, messageWaiting(clear)]).toEqual([{ kind: 'light' }, messageWaiting(foggy)])
  })
})

describe('the letter and the boat, on a day with something else on', () => {
  it.each(MONTHS)('never makes more than three boxes of a morning, whatever else there is, in %s', (month) => {
    // 1. Set up: a light that came back three nights before, on every night of the month, with prints to come off as well
    const nights = Array.from({ length: DAYS_IN_A_YEAR }, (_, index) => index + DAYS_IN_A_YEAR).filter(day => monthOf(day + 1) === month)
    const evenings = nights.map((day): Save => ({ ...afterTheLight(day - 2, 2), minute: 21 * 60, printers: [{ id: 'printer-1', kind: 'small', job: { part: 'gate-handle', plastic: 'ASA', left: 30, total: 40, count: 1 } as unknown as Save['printers'][number]['job'] }] }))

    // 2. Do one thing: go to bed, and wake up to a letter
    const mornings = evenings.map(evening => ({ evening, morning: sleep(village, evening) })).map(({ evening, morning }) => ({ morning, says: wake(village, evening, morning, 'slept').says }))

    // 3. Check: the letter came every time, on top of anything else on the mat, and nobody has more than three boxes to press through
    expect(mornings.every(({ morning }) => morning.letters[0]?.id === 'chapter:other-light')).toBe(true)
    expect(new Set(mornings.map(({ morning }) => morning.letters.slice(1).map(({ id }) => id).join()))).toEqual(new Set(['', 'away:1']))
    expect(Math.max(...mornings.map(({ says }) => says.length))).toBeLessThanOrEqual(3)
  })

  it('puts the letter from the chapter first on the mat, then the postcard, and keeps the letter from away for when there is room', () => {
    // 1. Set up: every Sunday night of a year with that letter due in the morning, and something posted the week before
    const sundays = Array.from({ length: DAYS_IN_A_YEAR }, (_, index) => index + DAYS_IN_A_YEAR).filter(day => isMonday(day + 1))
    const evenings = sundays.map((day): Save => ({ ...afterTheLight(day - 9, 9), minute: 21 * 60, letters: [{ id: 'away:1', day: day - 6, isRead: true }], posted: [{ card: '1:neat:1', day: day - 3 }] }))

    // 2. Do one thing: sleep, and then clear the mat and sleep again
    const first = evenings.map(evening => ({ evening, morning: sleep(village, evening) }))
    const next = first.map(({ morning }) => sleep(village, { ...morning, minute: 21 * 60, letters: morning.letters.map(letter => ({ ...letter, isRead: true as const })) }))

    // 3. Check: two on the mat, in that order, in three boxes at most, and the other one the day after
    expect(new Set(first.map(({ morning }) => morning.letters.slice(1).map(({ id }) => id).join()))).toEqual(new Set(['chapter:other-light,postcard:1:neat:1']))
    expect(Math.max(...first.map(({ evening, morning }) => wake(village, evening, morning, 'slept').says.length))).toBeLessThanOrEqual(3)
    expect(next.every(({ letters }) => letters.some(({ id, isRead }) => id === 'away:2' && !isRead))).toBe(true)
  })

  it('has one new thing to tell you a morning: the plans the day after the light, and the puzzle tin the day after that', () => {
    // 1. Set up: the night that the light came back, for somebody who has been told about the railcar and the stall
    const lit = afterTheLight(50, 0)
    const night: Save = { ...lit, minute: 21 * 60, seen: [...lit.seen, 'first-sheet', 'first-stall', 'first-lane', 'first-step', 'first-lent'] }

    // 2. Do one thing: wake up twice
    const one = sleep(village, night)
    const heard = wake(village, night, one, 'slept')
    const evening = { ...heard.save, minute: 21 * 60 }
    const again = wake(village, evening, sleep(village, evening), 'slept')

    // 3. Check: one of them each morning, and never both
    const words = [heard, again].map(({ says }) => says.map(line => line.words).join(' '))
    expect(words.map(said => [said.includes('board'), said.includes('a tin on the bench')])).toEqual([[true, false], [false, true]])
  })

  it('leaves time for both the boat and the Egg Hunt, which are on the same Saturday', () => {
    // 1. Set up: that Saturday, with the handle in your hands and the boat in, before the hunt and in the middle of it
    const at = (minute: number): Save => ({ ...somethingToRead(EGG_HUNT, { minute }), seen: [...scenes.map(({ id }) => id).filter(id => id !== MEETING_MERRIN), BOAT_IN], fitted: upTo('mooring-ring'), asked: [FOR_THE_SKERRY], measured: [FOR_THE_SKERRY], carrying: [{ part: FOR_THE_SKERRY, plastic: 'ASA' }] })

    // 2. Do one thing: look along the harbour at both times
    const found = [at(8 * 60), at(11 * 60)].map(save => ({ scene: sceneIn(village, save, 'harbour')?.id, isThere: whoIsIn(village, save, 'harbour').some(({ who }) => who === 'Merrin') }))

    // 3. Check: Merrin is there to be met at either, and the bottom line has the hunt first while it is on
    expect(found).toEqual([{ scene: MEETING_MERRIN, isThere: true }, { scene: MEETING_MERRIN, isThere: true }])
    expect(guide(village, at(11 * 60)).words).toContain('Egg Hunt')
  })

  it('says nothing that is only true on one day, because the boat and the light both wait for you', () => {
    // 1. Set up: all that is said over the pictures, and what you make of each message
    const { finale, words } = chapterStories['other-light']!
    const said = [...finale!.map(line => line.words), ...Object.values(messageWords).map(({ read }) => read), words.before, words.during]

    // 2. Do one thing: look for the name of a day or a month
    const named = said.filter(line => /\b(?:\w+day|January|February|March|April|morning)\b/.test(line))

    // 3. Check: there is none
    expect(named).toEqual([])
  })
})

describe('merrin, among everybody else', () => {
  it('stands with the rest on Bonfire Night once you have met, and nobody has heard of them before that', () => {
    // 1. Set up: the second Bonfire Night, which is a Friday, for somebody who has met Merrin and somebody who has not
    const evening = met(BONFIRE_NIGHT, 18 * 60 + 30)
    const stranger = { ...evening, seen: evening.seen.filter(id => id !== MEETING_MERRIN), fitted: upTo('mooring-ring') }

    // 2. Do one thing: look for Merrin in the morning and the evening
    const spots = [met(BONFIRE_NIGHT, TEN), evening, stranger].map(save => whereIs(village, save, 'Merrin'))

    // 3. Check: beside the boat, then in the crowd, and for the other nowhere at all
    expect(spots.map(spot => spot?.at ?? null)).toEqual([rooms.harbour.spots.jetty!.at, { x: 20, y: 18 }, null])
  })

  it('is never where nobody could stand, on any Friday of the year', () => {
    // 1. Set up: every Friday of a year, at every hour
    const fridays = Array.from({ length: DAYS_IN_A_YEAR }, (_, index) => index + DAYS_IN_A_YEAR).filter(day => isMonday(day - 4))
    const moments = fridays.flatMap(day => [8, 12, 16, 19, 21].map(hour => met(day, hour * 60)))

    // 2. Do one thing: see what is under them, and who else is on the same spot
    const clashes = moments.filter((save) => {
      const { at } = whereIs(village, save, 'Merrin')!
      const isOn = ({ x, y }: { x: number, y: number }) => x === at.x && y === at.y
      return rooms.harbour.things.some(thing => (thing.when?.(save) ?? true) && thing.at.some(isOn)) || whoIsIn(village, save, 'harbour').filter(person => isOn(person.at)).length > 1
    })

    // 3. Check: nothing, and nobody
    expect(fridays).toHaveLength(12)
    expect(clashes.map(({ day, minute }) => [day, minute])).toEqual([])
  })
})

describe('the chapters down the line', () => {
  it('have a row each on the story page, between the light and the other light, once you have been', () => {
    // 1. Set up: a year where everything there is has been done
    const save = met(DAYS_IN_A_YEAR + 5, TEN)

    // 2. Do one thing: read the story so far
    const told = storySoFar(village, save).map(({ id }) => id)

    // 3. Check: every village there is, in the order they open
    expect(told.slice(told.indexOf('the-light'))).toEqual(['the-light', ...villages.map(({ id }) => id), 'other-light'])
  })
})
