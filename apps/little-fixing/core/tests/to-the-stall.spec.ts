import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { whereIs } from '../src/places/people'
import { rooms } from '../src/places/rooms'
import { guide } from '../src/play/guide'
import { press } from '../src/play/press'
import { sleepsInUntil } from '../src/play/sleeping-in'
import { wake } from '../src/play/waking'
import { bigDayOn } from '../src/rules/big-days'
import { BEDTIME, DAYS_IN_A_YEAR, isSaturday } from '../src/rules/calendar'
import { sleep } from '../src/rules/day'
import { hasStallToCome, openPitch, pitchToday } from '../src/rules/stall'
import { village } from '../src/rules/village'
import { bigDayWords } from '../src/story/big-days'
import * as told from '../src/story/told'
import { nothingLeft } from './quiet-village'

const at = (hour: number) => hour * 60
const SATURDAY = 76
const WEDNESDAY = 73
const egg = { 'dragon-eggs': 1 }
/** A day in March with nothing on it but a stall, and something in the box. */
const onDay = (day: number, hour: number, more: Partial<Save> = {}) => nothingLeft(day, [], { minute: at(hour), stock: egg, ...more })
const saturday = (hour: number, more: Partial<Save> = {}) => onDay(SATURDAY, hour, more)
const wednesday = (hour: number) => onDay(WEDNESDAY, hour, { rewards: ['lane-stall'] })

describe('a day with your stall on it', () => {
  it('has the stall itself say when it opens today, and on any other day that it is for Saturdays', () => {
    // 1. Set up: the stall on the pier, on a Saturday at noon, on the Friday before, and once the Saturday’s is packed up
    const stall = rooms.pier.things.find(({ id }) => id === 'stall')!
    const saves = [saturday(12), onDay(SATURDAY - 1, 12), saturday(18, { lastStall: SATURDAY })]

    // 2. Do one thing: go up to it on each, and press A
    const says = saves.map(save => press(village, save, { thing: stall }, 0).says)

    // 3. Check: the hour, and then the same as ever for the other two
    expect(says).toEqual([told.stallLater('5:00pm'), told.stallShut, told.stallShut])
  })

  it('says so at the bottom, because the bed will not let you sleep through it', () => {
    // 1. Set up: a Saturday with an egg in the box, in the morning, at six and after bedtime, and the same with nothing in it
    const saves = [saturday(9), saturday(18), saturday(20.5), saturday(9, { stock: {} })]

    // 2. Do one thing: ask what is next, and look at the bed
    const next = saves.map(save => guide(village, save))
    const lieIn = saves.map(save => sleepsInUntil(village, save) !== null)

    // 3. Check: when it opens, then where it is until it shuts, and with nothing to sell it is only bed
    expect(next.map(({ words }) => words)).toEqual([
      'Your stall’s on the pier at 5:00pm',
      'Your stall’s open on the pier until 10:00pm',
      'Your stall’s open on the pier until 10:00pm',
      'Nobody needs you until tomorrow. There’s bed',
    ])
    expect(next.map(({ to }) => to)).toEqual([null, { room: 'pier', thing: 'stall' }, { room: 'pier', thing: 'stall' }, { room: 'bedroom', thing: 'bed' }])
    expect(lieIn).toEqual([false, false, false, true])
  })

  it('is over once you have been, or once it has shut', () => {
    // 1. Set up: a Saturday evening after you have packed up, and one at ten
    const saves = [saturday(18, { lastStall: SATURDAY }), saturday(22)]

    // 2. Do one thing: ask what is next
    const words = saves.map(save => guide(village, save).words)

    // 3. Check: nothing about a stall
    expect(words.filter(one => one.includes('stall'))).toEqual([])
  })

  it('says when there will be something to sell, if it is still on the printer', () => {
    // 1. Set up: an empty box on a Saturday morning, and a gate handle for the stall that takes two hours more
    const save = saturday(9, { stock: {}, printers: [{ id: 'printer-1', kind: 'small', job: { part: 'gate-handle', plastic: 'ASA', left: 120, takes: 120, for: 'stall' } }] })

    // 2. Do one thing: ask what is next
    const { words, to } = guide(village, save)

    // 3. Check: when it is done, and nowhere to go until then
    expect([words, to]).toEqual(['Printing one for the stall, ready at 11:00am', null])
  })

  it('sends you down the line for the one in the lane, and to the table once you are there', () => {
    // 1. Set up: a Wednesday at nine and at noon, seen from home and from the lane, and again at home when it is too late to get there
    const saves: [Save, 'bedroom' | 'much-rattling'][] = [[wednesday(9), 'bedroom'], [wednesday(12), 'bedroom'], [wednesday(10), 'much-rattling'], [wednesday(12), 'much-rattling'], [wednesday(16.5), 'bedroom']]

    // 2. Do one thing: ask what is next
    const next = saves.map(([save, here]) => guide(village, save, null, here))

    // 3. Check: the railcar, then the table, and then no more about it
    expect(next.slice(0, 4)).toEqual([
      { words: 'Your table’s on at Much Rattling at 11:00am', to: { room: 'station', thing: 'railcar' } },
      { words: 'Your table’s on at Much Rattling until 5:00pm', to: { room: 'station', thing: 'railcar' } },
      { words: 'Your table’s open at 11:00am', to: null },
      { words: 'Your table’s open until 5:00pm', to: { room: 'much-rattling', thing: 'stall' } },
    ])
    expect(next[4]!.words).not.toContain('table')
  })

  it('has a line about it whenever it is all that keeps the bed from offering a lie-in', () => {
    // 1. Set up: every hour of every day of a year, in a village with nothing left to mend, a box with an egg in it and both stalls
    const days = Array.from({ length: DAYS_IN_A_YEAR }, (_, index) => index + 1).filter(day => bigDayOn(day) === null)
    const saves = days.flatMap(day => [7, 10, 13, 16, 19, 21].map(hour => ({ ...wednesday(hour), day })))

    // 2. Do one thing: find the hours when there is no lie-in and the line says nobody needs anything
    const wrong = saves.filter(save => hasStallToCome(village, save) && save.minute < BEDTIME && guide(village, save).words.startsWith('Nobody'))

    // 3. Check: none
    expect(wrong.map(({ day, minute }) => [day, minute])).toEqual([])
  })
})

