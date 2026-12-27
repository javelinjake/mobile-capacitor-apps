import type { RowId } from '../src/rules/book'
import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { whereNext } from '../src/play/book-next'
import { bigDays } from '../src/rules/big-days'
import { book, bookRows } from '../src/rules/book'
import { village } from '../src/rules/village'
import { villages } from '../src/rules/villages'
import { allOfIt, saveWith } from './save-with'

/** Where each line of the book sends you for more. */

const { fitted, finds, quests, bigDays: been } = allOfIt()
const without = <T>(record: Record<string, T>, ...ids: string[]) => Object.fromEntries(Object.entries(record).filter(([id]) => !ids.includes(id)))
const partIn = (area: string) => village.parts.find(part => part.area === area)!.id
const JANUARY = village.quests.list.filter(({ month }) => month === 'January').map(({ id }) => id)

describe('where the book sends you next', () => {
  it.each<[string, RowId, Partial<Save>, string]>([
    ['a place with something to mend in it', 'repairs', { fitted: without(fitted, partIn('harbour')), asked: [partIn('harbour')] }, 'Try the harbour next'],
    ['the high street, by the name people call it', 'repairs', { fitted: without(fitted, partIn('street')), asked: [partIn('street')] }, 'Try the high street next'],
    ['Len, when all that is left is past the tram', 'repairs', { fitted: without(fitted, partIn('harbour')), hasTicket: false }, 'Len has your ticket'],
    ['the board in your room, for one that is not brass', 'neat', { fitted: { ...fitted, ...Object.fromEntries(village.parts.filter(({ skills }) => skills?.length).slice(0, 1).map(({ id, plastic }) => [id, { day: 40, plastic, pieces: 1 }])) } }, 'can be done again'],
    ['January, for a side quest about the snow', 'quests', { quests: without(quests, ...JANUARY) }, 'in January'],
    ['whoever is waiting, before January', 'quests', { quests: without(quests, ...JANUARY, 'swap-shelf'), fitted: without(fitted, 'shelf-brackets') }, 'Pat is after a word'],
    ['nowhere in particular, on a day when they have all had their say but somebody will ask before January', 'quests', { quests: { ...without(quests, ...JANUARY, 'guest-book'), hello: { ...quests.hello!, day: 170 } } }, 'nothing else on their minds'],
    ['your notebook, for a side quest you have begun', 'quests', { quests: { ...quests, hello: { step: 2, day: 160 } } }, 'in your notebook'],
    ['your notebook again, for one that has given way', 'quests', { fitted: { ...fitted, 'platform-letters': { day: 40, plastic: 'PLA', pieces: 1 } }, cracks: [{ part: 'platform-letters', day: 60, since: 40 }] }, 'giving way'],
    ['nowhere, for a place that is still shut', 'repairs', { fitted: without(fitted, partIn('harbour')), asked: [partIn('harbour')], open: ['home', 'street'] }, 'Somebody will ask'],
    ['home, once something there has gone', 'house', { fitted: without(fitted, 'cat-flap-hinge') }, 'wants looking at'],
    ['nowhere yet, before the railcar goes to the next one', 'villages', { day: villages[1]!.from - 1, fitted: without(fitted, ...villages[1]!.jobs) }, 'doesn’t go to the next one yet'],
    ['the railcar', 'villages', { fitted: without(fitted, ...villages[1]!.jobs) }, `The railcar goes to ${villages[1]!.name}`],
    ['somebody to talk to, once there is something to give', 'presents', { presents: {} }, 'Stop and talk'],
    ['a drawing, before there is anything to give', 'presents', { presents: {}, designs: [] }, 'need a drawing'],
    ['the kerb', 'designs', { designs: [], apart: { ...saveWith().apart, done: [] } }, 'kerb on a Wednesday'],
    ['the beach', 'finds', { finds: without(finds, 'half-yo-yo', 'sea-bean') }, 'along the beach'],
    ['the sandbank, when all that is left is out there', 'finds', { finds: without(finds, 'sea-bean') }, 'row you out'],
    ['the harbour first, when nobody would row you', 'finds', { finds: without(finds, 'sea-bean'), rewards: [] }, 'Put the harbour right'],
    ['the day of a big day, and never its name', 'big-days', { bigDays: without(been, 'regatta') }, 'on a Saturday, in August'],
  ])('is %s', (_, id, changes, words) => {
    // 1. Set up: a full book, but for one thing in this line
    const save = allOfIt(changes)

    // 2. Do one thing: ask where to go for it
    const next = whereNext(village, save, id)

    // 3. Check: it says so, plainly
    expect(next).toContain(words)
  })

  it('never gives away a place, a village or a big day before you have heard of it', () => {
    // 1. Set up: a morning in June with only the high street open
    const save = saveWith({ day: 8, open: ['home', 'street'] })
    const secrets = [...village.areas.filter(({ id }) => !['home', 'street'].includes(id)).map(({ name }) => name), ...villages.map(({ name }) => name), ...bigDays.map(({ name }) => name), 'Merrin', 'light']

    // 2. Do one thing: read what every line on the page says
    const said = book(village, save).lines.filter(({ isBlank }) => !isBlank).map(({ id }) => whereNext(village, save, id)).join(' ').toLowerCase()

    // 3. Check: none of the names
    expect(secrets.filter(name => said.includes(name.toLowerCase()))).toEqual([])
  })

  it('has something to say for every line, on the first day of the book and on the last', () => {
    // 1. Set up: a village with nothing done in it, and one with everything
    const saves = [saveWith({ day: 8 }), allOfIt()]

    // 2. Do one thing: ask about every line of both
    const said = saves.flatMap(save => bookRows.map(({ id }) => whereNext(village, save, id)))

    // 3. Check: a sentence each time
    expect(said.filter(words => !/^[A-Z].*\.$/.test(words))).toEqual([])
  })
})
