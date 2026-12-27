import type { OnPlate, Printer, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { wayOn } from '../src/play/glance'
import { guide } from '../src/play/guide'
import { talkQuest } from '../src/play/quests'
import { sleepsInUntil } from '../src/play/sleeping-in'
import { callsForYou, isAnythingWaiting, isInReach, wantsYou } from '../src/play/talk'
import { whatsOn } from '../src/play/whats-on'
import { findQuest, hasSaidNotNow, leaveQuest, questsOffered, takeQuest, timesLeft } from '../src/rules/quests'
import { decodeSave } from '../src/rules/save'
import { village } from '../src/rules/village'
import { questWords } from '../src/story/quests'
import * as told from '../src/story/told'
import { nightsAfter } from './quest-player'
import { everyScene, nothingLeft } from './quiet-village'
import { boxOf, questsOver } from './save-with'

const bed = { room: 'bedroom', thing: 'bed' }
/** The line at the bottom, for somebody finding their own way. */
const line = (save: Save) => wayOn(village, save, { following: null, isLed: false, here: null }).words
const box = boxOf('box-1', ['gate-handle'])
const busy = (left: number): Printer => ({ id: 'printer-1', kind: 'small', job: { part: 'cable-clips', plastic: 'PLA', left, takes: 90, for: 'stall' } })
/** Clips for somebody’s box, and the same printer busy with those. */
const spokenFor = boxOf('box-2', ['cable-clips'])
const forABox = (left: number): Printer => ({ ...busy(left), job: { ...busy(left).job!, for: spokenFor.id } })
const peopleToSee = (save: Save) => callsForYou(village, save).filter(who => isInReach(village, save, who))
/** Everything mended, and only these side quests not done long ago. */
function withQuests(day: number, ids: string[], more: Partial<Save> = {}): Save {
  const left = Object.fromEntries(Object.entries(questsOver).filter(([id]) => !ids.includes(id)))
  return nothingLeft(day, [], { quests: left, ...more })
}

describe('a box that nobody can start on yet', () => {
  it('is what the line at the bottom is about, and not that nobody needs anything', () => {
    // 1. Set up: an empty Monday with a box in the book and the only printer busy until 9:11, the same with none of the right plastic and no money, and with all of the box on the printer
    const waiting = nothingLeft(8, ['queue-post-tops'], { boxes: [box], printers: [busy(131)] })
    const spools = { PLA: 0, PETG: 3, TPU: 0, ASA: 0, Nylon: 0 }
    const short = { ...waiting, spools, cash: 0, printers: [{ ...busy(0), job: null }] }
    const printing = { ...waiting, printers: [{ ...busy(0), job: { part: 'gate-handle', plastic: 'PLA' as const, left: 60, takes: 60, for: 'box-1' } }] }

    // 2. Do one thing: read it each time
    const words = [waiting, short, printing].map(line)

    // 3. Check: what it is waiting for. Once it is on a printer there is nothing left for you to do, so it says who is next instead
    expect(words).toEqual(['The next printer’s free at 9:11am', 'Saving up for more plastic', 'Nobody needs you until Thursday. There’s bed'])
    expect(guide(village, waiting).to).toEqual(bed)
  })

  it('still lets you sleep in, and the bed and the calendar say that it will keep', () => {
    // 1. Set up: that Monday, with the box and without it. What is on the printer is spoken for, or it would be something for Wednesday’s table in the lane
    const saves = [[box, spokenFor], [spokenFor]].map(boxes => nothingLeft(8, ['queue-post-tops'], { boxes, printers: [forABox(131)] }))

    // 2. Do one thing: look at the bed and at today
    const until = saves.map(save => sleepsInUntil(village, save)!)
    const said = saves.map((save, index) => told.sleepInUntil(save.day, until[index]!, isAnythingWaiting(village, save)))
    const today = saves.map(save => whatsOn(village, save, save.day))

    // 3. Check: Thursday either way, in words that are true of each
    expect(until).toEqual([11, 11])
    expect(said).toEqual(['It’ll all keep until Thursday. Sleep in until then?', 'Nobody needs anything until Thursday. Sleep in until then?'])
    expect(today).toEqual([[{ kind: 'quiet', until: 11, keeps: true }], [{ kind: 'quiet', until: 11 }]])
  })

  it('is the same for a plate you have laid out, which waits for its turn', () => {
    // 1. Set up: that Monday again, with a box on a plate in the queue behind a busy printer, and then with too little plastic for it.
    // None of it is for a stall, or there would be something for Wednesday’s table in the lane
    const things = [0, 1].map((x): OnPlate => ({ item: 'cable-clips', for: 'box-1', x, y: 0, block: [1, 1, 1] }))
    const boxes = [boxOf('box-1', ['cable-clips', 'cable-clips']), spokenFor]
    const waiting = nothingLeft(8, ['queue-post-tops'], { boxes, plates: [{ id: 'plate-1', kind: 'small', plastic: 'PLA', things }], printers: [forABox(131)] })
    const short = { ...waiting, boxes: boxes.slice(0, 1), spools: { ...waiting.spools, PLA: 1 }, cash: 0, printers: [{ ...busy(0), job: null }] }

    // 2. Do one thing: read the line at the bottom both times
    const words = [waiting, short].map(line)

    // 3. Check: the printer it is waiting for, and then the plastic. It keeps, so there is still a lie-in
    expect(words).toEqual(['The next printer’s free at 9:11am', 'Saving up for more plastic'])
    expect([sleepsInUntil(village, waiting), isAnythingWaiting(village, waiting)]).toEqual([11, true])
  })
})

describe('something at home that you have heard go', () => {
  it('keeps until you have had a look, and the bed and the line at the bottom both know about it', () => {
    // 1. Set up: an empty Monday when you heard the lid of the kettle go some mornings ago, and the same with it mended
    const mended = nothingLeft(8, ['queue-post-tops'], { seen: [...everyScene, 'heard-kettle-lid-knob'] })
    const { 'kettle-lid-knob': _, ...fitted } = mended.fitted
    const saves = [{ ...mended, fitted }, mended]

    // 2. Do one thing: look at the bed, and read the line, each time
    const said = saves.map(save => told.sleepInUntil(save.day, sleepsInUntil(village, save)!, isAnythingWaiting(village, save)))
    const lines = saves.map(line)

    // 3. Check: you can lie in either way, but only one of them says that there is nothing at all
    expect(said).toEqual(['It’ll all keep until Thursday. Sleep in until then?', 'Nobody needs anything until Thursday. Sleep in until then?'])
    expect(lines).toEqual(['Have a look at the kettle, in the kitchen', 'Nobody needs you until Thursday. There’s bed'])
  })
})

describe('somebody you have said “Not now” to', () => {
  it('is not counted at the bottom while the bed says that it can wait', () => {
    // 1. Set up: a Sunday when Sunita and Dev each have something new, and you say not now to Sunita
    const save = withQuests(14, ['wobbly-table', 'missing-knight'])
    const left = leaveQuest(village, save, 'wobbly-table')

    // 2. Do one thing: read the line, and look at the bed, before and after
    const before = [line(save), sleepsInUntil(village, save)]
    const after = [line(left), sleepsInUntil(village, left)]

    // 3. Check: two people and no lie-in, and then nobody counted, and nothing until Monday’s letter. Dev has a bubble over his head all the same
    expect(before).toEqual(['2 people after a word', null])
    expect(after).toEqual(['It’ll all keep until tomorrow. There’s bed', 15])
    expect(wantsYou(village, left)).toContain('Dev')
  })

  it.each([14, 19, 40, 60])('never has the line and the bed saying different things, on day %i', (day) => {
    // 1. Set up: a village where everybody is due with something new, before and after one “Not now”
    const save = nothingLeft(day, [], { quests: {} })
    const [first] = questsOffered(village, save)
    const saves = [save, leaveQuest(village, save, first!.id)]

    // 2. Do one thing: see who the line would send you to, and whether the bed would let you lie
    const agree = saves.map(one => (peopleToSee(one).length > 0) !== (sleepsInUntil(village, one) !== null))

    // 3. Check: people to see or a lie-in, and never both
    expect(agree).toEqual([true, true])
  })

  it('leaves it longer each time before asking again', () => {
    // 1. Set up: Sunita is the only one with anything to ask
    let save = withQuests(14, ['wobbly-table'])
    const mornings: number[] = []

    // 2. Do one thing: say not now five times, and count the mornings until each time she asks
    for (let time = 0; time < 5; time++) {
      const said = leaveQuest(village, save, 'wobbly-table')
      save = said
      while (questsOffered(village, save).length === 0)
        save = { ...save, day: save.day + 1 }
      mornings.push(save.day - said.day)
    }

    // 3. Check: three, a week, and then two weeks for good
    expect(mornings).toEqual([3, 7, 14, 14, 14])
    expect(timesLeft(save, 'wobbly-table')).toBe(5)
  })

  it('is nobody’s to mention after the second time, and is still there whenever you like', () => {
    // 1. Set up: Sunita, turned down once and asking again, and turned down twice and asking again
    const quests = (nos: number, day: number) => ({ ...withQuests(40, ['wobbly-table']).quests, 'wobbly-table': { step: 0, day, nos } })
    const saves = [quests(1, 37), quests(2, 33)].map(all => nothingLeft(40, [], { quests: all }))

    // 2. Do one thing: see who is counted, whether the bed gets you up for her, and what she says if you walk up to her
    const counted = saves.map(peopleToSee)
    const lieIn = saves.map(save => sleepsInUntil(village, save) !== null)
    const says = saves.map(save => talkQuest(village, save, 'Sunita')!)

    // 3. Check: once is asked again out loud. After twice it is only a bubble, and saying yes still works
    expect(counted).toEqual([['Sunita'], []])
    expect(lieIn).toEqual([false, true])
    expect(says.map(({ then }) => then)).toEqual([{ kind: 'quest', quest: 'wobbly-table' }, { kind: 'quest', quest: 'wobbly-table' }])
    expect(takeQuest(village, saves[1]!, 'wobbly-table').quests['wobbly-table']).toEqual({ step: 1, day: 40 })
  })

  it('goes behind everybody you have not turned down twice', () => {
    // 1. Set up: Sunita, Dev and Pat all with one to ask, when only two can at once, and Sunita turned down twice
    const save = withQuests(40, ['wobbly-table', 'missing-knight', 'swap-shelf'])
    const left = { ...save, quests: { ...save.quests, 'wobbly-table': { step: 0, day: 20, nos: 2 } } }

    // 2. Do one thing: see who asks in each
    const asking = [save, left].map(one => questsOffered(village, one).map(({ who }) => who))

    // 3. Check: she was first, and now it is the other two
    expect(asking).toEqual([['Sunita', 'Dev'], ['Dev', 'Pat']])
  })

  it('asks in one short line the next time, and never in the same words', () => {
    // 1. Set up: everybody’s quest on its first day, before and after a “Not now”
    const all = village.quests.list.map(({ id }) => ({ id, who: findQuest(village, id)!.who }))

    // 2. Do one thing: read what each says the second time
    const again = all.map(({ id }) => questWords[id]!.asksAgain)

    // 3. Check: one line each, from whoever it was, and not one they have said already
    expect(again.map(says => says.length)).toEqual(all.map(() => 1))
    expect(again.map(([says]) => says!.who)).toEqual(all.map(({ who }) => who))
    expect(all.filter(({ id }, index) => questWords[id]!.asks.some(({ words }) => words === again[index]![0]!.words))).toEqual([])
  })

  it('says that line when you next walk up to them', () => {
    // 1. Set up: Sunita’s table, turned down, and three nights later
    const save = withQuests(14, ['wobbly-table'])
    const later = nightsAfter(leaveQuest(village, save, 'wobbly-table'), 3).at(-1)!

    // 2. Do one thing: talk to her both times
    const says = [save, later].map(one => talkQuest(village, one, 'Sunita')!.says)

    // 3. Check: the whole story, and then only the line
    expect(says).toEqual([questWords['wobbly-table']!.asks, questWords['wobbly-table']!.asksAgain])
  })

  it('counts as once in a village saved before anybody counted', () => {
    // 1. Set up: a save with a “Not now” in it and no number beside it
    const save = withQuests(20, ['wobbly-table'], { quests: { ...withQuests(20, ['wobbly-table']).quests, 'wobbly-table': { step: 0, day: 19 } } })

    // 2. Do one thing: open it
    const opened = decodeSave(village, JSON.stringify(save))

    // 3. Check: it opens, it was once, and it is still the few quiet mornings after it
    expect(opened.ok && timesLeft(opened.value, 'wobbly-table')).toBe(1)
    expect(opened.ok && hasSaidNotNow(village, opened.value)).toBe(true)
  })
})
