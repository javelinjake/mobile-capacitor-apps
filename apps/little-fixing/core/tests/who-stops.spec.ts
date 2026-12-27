import { describe, expect, it } from 'vitest'
import { customers, find, hasStory, stallDay, village, whoStops } from '../src'
import { everywhere, fitted, saveWith } from './save-with'

describe('whoever stops at the stall', () => {
  it('never send the same customer twice, or tell somebody it was made for them', () => {
    // 1. Set up: a hundred Saturdays with a full box, before you have been any further than the high street
    const stock = Object.fromEntries([...village.parts.filter(({ pieces }) => !pieces), ...village.everyday].map(({ id }) => [id, 1]))
    const saturdays = Array.from({ length: 100 }, (_, seed) => saveWith({ seed, day: 13, open: ['home', 'street'], stock }))

    // 2. Do one thing: see who stops each time
    const evenings = saturdays.map((save) => {
      const { talkers } = stallDay(village, save)
      return talkers.map(({ item }, index) => ({ item, customer: whoStops(village, save, talkers)[index]! }))
    })

    // 3. Check: different people every time, never Ines or anybody else you could not have met, and never their own thing
    const names = new Set(evenings.flat().map(({ customer }) => customer.name))
    expect(evenings.filter(evening => new Set(evening.map(({ customer }) => customer.name)).size !== evening.length)).toEqual([])
    expect(evenings.flat().filter(({ customer }) => customer.name === 'Ines')).toEqual([])
    expect(evenings.flat().filter(({ item, customer }) => hasStory(village, item) && find(village, item).who === customer.name)).toEqual([])
    expect(['Len', 'Mrs Lall', 'Marta', 'Sunita', 'Wren'].filter(name => !names.has(name))).toEqual([])
    expect(['Olwen', 'Mags', 'Mr Cole', 'Arthur'].filter(name => names.has(name))).toEqual([])
  })

  it('have Ines at the stall once her train is in', () => {
    // 1. Set up: a collector every Saturday for ten weeks, before and after the ticket machine
    const collector = { item: 'dragon-eggs', kind: 'collector' as const }
    const saves = [saveWith(), saveWith({ fitted: fitted('ticket-machine-gear') })]

    // 2. Do one thing: see who stops
    const stops = saves.map(save => Array.from({ length: 10 }, (_, week) => whoStops(village, { ...save, day: 13 + week * 7 }, [collector])[0]!.name).includes('Ines'))

    // 3. Check: it is only her the second time
    expect(stops).toEqual([false, true])
  })

  it('take it in turns at the stall, so nobody says the same thing to you two weeks running', () => {
    // 1. Set up: a year of Saturdays with everywhere open, and six people every time, which is as many as there ever are
    const kinds = ['neighbour', 'bargain', 'collector', 'unsure', 'neighbour', 'collector'] as const
    const year = Array.from({ length: 52 }, (_, week) => saveWith({ day: 13 + week * 7, open: everywhere, hasTicket: true, fitted: fitted('ticket-machine-gear') }))

    // 2. Do one thing: see who stops
    const evenings = year.map(save => whoStops(village, save, kinds.map(kind => ({ item: 'dragon-eggs', kind }))).map(({ id }) => id))

    // 3. Check: nobody comes back as the same kind within the next two weeks, and all 32 have been by Christmas
    const again = evenings.flatMap((ids, week) => ids.filter(id => [...evenings[week + 1] ?? [], ...evenings[week + 2] ?? []].includes(id)))
    expect(again).toEqual([])
    expect(new Set(evenings.flat()).size).toBe(customers.length)
  })
})
