import type { Neighbour, Print, Save, Target } from '../src'
import { describe, expect, it } from 'vitest'
import { labelFor, press, rooms, spareTaken, told, village } from '../src'
import { boxOf, fitted, saveWith } from './save-with'

/** What is said between the shelf and Pat's counter, eighty times a game. */

const thing = (room: 'bedroom' | 'post-office', id: string): Target => ({ thing: rooms[room].things.find(candidate => candidate.id === id)! })
const counter = thing('post-office', 'counter')
const shelf = thing('bedroom', 'shelf')
const pat: Neighbour = { who: 'Pat', at: rooms['post-office'].spots.counter!.at }

const sold = (id: string): Print => ({ part: 'gate-handle', plastic: 'ASA', for: id })
const boxes = ['box-1', 'box-2', 'box-3'].map(id => boxOf(id, ['gate-handle']))
const withOne: Partial<Save> = { boxes, carrying: [sold('box-1')], canCarry: 4 }
const withTwo: Partial<Save> = { ...withOne, carrying: [sold('box-1'), sold('box-2')] }
const wordsOf = (says: { words: string }[]) => says.map(({ words }) => words)

describe('pat’s counter', () => {
  it('has Pat say something only when Pat is there', () => {
    // 1. Set up: one parcel and then two, with Pat behind the counter and with nobody in the room
    const saves = [saveWith(withOne), saveWith(withTwo)]

    // 2. Do one thing: put them on the counter
    const [seen, left] = [[pat], []].map(people => saves.map(save => press(village, save, counter, 0, people)))

    // 3. Check: Pat’s own words, or none of Pat’s, and you are paid the same
    expect(seen!.map(({ says }) => says.map(({ who }) => who))).toEqual([['Pat', null], ['Pat', null]])
    expect(left!.map(({ says }) => wordsOf(says))).toEqual([
      ['You leave it on the scale. Pat will find it.', 'That’s £7, paid.'],
      ['You leave them on the scale. Pat will find them.', 'That’s £14, paid.'],
    ])
    expect(left!.map(({ save }) => save)).toEqual(seen!.map(({ save }) => save))
  })

  it('only says what you are paid after the first trip of a day', () => {
    // 1. Set up: a parcel posted this morning, and another in your hands
    const first = press(village, saveWith(withOne), counter, 0, [pat])
    const again = { ...first.save, carrying: [sold('box-2')] }

    // 2. Do one thing: post that one, with Pat there and without
    const says = [[pat], []].map(people => wordsOf(press(village, again, counter, 0, people).says))

    // 3. Check: the money, both times
    expect(first.says).toHaveLength(2)
    expect(says).toEqual([['That’s £7, paid.'], ['That’s £7, paid.']])
  })

  it.each([['one parcel', withOne, 11], ['several', withTwo, 8]] as const)('never hears the same from Pat within a week: %s', (_, parcels, ways) => {
    // 1. Set up: a fortnight of mornings
    const mornings = Array.from({ length: 14 }, (_, index) => saveWith({ ...parcels, day: index + 1 }))

    // 2. Do one thing: go to Pat first thing on each
    const heard = mornings.map(save => press(village, save, counter, 0, [pat]).says[0]!.words)

    // 3. Check: everything Pat has to say, and never the same twice in seven days
    expect(new Set(heard).size).toBe(ways)
    expect(heard.filter((words, index) => heard.slice(index + 1, index + 7).includes(words))).toEqual([])
  })

  it('has the spare spool left out for you when Pat is up at the greenhouse', () => {
    // 1. Set up: no plastic and no money, before and after Pat goes at half past five
    const broke = saveWith({ open: ['home', 'street'], cash: 0, asked: ['gate-handle'], measured: ['gate-handle'], spools: { PLA: 0, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 }, fitted: fitted('vent-clips') })

    // 2. Do one thing: take it at each
    const taken = [17 * 60, 18 * 60].map(minute => spareTaken(village, { ...broke, minute }))

    // 3. Check: the same spool, from Pat and then from a note
    expect(taken.map(({ says }) => says)).toEqual([told.spare, told.spareLeftOut])
    expect(taken[1]!.save.spools).toEqual(taken[0]!.save.spools)
    expect(told.spareLeftOut.map(({ who }) => who)).toEqual([null])
  })
})

describe('the shelf of finished boxes', () => {
  const ready: Partial<Save> = { boxes, shelf: [sold('box-1'), sold('box-2')], canCarry: 4 }

  it('sends you on to Pat the first time in a day, and not after that', () => {
    // 1. Set up: two boxes finished, before you have posted anything today and after
    const saves = [saveWith(ready), saveWith({ ...ready, today: [{ what: 'posted', count: 1, money: 7 }] })]

    // 2. Do one thing: box them up
    const says = saves.map(save => wordsOf(press(village, save, shelf, 0).says))

    // 3. Check: where they go is only said once
    expect(says).toEqual([['2 parcels, boxed, taped and labelled. Pat’s counter is next.'], ['2 parcels, boxed, taped and labelled.']])
  })

  it.each([['Marta', village.parts.slice(0, village.rules.helpers.martaAtParts).map(({ id }) => id)], ['the belt', ['belt-roller']]])('has them packed already, by %s, and never says who by', (_, parts) => {
    // 1. Set up: two boxes finished, once somebody packs them for you
    const save = saveWith({ ...ready, fitted: fitted(...parts) })

    // 2. Do one thing: read what A says, and press it
    const label = labelFor(village, save, shelf)
    const { says, save: after } = press(village, save, shelf, 0)

    // 3. Check: all there is to do is pick them up
    expect(label).toBe('Pick up the parcels')
    expect(wordsOf(says)).toEqual(['2 parcels, packed and labelled.'])
    expect(after.carrying).toHaveLength(2)
  })
})
