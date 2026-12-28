import type { RoomId } from '../src/places/types'
import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { rooms } from '../src/places/rooms'
import { toTheBigDay } from '../src/play/big-days'
import { wayOn } from '../src/play/glance'
import { guide, thingOf } from '../src/play/guide'
import { press } from '../src/play/press'
import { bigDays, firstDayOf } from '../src/rules/big-days'
import { PATS_VAN } from '../src/rules/deliveries'
import { village } from '../src/rules/village'
import { scenes } from '../src/story/scenes'
import * as told from '../src/story/told'
import { everywhere, fitted, questsOver, saveWith } from './save-with'

const allParts = village.parts.map(({ id }) => id)
const everyScene = scenes.map(({ id }) => id)
/** Left to find your own way, unless a test says otherwise. */
const way = (save: Save, changes: Partial<{ following: string | null, isLed: boolean, here: RoomId | null }> = {}) => wayOn(village, save, { following: null, isLed: false, here: null, ...changes })
/** Day 2, and Pat has already told you about the van. */
const outOfTheGate = (changes: Partial<Save> = {}) => saveWith({ day: 2, minute: 600, open: ['home', 'street'], fitted: fitted('gate-handle'), lastFitted: { Bex: 1 }, seen: ['first-morning', PATS_VAN], ...changes })
/** Everything mended but these, every scene played but those, and nobody ready to ask again. */
function lateOn(unmended: string[], unseen: string[], changes: Partial<Save> = {}) {
  return saveWith({
    day: 30,
    minute: 14 * 60,
    place: 'works-2',
    hasTicket: true,
    open: everywhere,
    fitted: fitted(...allParts.filter(id => !unmended.includes(id))),
    seen: everyScene.filter(id => !unseen.includes(id)),
    ...changes,
  })
}

describe('the footprints', () => {
  it('lead on the first morning, and stop when the gate opens', () => {
    // 1. Set up: Bex has asked about the gate, and then it is mended and there is a radio to see to
    const first = saveWith({ asked: ['gate-handle'], seen: ['first-morning'] })
    const after = outOfTheGate({ asked: ['radio-knob'] })

    // 2. Do one thing: ask the way both times
    const [before, now] = [way(first), way(after)]

    // 3. Check: to the gate, and then nowhere at all
    expect(before).toEqual(guide(village, first))
    expect(before.to).not.toBeNull()
    expect(now.to).toBeNull()
  })

  it('lead to the job you asked to be shown, until it is done', () => {
    // 1. Set up: two jobs, and you asked to be shown the letterbox
    const save = outOfTheGate({ asked: ['radio-knob', 'letterbox-flap'] })
    const following = 'letterbox-flap'

    // 2. Do one thing: ask the way with it in the notebook, and once it is not
    const [shown, done] = [way(save, { following }), way({ ...save, asked: ['radio-knob'] }, { following })]

    // 3. Check: to the post office door, and then left to yourself again
    expect(shown).toEqual(guide(village, save, following))
    expect(shown.to).toEqual({ room: 'street', thing: thingOf(following) })
    expect(done).toEqual({ words: '1 thing to mend, 3 people after a word', to: null })
  })

  it('lead all the time for somebody who has switched that on', () => {
    // 1. Set up: an ordinary morning with one job
    const save = outOfTheGate({ asked: ['radio-knob'] })

    // 2. Do one thing: ask the way with it on
    const led = way(save, { isLed: true })

    // 3. Check: the next thing to do, and where it is
    expect(led).toEqual(guide(village, save))
    expect(led.to).not.toBeNull()
  })

  it('are explained once, as the gate opens', () => {
    // 1. Set up: at the gate with the handle
    const save = saveWith({ asked: ['gate-handle'], measured: ['gate-handle'], carrying: [{ part: 'gate-handle', plastic: 'ASA' }] })
    const gate = rooms.garden.things.find(({ id }) => id === thingOf('gate-handle'))!

    // 2. Do one thing: fit it
    const { save: after, says } = press(village, save, { thing: gate }, 0)

    // 3. Check: the last thing said is that you can go where you like, and it is remembered
    expect(says.at(-1)).toEqual(told.first.wander[0])
    expect(after.seen).toContain('first-wander')
  })
})

