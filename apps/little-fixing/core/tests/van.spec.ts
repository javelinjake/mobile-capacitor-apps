import type { Save } from '../src'
import { describe, expect, it } from 'vitest'
import { guide, isThere, labelFor, orderPlaced, playScene, press, rooms, sceneWith, sleep, talkTo, village, wake, walkTo, wantsYou } from '../src'
import { ordersToPrint } from '../src/play/snags'
import { canOrder, PATS_VAN, placeOrder } from '../src/rules/deliveries'
import { allHeard } from '../src/rules/house'
import { everywhere, fitted, saveWith } from './save-with'

const EMPTY = { PLA: 0, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 }
const { garden } = rooms
const parcel = garden.things.find(({ id }) => id === 'parcel')!
const parcelTarget = { thing: parcel }

/** Ten in the morning on day 2, out on the high street, with nobody asking for anything new. */
const street = saveWith({ day: 2, minute: 600, cash: 200, open: ['home', 'street'], fitted: fitted('gate-handle'), lastFitted: Object.fromEntries(village.parts.map(({ who }) => [who, 2])) })
const told: Save = { ...street, seen: [PATS_VAN, ...allHeard(village)] }
const three = { spools: { PLA: 2, TPU: 1 }, finishes: {} }
/** The parcel ordered on day 2, on the step on day 3. */
const morning = sleep(village, { ...placeOrder(village, told, three), minute: 1300 })

describe('pat’s van', () => {
  it('is news on day 2, and there is nothing to order until you have heard it', () => {
    // 1. Set up: the first day with the gate already mended, the second with it still shut, and the second
    const [first, shutIn, second] = [{ ...street, day: 1 }, { ...street, open: ['home' as const] }, street]

    // 2. Do one thing: talk to Pat on the second
    const after = talkTo(village, second, 'Pat')

    // 3. Check: nothing on day 1 or before you can get to the shop, a bubble over Pat on day 2, and slips in the notebook after
    expect([first, shutIn].map(save => sceneWith(village, save, 'Pat'))).toEqual([null, null])
    expect(wantsYou(village, second)).toContain('Pat')
    expect([canOrder(second), canOrder(after.save)]).toEqual([false, true])
    expect(after.says.at(-1)!.words).toContain('notebook')
    expect(sceneWith(village, after.save, 'Pat')).toBeNull()
  })

  it('has the scene that ordering waits for', () => {
    // 1. Set up: the scene, by the name the rules know it by
    const scene = sceneWith(village, street, 'Pat')!

    // 2. Do one thing: play it
    const { save } = playScene(village, street, scene)

    // 3. Check: the two names are the same, or nobody could ever order a thing
    expect(scene.id).toBe(PATS_VAN)
    expect(save.seen).toContain(PATS_VAN)
  })

  it('says which morning it will come, and says nothing when it cannot be ordered', () => {
    // 1. Set up: before five, after five, and with no money
    const saves = [told, { ...told, minute: 1021 }, { ...told, cash: 10 }]

    // 2. Do one thing: hand in the same slip each time
    const says = saves.map(save => orderPlaced(village, save, three).says.map(({ words }) => words))

    // 3. Check: tomorrow, then Thursday, because day 2 is a Tuesday, and then not a word
    expect(says).toEqual([[expect.stringContaining('tomorrow, at seven')], [expect.stringContaining('on Thursday, at seven')], []])
  })
})

describe('the parcel on the step', () => {
  it('is there only when one has come, and never in the way', () => {
    // 1. Set up: the evening before, the morning, and once it is open
    const saves = [placeOrder(village, told, three), morning, press(village, morning, parcelTarget, 0).save]

    // 2. Do one thing: look for it each time, and walk from the front door to the gate and to the garage with it there
    const there = saves.map(save => isThere(save, parcel))
    const { at } = garden.entrances['from-kitchen']!
    const [toGate, toGarage] = [{ x: 13, y: 12 }, { x: 17, y: 7 }].map(to => walkTo(garden, morning, at, to, []).path)

    // 3. Check: no, yes, no. Straight down to the gate and straight along to the garage, as ever
    expect(there).toEqual([false, true, false])
    expect([toGate!.length, toGarage!.length]).toEqual([5, 4])
  })

  it('goes on the rack with one press of A, and the page has what was in it', () => {
    // 1. Set up: beside it, with two PLA and a TPU inside
    expect(labelFor(village, morning, parcelTarget)).toBe('Open the parcel')

    // 2. Do one thing: press A
    const { save, then } = press(village, morning, parcelTarget, 0)

    // 3. Check: all three spools are on the rack already, so shutting the app now loses nothing
    expect([save.spools.PLA - morning.spools.PLA, save.spools.TPU - morning.spools.TPU, save.deliveries]).toEqual([18, 9, []])
    expect(then).toMatchObject({ kind: 'parcel', parcel: { spools: { PLA: 2, TPU: 1 } } })
  })

  it('is mentioned as you wake up on the morning it comes, and not again', () => {
    // 1. Set up: the night it comes, and the night after with it still on the step
    const evening = { ...placeOrder(village, told, three), minute: 1300 }
    const next = sleep(village, { ...morning, minute: 1300 })

    // 2. Do one thing: wake up on both mornings
    const says = [wake(village, evening, morning, 'slept'), wake(village, morning, next, 'slept')].map(({ says }) => says.map(({ words }) => words))

    // 3. Check: once, and never more than three boxes
    expect(says.map(lines => lines.filter(words => words.includes('parcel on your step')).length)).toEqual([1, 0])
    expect(Math.max(...says.map(({ length }) => length))).toBeLessThanOrEqual(3)
  })
})

