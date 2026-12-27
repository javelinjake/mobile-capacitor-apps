import type { Save } from '@ld/little-fixing-core'
import type { Moment } from '@/world/places/types'
import { chapterStories, flashing, hasAnswered, hasMetMerrin, isDone, isLitAt, messages, monthOf, village, weatherOn } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { finaleFilm, lastSceneOf } from '@/features/finale'
import { openStored, STORED } from '@/features/playtest/villages'
import { chapterNoises } from '@/game/chapter-noises'
import { createSession } from '@/game/session'
import { places } from '@/world/places'
import { helloSave, UP_TO_THE_RING, winterSave } from './after-the-light'
import { standInCanvas } from './canvas'
import { gameWith } from './page'
import { createRobot } from './robot'

beforeEach(() => standInCanvas())
afterEach(() => vi.restoreAllMocks())

const saveOf = (patch: Partial<Save>) => gameWith(patch).getShown().save
const at = (save: Save, now = 0, isCalm = false): Moment => ({ save, now, isCalm, lamps: 1, you: { x: 0, y: 0 } })
const lookOf = (room: 'lens-room' | 'harbour' | 'kitchen', name: string, moment: Moment) => places[room].sprites.find(sprite => sprite.name === name)!.now!(moment)
/** The first day from this one with weather like that, or without it. */
const dayWith = (from: number, isFoggy: boolean) => Array.from({ length: 60 }, (_, later) => from + later).find(day => (weatherOn(saveOf({ day })) === 'fog') === isFoggy)!
const CHAPTER_JOBS = village.extras.filter(({ set }) => set === 'other-light').map(({ id }) => id)

describe('the light across the water', () => {
  it('is not there at all until the ending is over and it is January', () => {
    // 1. Set up: a clear night three days after the light came back, and one in January
    const [before, after] = [winterSave([], { day: dayWith(48, false) }), winterSave([], { day: dayWith(57, false) })].map(saveOf)

    // 2. Do one thing: look out of the lens room on each
    const seen = [before!, after!].map(save => lookOf('lens-room', 'skerry', at(save)))

    // 3. Check: only sea, and then somebody
    expect(seen).toEqual([null, 'night'])
  })

  it('has fog in every window of the lens room on a foggy day, with no stars, no ships and no light through it', () => {
    // 1. Set up: a foggy night in February, a clear one, and a foggy one in November with the ending still to come
    const [foggy, clear] = [dayWith(66, true), dayWith(66, false)].map(day => at(saveOf(helloSave({ day }))))
    const ending = at(saveOf({ day: Array.from({ length: 400 }, (_, year) => 43 + year).find(day => monthOf(day) === 'November' && weatherOn(saveOf({ day })) === 'fog')! }))
    const outside = ['fog-outside', 'fog-outside-dark', 'panes-lit', 'ships', 'skerry', 'skerry-lit']

    // 2. Do one thing: see what there is to look at on each
    const seen = [foggy!, clear!, ending].map(moment => outside.filter(name => lookOf('lens-room', name, moment) !== null))

    // 3. Check: only the fog on the first, all but the fog on the second, and nothing at all in the way of the ending
    expect(seen).toEqual([['fog-outside', 'fog-outside-dark'], ['panes-lit', 'ships', 'skerry', 'skerry-lit'], ['panes-lit']])
  })

  it.each(['lens-room', 'harbour'] as const)('says out in the dark exactly what its page has written down (%s)', (room) => {
    // 1. Set up: a clear night in February, and ten seconds of looking, ten times a second
    const save = saveOf(helloSave({ day: dayWith(66, false) }))
    const moments = Array.from({ length: 100 }, (_, tenth) => tenth / 10)

    // 2. Do one thing: watch it
    const lit = moments.map(now => lookOf(room, 'skerry-lit', at(save, now)) !== null)

    // 3. Check: on whenever HELLO is on, and off whenever it is off, and some of each
    expect(flashing(save)).toBe('HELLO')
    expect(lit).toEqual(moments.map(now => isLitAt('HELLO', now * 1000)))
    expect(new Set(lit).size).toBe(2)
  })

  it('only shines when things are kept still, and cannot be seen in fog', () => {
    // 1. Set up: a clear night, and a foggy one
    const [clear, foggy] = [false, true].map(isFoggy => saveOf(helloSave({ day: dayWith(66, isFoggy) })))
    const watch = (save: Save, isCalm: boolean) => new Set(Array.from({ length: 100 }, (_, tenth) => lookOf('lens-room', 'skerry-lit', at(save, tenth / 10, isCalm))))

    // 2. Do one thing: watch each for ten seconds
    const seen = [watch(clear!, true), watch(foggy!, false), watch(foggy!, true)]

    // 3. Check: on the whole time, and not there either way in fog
    expect(seen.map(looks => [...looks])).toEqual([['plain'], [null], [null]])
  })

  it('has a place to tie up at the jetty once somebody has said they are coming, and the gull has gone', () => {
    // 1. Set up: the night before they say so, and the night after
    const said = (ids: string[]) => Object.fromEntries(ids.map(id => [id, { day: 70, answer: 'HELLO' }])) as Save['flashes']['said']
    const saves = [['hello'], ['hello', 'who-is-that', 'ours-broke', 'coming-over']].map(ids => saveOf(helloSave({ day: 80, flashes: { letters: '', said: said(ids) } })))
    const gulls = places.harbour.sprites.filter(({ name }) => name.startsWith('jetty-'))

    // 2. Do one thing: look at the rope on each
    const seen = saves.map(save => gulls.some(gull => gull.now!(at(save)) !== null))

    // 3. Check: there, and then not
    expect(seen).toEqual([true, false])
  })
})