describe('a Saturday with something else on in the evening', () => {
  const everySaturday = Array.from({ length: DAYS_IN_A_YEAR }, (_, index) => index + 1).filter(isSaturday)

  it('has the stall out early, so you never have to choose', () => {
    // 1. Set up: every Saturday of the year, with the stall up
    const saves = everySaturday.map(day => onDay(day, 9))

    // 2. Do one thing: put the stall’s hours beside the big day’s
    const both = saves.map(save => ({ day: save.day, pitch: pitchToday(save)!, big: bigDayOn(save.day) }))

    // 3. Check: they never overlap. There is a stall every week, for as long as ever, and four of them are early
    expect(both.filter(({ pitch, big }) => big && big.opens < pitch.closes && big.closes > pitch.opens)).toEqual([])
    expect(new Set(both.map(({ pitch }) => pitch.closes - pitch.opens))).toEqual(new Set([300]))
    expect(both.filter(({ pitch }) => pitch.opens !== at(17)).map(({ big }) => big!.id)).toEqual(['long-table', 'lantern-walk', 'longest-night', 'waking-the-trees'])
  })

  it('has Bex behind it then, and at the Lantern Walk by five', () => {
    // 1. Set up: the Saturday of the Lantern Walk, before eleven, at noon, and at five
    const saves = [10.9, 12, 17].map(hour => onDay(41, hour))

    // 2. Do one thing: see whether it is open, and where she is
    const found = saves.map(save => [openPitch(save) !== null, whereIs(village, save, 'Bex')!.room])

    // 3. Check: only at noon
    expect(found).toEqual([[false, 'shop'], [true, 'pier'], [false, 'allotments']])
  })

  it('tells you when you wake up', () => {
    // 1. Set up: the night before the Lantern Walk, and the night before an ordinary Saturday
    const evenings = [40, 47].map(day => onDay(day, 21))

    // 2. Do one thing: go to bed
    const says = evenings.map(save => wake(village, save, sleep(village, save), 'slept').says.map(({ words }) => words))

    // 3. Check: what is on, then the hours, with its name said once, and nothing the week after
    expect(says[0]!.slice(-2)).toEqual([bigDayWords['lantern-walk']!.morning, 'The stall’s out early because of it: 11:00am to 4:00pm.'])
    expect(says[1]!.join()).not.toContain('early')
  })
})