describe('the line at the bottom, when you are finding your own way', () => {
  it('says how much there is to do, and not which to do first', () => {
    // 1. Set up: nothing in the notebook, one job, three with one of them printed, and three after bedtime
    const three = { asked: ['radio-knob', 'letterbox-flap', 'cup-hooks'], measured: ['cup-hooks'], shelf: [{ part: 'cup-hooks', plastic: 'PLA' as const }] }
    const saves = [outOfTheGate(), outOfTheGate({ asked: ['radio-knob'] }), outOfTheGate(three), outOfTheGate({ ...three, minute: 20 * 60 + 30 })]

    // 2. Do one thing: read it each time
    const words = saves.map(save => way(save).words)

    // 3. Check: counts, and bed only as an offer
    expect(words).toEqual([
      '4 people after a word',
      '1 thing to mend, 3 people after a word',
      '3 things to mend, 1 printed, 1 person after a word',
      '3 things to mend, 1 printed, or there’s bed',
    ])
  })

  it('counts Pat, who wants to tell you about the van, until you have heard about it', () => {
    // 1. Set up: day 2, with Pat’s letterbox already in the notebook
    const before = outOfTheGate({ asked: ['letterbox-flap'], seen: ['first-morning'] })

    // 2. Do one thing: read it before and after hearing about the van
    const words = [before, { ...before, seen: [...before.seen, PATS_VAN] }].map(save => way(save).words)

    // 3. Check: one person fewer
    expect(words).toEqual(['1 thing to mend, 4 people after a word', '1 thing to mend, 3 people after a word'])
  })

  it('names the one thing you are carrying, because you picked it up', () => {
    // 1. Set up: the radio knob in your hand, and the letterbox still to measure
    const save = outOfTheGate({ asked: ['radio-knob', 'letterbox-flap'], measured: ['radio-knob'], carrying: [{ part: 'radio-knob', plastic: 'ASA' }] })

    // 2. Do one thing: read it
    const { words, to } = way(save)

    // 3. Check: where it goes, with no footprints to it
    expect(words).toBe('Fit the knob, on Len’s windowsill')
    expect(to).toBeNull()
  })

  it('names where the next thing in your bag goes, however many there are: the nearest first, and how many more', () => {
    // 1. Set up: three jobs mended and in your backpack, one for the street, one for the café and one for the post office’s door
    const carrying = ['radio-knob', 'cup-hooks', 'letterbox-flap'].map(part => ({ part, plastic: 'ASA' as const }))
    const save = outOfTheGate({ asked: carrying.map(({ part }) => part), measured: carrying.map(({ part }) => part), carrying, canCarry: 4 })

    // 2. Do one thing: read the line in your room, in the café, and once the hooks are up
    const lines = [way(save, { here: 'bedroom' }), way(save, { here: 'cafe' }), way({ ...save, asked: ['radio-knob', 'letterbox-flap'], carrying: [carrying[0]!, carrying[2]!] }, { here: 'cafe' })].map(({ words }) => words)

    // 3. Check: the first you picked up from afar, the one for the room you are in, and the count goes down as you go
    expect(lines).toEqual([
      'Fit the knob, on Len’s windowsill. 2 more in your bag',
      'Fit the hooks, at The Chipped Mug. 2 more in your bag',
      'Fit the knob, on Len’s windowsill. 1 more in your bag',
    ])
  })

  it('says where what you are carrying goes before it says there is a letter, or anything else that is news', () => {
    // 1. Set up: something in your hands, with Bex gone on ahead to see the lens
    const save = lateOn(['lens-gear', 'radio-knob'], ['the-dark-lens'], { lastFitted: { Ida: 30 }, asked: ['radio-knob'], measured: ['radio-knob'], carrying: [{ part: 'radio-knob', plastic: 'ASA' }] })

    // 2. Do one thing: read it with your hands full, and with them empty
    const lines = [save, { ...save, asked: [], carrying: [] }].map(at => way(at).words)

    // 3. Check: the knob first, and the lens as soon as it is in
    expect(lines).toEqual(['Fit the knob, on Len’s windowsill', 'Bex wants to see the lens'])
  })

  it('says where the parcels go, by day', () => {
    // 1. Set up: something somebody bought, taped up and in your hands, in the morning and after bedtime
    const save = outOfTheGate({ asked: ['letterbox-flap'], carrying: [{ part: 'dragon-eggs', plastic: 'PLA', for: 'box-1' }] })

    // 2. Do one thing: read it both times
    const lines = [save, { ...save, minute: 21 * 60 }].map(at => way(at).words)

    // 3. Check: to Pat, and at night they keep until the morning
    expect(lines[0]).toBe('Take the parcels to Pat')
    expect(lines[1]).toMatch(/^1 thing to mend/)
  })

  it('names it down the line only where it goes, and never in the other village', () => {
    // 1. Set up: something for Bea at Much Rattling in your pocket, and nothing mended down the line
    const save = lateOn([], [], { day: 36, minute: 10 * 60, asked: ['drumstick-tips'], measured: ['drumstick-tips'], carrying: [{ part: 'drumstick-tips', plastic: 'TPU' }] })

    // 2. Do one thing: read the line at home, in Much Rattling and in Nether Creak
    const lines = (['street', 'much-rattling', 'nether-creak'] as const).map(here => way(save, { here }).words)

    // 3. Check: where it goes in the first two. In the third, who would like a word there
    expect(lines.slice(0, 2)).toEqual(['Fit the tips, on the clock tower step', 'Fit the tips, on the clock tower step'])
    expect(lines[2]).toMatch(/people after a word$/)
  })

  it('says what you are waiting for when there is nothing to be done', () => {
    // 1. Set up: the only job there is, on the printer, with nobody ready to ask
    const save = outOfTheGate({
      asked: ['radio-knob'],
      measured: ['radio-knob'],
      printers: [{ id: 'printer-1', kind: 'small', job: { part: 'radio-knob', plastic: 'ASA', left: 40, takes: 40 } }],
      lastFitted: Object.fromEntries(village.parts.map(({ who }) => [who, 2])),
    })

    // 2. Do one thing: read it
    const { words } = way(save)

    // 3. Check: the knob, and when
    expect(words).toBe('Printing the knob, ready at 10:40am')
  })

  it('ends with what is broken at home and what you are out of, once you have moved in and if there is room', () => {
    // 1. Set up: a job for Len and nobody after a word, with the curtain down at home and no ASA left. In June, then with people after a word as well, then on the last day of May, then with some ASA, with no job, and at night
    const { 'kettle-lid-knob': knob, ...mended } = fitted('gate-handle', 'vent-clips', 'kettle-lid-knob')
    const june = outOfTheGate({ day: 9, asked: ['radio-knob'], fitted: { ...mended, 'kettle-lid-knob': knob! }, lastFitted: Object.fromEntries(village.parts.map(({ who }) => [who, 9])), seen: [...everyScene, PATS_VAN, 'heard-curtain-rail-end'], spools: { PLA: 3, PETG: 3, TPU: 3, ASA: 0, Nylon: 0 }, quests: questsOver })
    const saves = [june, { ...june, quests: {} }, { ...june, day: 7 }, { ...june, spools: { ...june.spools, ASA: 1 } }, { ...june, asked: [] }, { ...june, minute: 20 * 60 + 30 }]

    // 2. Do one thing: read it each time
    const words = saves.map(save => way(save).words)

    // 3. Check: after the job, never in May, only what is so, nothing about plastic with nothing to print, and only bed at night
    expect(words).toEqual([
      '1 thing to mend, 1 broken at home, no ASA left',
      '1 thing to mend, 2 people after a word, 1 broken at home',
      '1 thing to mend',
      '1 thing to mend, 1 broken at home',
      expect.not.stringContaining('ASA'),
      '1 thing to mend, or there’s bed',
    ])
  })

  it('still tells you the news that nobody else would', () => {
    // 1. Set up: the note under the works door, Bex gone on up to the lens, and the light about to come on
    // It is October before there is any word from Ida.
    const note = lateOn(['telescope-focus-knob', 'dome-wheel', 'star-map-pins', 'walking-stick-foot', 'lighthouse-door-handle', 'lens-gear'], [], { day: 40 })
    const early = note.seen.filter(id => scenes.find(scene => scene.id === id)!.asks !== 'telescope-focus-knob')
    const saves = [{ ...note, seen: early, asked: [] }, lateOn(['lens-gear'], ['the-dark-lens'], { lastFitted: { Ida: 30 } }), lateOn([], ['the-light', 'last-tram'])]

    // 2. Do one thing: read each
    const words = saves.map(save => way(save).words)

    // 3. Check: the same as ever, and still no footprints
    expect(words).toEqual(saves.map(save => guide(village, save).words))
    expect(words[0]).toBe('There’s something at Unit 4')
    expect(words.slice(1)).toEqual(['Bex wants to see the lens', 'Wait for the light'])
    expect(saves.map(save => way(save).to)).toEqual([null, null, null])
  })

  it('fits on its two lines however much there is to do', () => {
    // 1. Set up: every village from the first day to the last, with everything there is to find in the notebook
    const everything = village.parts.map((_, index) => {
      const save = lateOn(allParts.slice(index), [], { day: 40, minute: 600 })
      return { ...save, asked: allParts.slice(index).filter(id => village.parts.find(part => part.id === id)!.findAfter) }
    })

    // 2. Do one thing: read each, by day and by night
    const words = everything.flatMap(save => [way(save).words, way({ ...save, minute: 21 * 60 }).words])

    // 3. Check: never blank, and never longer than the longest the guide has to say
    expect(words.every(line => line.length > 0 && line.length <= 60)).toBe(true)
  })
})