describe('what the chapter sounds like', () => {
  const home = (save: Save) => ({ save, room: 'bedroom' as const })

  it('is a letter through the door on the morning it comes, and nothing when you read it', () => {
    // 1. Set up: the night before, the morning, and once it has been read
    const [night, morning, read] = [[], [{ id: 'chapter:other-light', day: 57 }], [{ id: 'chapter:other-light', day: 57, isRead: true as const }]].map(letters => saveOf(winterSave([], { letters })))

    // 2. Do one thing: go from each to the next
    const heard = [chapterNoises(home(night!), home(morning!)), chapterNoises(home(morning!), home(read!))]

    // 3. Check: once
    expect(heard).toEqual([['letter'], []])
  })

  it('is the fog horn as its reed goes in, and by the sea in fog, and never on a clear day', () => {
    // 1. Set up: without the reed and with it, on a clear day and a foggy one
    const day = (isFoggy: boolean) => dayWith(70, isFoggy)
    const without = saveOf(winterSave(UP_TO_THE_RING.slice(0, 5), { day: day(false) }))
    const [clear, foggy] = [false, true].map(isFoggy => saveOf(winterSave(UP_TO_THE_RING, { day: day(isFoggy) })))
    const goingDown = (save: Save) => chapterNoises({ save, room: 'street' }, { save, room: 'harbour' })

    // 2. Do one thing: fit it, and go down to the harbour on each day
    const heard = [chapterNoises({ save: without, room: 'harbour' }, { save: clear!, room: 'harbour' }), goingDown(clear!), goingDown(foggy!), goingDown(saveOf(winterSave(UP_TO_THE_RING.slice(0, 5), { day: day(true) })))]

    // 3. Check: one note for each of the two
    expect(heard).toEqual([['fog-horn'], [], ['fog-horn'], []])
  })
})

describe('the morning the boat comes in', () => {
  const { lines, finale } = lastSceneOf('other-light')

  it('has a picture for every line, with words for somebody who cannot see it, and none left over', () => {
    // 1. Set up: the pictures the story asks for
    const asked = new Set(chapterStories['other-light']!.finale!.map(({ shot }) => shot))

    // 2. Do one thing: read what is said about each one there is
    const described = Object.entries(finale.seen).filter(([, words]) => words.length > 20).map(([shot]) => shot)

    // 3. Check: the very same ones
    expect(new Set(described)).toEqual(asked)
  })

  it.each([[195, 422], [180, 320], [160, 284], [422, 195], [334, 188], [295, 205]])('can be painted on a screen of %i by %i, moving or still', (width, height) => {
    // 1. Set up: a screen that size, on the Saturday
    const save = saveOf(winterSave(UP_TO_THE_RING, { day: 83, minute: 9 * 60 }))
    const canvas = Object.assign(document.createElement('canvas'), { width, height })
    const film = finaleFilm(finale, lines, save)(canvas)

    // 2. Do one thing: watch three seconds of every line, both ways
    const watch = () => [false, true].forEach(still => lines.forEach((_, line) => Array.from({ length: 15 }, () => film.draw(line, 0.2, still))))

    // 3. Check: nothing goes wrong
    expect(watch).not.toThrow()
  })
})

describe('the whole of The Other Light, played', () => {
  it('goes from the morning after the ending to meeting Merrin, for a robot that only does what the line at the bottom says', { timeout: 180_000 }, () => {
    // 1. Set up: a village played as far as the morning after the light came back
    const kept = openStored(STORED.find(({ id }) => id === 'after-the-light')!)!
    const session = createSession(kept, { village, roll: () => 0.5, onFit: () => {} })
    const robot = createRobot(session, { ordersByVan: true })

    // 2. Do one thing: play on
    for (let turn = 0; turn < 3000 && !hasMetMerrin(robot.save()) && robot.save().day < 100; turn++)
      robot.doSomething()

    // 3. Check: all eight jobs in, all four messages answered, the letter read and the last scene seen, before it is May again
    const save = robot.save()
    const lately = robot.diary.slice(-12).join('\n')
    expect(hasMetMerrin(save), lately).toBe(true)
    expect(CHAPTER_JOBS.filter(id => !isDone(village, save, id))).toEqual([])
    expect(messages.filter(({ id }) => !hasAnswered(save, id))).toEqual([])
    expect(save.letters.every(({ isRead }) => isRead)).toBe(true)
    expect(monthOf(save.day)).toBe('April')
  })
})