describe('waking up with a parcel and a print both waiting', () => {
  it('says the parcel first, and leaves out the print when there is room for only one of them', () => {
    // 1. Set up: a parcel and a print that both came in the night, with nothing else to say, and then with the first order ever
    const shelf = [{ part: 'gate-handle', plastic: 'ASA' as const }]
    const evening = { ...placeOrder(village, told, three), minute: 1300 }
    const mornings = [{ ...morning, shelf, orders: [] }, { ...morning, shelf, orders: [{ id: 'order-1', item: 'dragon-eggs', price: 24, note: 1 }] }]

    // 2. Do one thing: wake up on each
    const says = mornings.map(each => wake(village, { ...evening, shelf: [] }, each, 'slept').says.map(({ words }) => words))

    // 3. Check: how you slept, the van, and the print. Then how you slept, the order, and the van: three boxes both times
    expect(says.map(({ length }) => length)).toEqual([3, 3])
    expect(says.map(lines => lines.findIndex(words => words.includes('parcel on your step')))).toEqual([1, 2])
  })
})

describe('the way on, when you are out of plastic', () => {
  const job = { asked: ['radio-knob'], measured: ['radio-knob'], spools: EMPTY }

  it('is Pat’s counter until you know about the van, and then either', () => {
    // 1. Set up: a job and no plastic, before Pat has told you, after, and after with only enough for one spool
    const saves = [{ ...street, ...job }, { ...told, ...job }, { ...told, ...job, cash: 20 }]

    // 2. Do one thing: ask what is next
    const next = saves.map(save => guide(village, save, 'radio-knob'))

    // 3. Check: both ways only when both would work, and the footprints go to the one you can walk to
    expect(next.map(({ words }) => words)).toEqual([
      'You’re out of plastic. Pat sells it',
      'You’re out of plastic. Pat sells it, or order some',
      'You’re out of plastic. Pat sells it',
    ])
    expect(next.map(({ to }) => to)).toEqual(next.map(() => ({ room: 'post-office', thing: 'counter' })))
  })

  it('says when some is coming, and leads to the parcel once it has come', () => {
    // 1. Set up: the same job with three spools ordered, and then on the step
    const ordered = placeOrder(village, { ...told, ...job }, three)
    const come = sleep(village, { ...ordered, minute: 1300 })

    // 2. Do one thing: ask what is next
    const next = [ordered, come].map(save => guide(village, save, 'radio-knob'))

    // 3. Check: nothing to walk to until it is there
    expect(next).toEqual([
      { words: 'More plastic comes tomorrow', to: null },
      { words: 'There’s a parcel on your step', to: { room: 'garden', thing: 'parcel' } },
    ])
  })

  it('leads to the parcel before the printer when what the job needs is in it, whatever else is on your rack', () => {
    // 1. Set up: a knob to print, plenty of the wrong plastic, and a parcel on the step with the right one in it, and one without
    const save = { ...told, ...job, day: 3, spools: { ...EMPTY, Nylon: 9 } }
    const right = village.parts.find(({ id }) => id === 'radio-knob')!.plastic
    const saves = [{ [right]: 3 }, { TPU: 3 }].map(spools => ({ ...save, deliveries: [{ id: 'van-1', day: 3, spools }] }))

    // 2. Do one thing: ask what is next
    const next = saves.map(each => guide(village, each, 'radio-knob'))

    // 3. Check: the step, and then the printer, because nobody is told which plastic it is they have not got
    expect(next.map(({ to }) => to)).toEqual([{ room: 'garden', thing: 'parcel' }, { room: 'bedroom', thing: 'printer-0' }])
    expect(next[1]!.words).toBe('Print the knob')
  })

  it('is Pat’s spare spool now, when you have none and no money, even with some on its way', () => {
    // 1. Set up: a job, no plastic, three spools ordered with the last of your money, and nothing left for a counter
    const save = placeOrder(village, { ...told, ...job, cash: 47 }, three)

    // 2. Do one thing: ask what is next
    const { words } = guide(village, save, 'radio-knob')

    // 3. Check: nobody has to wait until tomorrow
    expect([save.cash, words]).toEqual([0, 'Pat has a spool going spare'])
  })

  it('does not count a parcel of finishes as plastic for a job', () => {
    // 1. Set up: a job and no plastic, with three spools of silk on their way, and then on the step
    const deliveries = [{ id: 'van-1', day: 3, spools: {}, finishes: { silk: 3 } }]
    const saves = [3, 2].map(day => ({ ...told, ...job, deliveries: deliveries.map(each => ({ ...each, day })) }))

    // 2. Do one thing: ask what is next
    const words = saves.map(save => guide(village, save, 'radio-knob').words)

    // 3. Check: a counter or a slip both times, because silk is never for a repair
    expect(words).toEqual(words.map(() => 'You’re out of plastic. Pat sells it, or order some'))
  })

  it('names the plastic for the next piece of something, and how to get it', () => {
    // 1. Set up: one piece of the lens gear in, and no Nylon. £200, £50, some coming, some on the step, and Dov’s reel broken
    const done = village.parts.map(({ id }) => id).filter(id => id !== 'lens-gear')
    const save = saveWith({ ...told, open: everywhere, hasTicket: true, place: 'works-2', printers: [{ id: 'large', kind: 'large', job: null }], asked: ['lens-gear'], measured: ['lens-gear'], spools: { PLA: 4, PETG: 4, TPU: 4, ASA: 4, Nylon: 0 }, fitted: { ...fitted(...done), 'lens-gear': { day: 1, plastic: 'Nylon', pieces: 1 } } })
    const parcel = (day: number) => ({ ...save, deliveries: [{ id: 'van-1', day, spools: { Nylon: 3 } }] })
    const { 'reel-handle': _, ...noReel } = save.fitted
    const saves = [save, { ...save, cash: 50 }, parcel(3), parcel(2), { ...save, fitted: noReel }]

    // 2. Do one thing: ask what is next for it
    const words = saves.map(each => guide(village, each, 'lens-gear').words)

    // 3. Check: both ways, the one you can pay for, wait, the step, and the van when Dov has none
    expect(words).toEqual([
      'You need more Nylon. Dov sells it, or order some',
      'You need more Nylon. Dov sells it',
      'More Nylon comes tomorrow',
      'There’s a parcel on your step',
      'You need more Nylon. Order some from your notebook',
    ])
  })

  it('sends nobody out for an order’s plastic that is in the van already, and to the step once it has come', () => {
    // 1. Set up: an order in ASA with none left, and three spools of ASA coming, and then on the step
    const save = { ...told, spools: { ...EMPTY, PLA: 9 }, orders: [{ id: 'order-1', item: 'gate-handle', price: 7, note: 1 }] }
    const parcel = (day: number) => ({ ...save, deliveries: [{ id: 'van-1', day, spools: { ASA: 3 } }] })

    // 2. Do one thing: ask what the orders need, with nothing coming, some coming and some come
    const next = [save, parcel(3), parcel(2)].map(each => ordersToPrint(village, each, slot => ({ room: 'bedroom', thing: `printer-${slot}` }))?.words ?? null)

    // 3. Check: a counter, nothing at all, and the parcel
    expect(next).toEqual(['You need more ASA for the orders', null, 'There’s a parcel on your step'])
  })

  it('can say later today, for something that comes in the middle of a day', () => {
    // 1. Set up: a parcel for noon, at ten in the morning
    const save = { ...told, ...job, deliveries: [{ id: 'gift', day: 2, minute: 720, spools: { PLA: 1 } }] }

    // 2. Do one thing: ask what is next
    const { words } = guide(village, save, 'radio-knob')

    // 3. Check: not tomorrow
    expect(words).toBe('More plastic comes later today')
  })

  it('leads to a parcel when there is nothing better to do', () => {
    // 1. Set up: plenty of plastic, nobody asking for anything more today, and a parcel on the step
    const save = { ...morning, asked: [], measured: [], lastFitted: Object.fromEntries(village.parts.map(({ who }) => [who, morning.day])) }

    // 2. Do one thing: ask what is next, by day and once it is bedtime
    const words = [save, { ...save, minute: 1210 }].map(each => guide(village, each).words)

    // 3. Check: the parcel, and then bed, because it will keep
    expect(words).toEqual(['There’s a parcel on your step', 'Bed, whenever you like'])
  })
})