describe('a big day, for somebody finding their own way', () => {
  it.each(bigDays.map(big => [big.name, big] as const))('%s is what the line says while it is on, however much else there is to do', (_, big) => {
    // 1. Set up: ten minutes in, with a job in the notebook, and the same day once you have been
    const save = lateOn(['radio-knob'], [], { day: firstDayOf(big), minute: big.opens + 10, asked: ['radio-knob'] })
    const been = { ...save, bigDays: { [big.id]: { year: 1, went: 'left' } } }

    // 2. Do one thing: read the line at the bottom, each time
    const [during, after] = [save, been].map(at => way(at))

    // 3. Check: that it is on, with no footprints, and then how much there is to do again
    expect(during).toEqual({ words: toTheBigDay(village, save)!.words, to: null })
    expect(after!.words).toMatch(/^1 thing to mend/)
  })
})

describe('your stall, for somebody finding their own way', () => {
  it('is on the line while it is open with something to put on it, by day and at bedtime, and not a minute more', () => {
    // 1. Set up: a Saturday with a job in the notebook and two dragon eggs in the box, in the morning, the evening and at bedtime, and then with the box empty, an hour down the line, with the stall packed up, and on a Wednesday, when it is at Much Rattling
    const morning = lateOn(['radio-knob'], [], { day: 27, minute: 9 * 60, asked: ['radio-knob'], stock: { 'dragon-eggs': 2 } })
    const evening = { ...morning, minute: 18 * 60 }
    const late = { ...morning, minute: 21 * 60 }

    // 2. Do one thing: read each
    const words = [way(morning), way(evening), way(late), way({ ...evening, stock: {} }), way(evening, { here: 'much-rattling' }), way({ ...evening, lastStall: 27 }), way({ ...morning, day: 31, minute: 13 * 60 })].map(({ words }) => words)

    // 3. Check: only the evening and bedtime have it, and bed is still last
    expect(words.map(line => line.includes('your stall’s open'))).toEqual([false, true, true, false, false, false, false])
    expect(words[1]).toMatch(/^1 thing to mend, .*your stall’s open$/)
    expect(words[2]).toBe('1 thing to mend, your stall’s open, or there’s bed')
  })
})
