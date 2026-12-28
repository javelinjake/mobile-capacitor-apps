import type { Print, Save } from '../src'
import { describe, expect, it } from 'vitest'
import { guide, nextFor, PATS_VAN, press, rooms, scenes, village, wantsYou, whereIs } from '../src'
import { afterwards, allPlans, boxOf, downTheLine, everywhere, fitted, kerbOver, lightAnswered, printers, questsOver, saveWith, yourHouse } from './save-with'

const early = ['gate-handle', 'radio-knob', 'tram-lever', 'crane-switch', 'reel-handle', 'printer-feet']
/** The wheel gear measured, which takes a large printer. Nobody else has anything to ask today, not even a side quest. */
function wheelGear(more: Partial<Save> = {}): Save {
  const everybody = Object.fromEntries(village.parts.map(({ who }) => [who, 9]))
  return saveWith({ day: 9, minute: 600, hasTicket: true, open: everywhere.slice(0, 4), place: 'garage', fitted: fitted(...early), lastFitted: everybody, seen: ['first-morning', 'len-ticket', 'len-aboard', 'first-tram'], asked: ['big-wheel-gear'], measured: ['big-wheel-gear'], cash: 90, quests: questsOver, ...more })
}
/** Two gate handles for somebody a long way off, and the same taped up. */
const box = boxOf('box-1', ['gate-handle', 'gate-handle'])
const sold = (id: string): Print => ({ part: 'gate-handle', plastic: 'ASA', for: id })
/** Two in the afternoon, late on: all of these still to mend and the rest long done, down the line as well, every scene but these has played, and so have the side quests. */
function lateOn(unmended: string[], unseen: string[], more: Partial<Save> = {}): Save {
  return saveWith({
    day: 24,
    minute: 14 * 60,
    hasTicket: true,
    open: everywhere,
    place: 'works-2',
    canCarry: 4,
    quests: questsOver,
    apart: kerbOver,
    fitted: fitted(...village.parts.map(({ id }) => id).filter(id => !unmended.includes(id)), ...yourHouse, ...downTheLine, ...afterwards),
    flashes: lightAnswered,
    seen: scenes.map(({ id }) => id).filter(id => !unseen.includes(id)),
    ...more,
  })
}

describe('the way to something finished', () => {
  it('leads to the printer it is on, or to the shelf once that is busy again', () => {
    // 1. Set up: the wheel gear made on the second of two printers, and the same one after it has been moved
    const gear: Print = { part: 'big-wheel-gear', plastic: 'Nylon' }
    const saves = [{ ...gear, printer: 'printer-2' }, gear].map(print => wheelGear({ printers: printers(2), shelf: [print] }))

    // 2. Do one thing: ask what is next
    const next = saves.map(save => nextFor(village, save, 'big-wheel-gear'))

    // 3. Check: the same words, and two different places to walk to
    expect(new Set(next.map(({ words }) => words)).size).toBe(1)
    expect(next.map(({ to }) => to)).toEqual([{ room: 'garage', thing: 'printer-1' }, { room: 'garage', thing: 'shelf' }])
  })
})

describe('the line at the bottom, when a job is held up', () => {
  it('never says to print what your printers are too small for', () => {
    // 1. Set up: the gear is measured, with the money for a large printer and without, and once upstairs with no room for one
    const saves = [wheelGear({ cash: 450 }), wheelGear(), wheelGear({ place: 'box-room', cash: 130 }), wheelGear({ place: 'box-room', cash: 60 })]

    // 2. Do one thing: ask what is next
    const next = saves.map(save => guide(village, save))

    // 3. Check: buy one, save up for one, or see to the room for it first
    expect(next.map(({ words }) => words)).toEqual([
      'You could buy a large printer from Dov now',
      'Saving up for a large printer, £400',
      'You could buy the garage now, £120',
      'Saving up for the garage, £120',
    ])
    expect(next.map(({ to }) => to)).toEqual([{ room: 'chandlery', thing: 'counter' }, null, { room: 'garden', door: 'garage' }, null])
  })

  it('sends you to what earns the money while you save up', () => {
    // 1. Set up: saving up, with one box to print, then one finished, then that one in your hands
    const waiting = wheelGear({ boxes: [box], printers: printers(1) })
    const boxed = { ...waiting, shelf: [sold('box-1')] }
    const carried = { ...waiting, carrying: [sold('box-1')] }

    // 2. Do one thing: ask what is next at each
    const words = [waiting, boxed, carried].map(save => guide(village, save).words)

    // 3. Check: print it, box it, post it
    expect(words).toEqual(['1 box to print', 'Box up what you’ve sold', 'Take the parcels to Pat'])
  })

  it('never sends you to the shelf with your hands full', () => {
    // 1. Set up: a finished knob on the shelf, and a parcel in your only free hand
    const save = wheelGear({ asked: ['steam-tap-knob'], measured: ['steam-tap-knob'], shelf: [{ part: 'steam-tap-knob', plastic: 'PETG' }], carrying: [sold('box-1')], canCarry: 1 })

    // 2. Do one thing: ask what is next, before and after the parcel is posted
    const words = [save, { ...save, carrying: [] }].map(at => guide(village, at).words)

    // 3. Check: the parcel first
    expect(words).toEqual(['Take the parcels to Pat', 'The knob is ready'])
  })

  it('sends you to a counter when the plastic has run out, and only names it for a box', () => {
    // 1. Set up: no plastic at all, with a job to print, and then with only a box
    const empty = { PLA: 0, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 }
    const job = wheelGear({ asked: ['steam-tap-knob'], measured: ['steam-tap-knob'], spools: empty })
    const onlyABox = { ...job, asked: [], boxes: [box] }

    // 2. Do one thing: ask what is next
    const next = [job, onlyABox].map(save => guide(village, save))

    // 3. Check: what a job wants is for you to work out, and a box says what it is made in
    expect(next).toEqual([
      { words: 'You’re out of plastic. Pat sells it', to: { room: 'post-office', thing: 'counter' } },
      { words: 'You need more ASA for what you’ve sold', to: { room: 'post-office', thing: 'counter' } },
    ])
  })

  it('names the plastic for the next piece of something, once one piece of it is in', () => {
    // 1. Set up: the lens gear with its Nylon all gone and plenty of the rest, before the first piece is in and after
    const spools = { PLA: 4, PETG: 4, TPU: 4, ASA: 4, Nylon: 0 }
    const before = lateOn(['lens-gear'], [], { asked: ['lens-gear'], measured: ['lens-gear'], spools, cash: 90, place: 'works-2', printers: [{ id: 'large', kind: 'large', job: null }] })
    const after = { ...before, fitted: { ...before.fitted, 'lens-gear': { day: 24, plastic: 'Nylon' as const, pieces: 1 } } }

    // 2. Do one thing: ask what is next
    const next = [before, after].map(save => guide(village, save).words)

    // 3. Check: still yours to work out for the first, and no secret after it
    expect(next).toEqual(['Print the next piece', 'You need more Nylon. Dov sells it'])
  })

  it('sends you for Pat’s spare spool, when there is no plastic and no money for any', () => {
    // 1. Set up: your first Sunday, before there is a stall, with £5, a box and no plastic, then the wrong plastic for it, then no box, then a job
    const none = { PLA: 0, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 }
    const broke = wheelGear({ day: 7, asked: [], cash: 5, spools: none, boxes: [boxOf('box-1', ['dragon-eggs'])] })
    const saves = [broke, { ...broke, spools: { ...none, TPU: 4 } }, { ...broke, boxes: [] }, { ...broke, asked: ['steam-tap-knob'], measured: ['steam-tap-knob'] }]

    // 2. Do one thing: ask what is next, and what the notebook says about the job
    const next = [...saves.map(save => guide(village, save)), nextFor(village, saves.at(-1)!, 'steam-tap-knob')]

    // 3. Check: her counter, every time
    expect(next).toEqual(next.map(() => ({ words: 'Pat has a spool going spare', to: { room: 'post-office', thing: 'counter' } })))
  })

  it('leaves Pat’s spare spool until the morning when it is only for a box', () => {
    // 1. Set up: £5, no plastic and nine at night, with a box to print, and then with a job as well
    const broke = wheelGear({ asked: [], minute: 21 * 60, cash: 5, spools: { PLA: 0, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 }, boxes: [box] })
    const saves = [broke, { ...broke, asked: ['steam-tap-knob'], measured: ['steam-tap-knob'] }]

    // 2. Do one thing: ask what is next
    const words = saves.map(save => guide(village, save).words)

    // 3. Check: somebody is waiting for the knob, and nobody is waiting up for the box
    expect(words).toEqual(['Bed, whenever you like', 'Pat has a spool going spare'])
  })

  it('sends you to print a box, and not to a counter where you cannot pay', () => {
    // 1. Set up: £5 and two prints of PLA, which is too little for the lantern clips and enough for a box of two dragon eggs
    const save = wheelGear({
      cash: 5,
      asked: ['lantern-clips'],
      measured: ['lantern-clips'],
      printers: [...printers(1), { id: 'big', kind: 'large', job: null }],
      spools: { PLA: 2, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 },
      boxes: [boxOf('box-1', ['dragon-eggs', 'dragon-eggs'])],
    })

    // 2. Do one thing: ask what is next, and what the notebook says about the clips
    const next = [guide(village, save), nextFor(village, save, 'lantern-clips')]

    // 3. Check: print the eggs, which pay for the spool the clips are waiting for
    expect(next).toEqual([
      { words: '1 box to print', to: { room: 'garage', thing: 'printer-0' } },
      { words: 'Saving up for more plastic', to: null },
    ])
  })

  it('says bed, when it is too late to start a print', () => {
    // 1. Set up: half past ten, the printer still on its hard feet, and then on its soft ones
    const hard = wheelGear({ fitted: fitted('gate-handle', 'radio-knob', 'reel-handle'), asked: ['steam-tap-knob'], measured: ['steam-tap-knob'], minute: 22 * 60 + 30 })
    const soft = { ...hard, fitted: fitted('gate-handle', 'radio-knob', 'reel-handle', 'printer-feet') }

    // 2. Do one thing: ask what is next
    const words = [hard, soft].map(save => guide(village, save).words)

    // 3. Check: in the morning, or now
    expect(words).toEqual(['Bed. Print the knob in the morning', 'Print the knob'])
  })

  it('has you look at your own house, and then fetch what you are out of, while a print is on', () => {
    // 1. Set up: every job on a printer or waiting for one, the curtain down at home, and no TPU left. Then with the curtain up, then in May
    const busy = lateOn(['radio-knob', 'cup-hooks'], [], {
      day: 9,
      asked: ['radio-knob', 'cup-hooks'],
      measured: ['radio-knob', 'cup-hooks'],
      printers: [{ id: 'printer-1', kind: 'small', job: { part: 'radio-knob', plastic: 'ASA', left: 90, takes: 90 } }],
      spools: { PLA: 3, PETG: 3, TPU: 0, ASA: 3, Nylon: 3 },
      cash: 60,
      seen: [...scenes.map(({ id }) => id), 'heard-curtain-rail-end'],
    })
    const { 'curtain-rail-end': _, ...down } = { ...busy.fitted, ...fitted('kettle-lid-knob') }
    const up = { ...down, ...fitted('curtain-rail-end') }

    // 2. Do one thing: ask what is next
    const next = [{ ...busy, fitted: down }, { ...busy, fitted: up }, { ...busy, fitted: down, day: 7 }].map(save => guide(village, save).words)

    // 3. Check: home, then the counter, and in May only when the printer will be done
    expect(next).toEqual(['Have a look at the curtain, in your room', 'You’ve no TPU left. Pat sells it', 'Printing the knob, ready at 3:30pm'])
  })

  it('mentions Pat’s backpack once there are two parcels and one pair of hands', () => {
    // 1. Set up: two boxes finished, with and without the backpack
    const two = wheelGear({ shelf: [sold('box-1'), sold('box-2')], canCarry: 1 })

    // 2. Do one thing: ask what is next
    const words = [two, { ...two, canCarry: 4 }].map(save => guide(village, save).words)

    // 3. Check: only while you need it
    expect(words).toEqual(['Pat sells backpacks, £45', 'Box up what you’ve sold'])
  })
})

describe('the line at the bottom, when somebody has gone on ahead', () => {
  const HILL = ['walking-stick-foot', 'dome-wheel', 'star-map-pins', 'lighthouse-door-handle', 'lens-gear']

  it('leads you through the small door to Ida, and later down to Pat’s after her', () => {
    // 1. Set up: a box to print, with the focus knob just left at the door, and then with Ida’s walking stick mended
    const boxes = { boxes: [box], printers: printers(1) }
    const saves = [lateOn(HILL, ['meeting-ida', 'coming-down'], boxes), lateOn(['lighthouse-door-handle', 'lens-gear'], ['coming-down'], boxes)]

    // 2. Do one thing: ask what is next, and where that is
    const next = saves.map(save => guide(village, save))
    const rooms = saves.map(save => whereIs(village, save, 'Ida')?.room)

    // 3. Check: to her, and not to the boxes. Before you have met her, the line does not say who it is
    expect(next).toEqual([
      { words: 'The small door’s open. It goes up the hill', to: { who: 'Ida' } },
      { words: 'Ida’s gone down to Pat’s', to: { who: 'Ida' } },
    ])
    expect(rooms).toEqual(['dome', 'post-office'])
  })

  it('leads you to the lens with Bex from when the lighthouse opens until Ida asks for the gear', () => {
    // 1. Set up: the door still shut, then open, then after you have been up, and then with the gear asked for
    const shut = lateOn(['lighthouse-door-handle', 'lens-gear'], ['the-dark-lens'], { lastFitted: { Bex: 24, Ida: 24 } })
    const open = lateOn(['lens-gear'], ['the-dark-lens'], { lastFitted: { Ida: 24 } })
    const saves = [shut, open, { ...open, seen: [...open.seen, 'the-dark-lens'] }, { ...open, asked: ['lens-gear'] }]

    // 2. Do one thing: see which of them lead to Bex, and which have her up there
    const next = saves.map(save => guide(village, save))
    const isUpThere = saves.map(save => whereIs(village, save, 'Bex')?.room === 'lens-room')

    // 3. Check: only the second
    expect(next.map(({ words }) => words === 'Bex wants to see the lens')).toEqual([false, true, false, false])
    expect(next[1]!.to).toEqual({ who: 'Bex' })
    expect(isUpThere).toEqual([false, true, false, false])
  })

  it('leads you to somebody with something to say, before it says nobody needs anything', () => {
    // 1. Set up: Sunday in May with the house, the high street and the tram mended, and Len not heard yet, in the shop and in your room. Then the same with the vent clips to come, so there is the garage to save for
    const everybody = Object.fromEntries(village.parts.map(({ who }) => [who, 7]))
    const free = village.parts.filter(({ area }) => area === 'home' || area === 'street').map(({ id }) => id)
    const may = (seen: string[], more: Partial<Save> = {}) => saveWith({ day: 7, minute: 600, open: ['home', 'street', 'harbour'], fitted: fitted(...free), lastFitted: everybody, seen: ['first-morning', 'bex-joins', ...seen], place: 'shop', quests: questsOver, ...more })
    const saves = [may([]), may([], { place: 'box-room' }), may([], { place: 'box-room', fitted: fitted(...free.filter(id => id !== 'vent-clips')) })]

    // 2. Do one thing: ask what is next
    const next = saves.map(save => guide(village, save))

    // 3. Check: Len, wherever you work and whatever you are saving up for
    const len = { words: 'Len is after a word', to: { who: 'Len' } }
    expect(next).toEqual([len, len, len])
  })

  it('says there is more past the tram when all that is free is mended, and not to save up for a bigger place', () => {
    // 1. Set up: June without a ticket, and Len’s offer and Pat’s van heard about: all that is free mended, in the shop and in your room, then with the vent clips still to come, and then with a ticket, the whole village mended and everything on Pat’s board built
    const everybody = Object.fromEntries(village.parts.map(({ who }) => [who, 8]))
    const free = village.parts.filter(({ area }) => area === 'home' || area === 'street').map(({ id }) => id)
    const june = (more: Partial<Save> = {}) => saveWith({ day: 8, minute: 600, open: ['home', 'street', 'harbour'], fitted: fitted(...free), lastFitted: everybody, seen: ['first-morning', 'bex-joins', PATS_VAN, 'len-ticket', 'len-pocket'], quests: questsOver, ...more })
    const saves = [june({ place: 'shop' }), june(), june({ fitted: fitted(...free.filter(id => id !== 'vent-clips')) }), lateOn([], [], { day: 60, plans: allPlans('done') })]

    // 2. Do one thing: ask what is next
    const next = saves.map(save => guide(village, save).words)

    // 3. Check: Len has the ticket, wherever you work, and nobody mentions it while there is a free one still to mend, or once it is yours
    const ticket = 'There’s more past the tram. Ask for your ticket at the stop'
    expect(next).toEqual([ticket, ticket, 'Saving up for the garage, £120', 'Nobody needs you until tomorrow. There’s bed'])
  })

  it('has you pick up everything that is finished before you walk out with the first of it', () => {
    // 1. Set up: the hatch catch in your hand and the crane switch finished beside you, both for the harbour: in the garage, already out on the quay, and in the garage with no hand free
    const both = { day: 9, minute: 600, hasTicket: true, open: everywhere.slice(0, 4), place: 'garage' as const, fitted: fitted('gate-handle', 'radio-knob', 'tram-lever'), quests: questsOver, seen: ['first-morning', 'len-ticket', 'len-aboard', 'first-tram'], asked: ['hatch-catch', 'crane-switch'], measured: ['hatch-catch', 'crane-switch'], carrying: [{ part: 'hatch-catch', plastic: 'ASA' as const }], shelf: [{ part: 'crane-switch', plastic: 'PLA' as const }] }
    const [free, full] = [saveWith({ ...both, canCarry: 2 }), saveWith({ ...both, canCarry: 1 })]

    // 2. Do one thing: ask what is next, in each
    const next = [guide(village, free, null, 'garage'), guide(village, free, null, 'harbour'), guide(village, full, null, 'garage')]

    // 3. Check: the switch while you are beside it, and otherwise out with the catch
    expect(next.map(({ words }) => words)).toEqual(['The switch is ready', 'Fit the catch, on the red boat', 'Fit the catch, on the red boat'])
  })

  it('leads you to the tram stop for the ticket you said “Not today” to, and never to bed', () => {
    // 1. Set up: a morning in June with all that is free mended, and Len’s offer turned down
    const everybody = Object.fromEntries(village.parts.map(({ who }) => [who, 8]))
    const free = village.parts.filter(({ area }) => area === 'home' || area === 'street').map(({ id }) => id)
    const save = saveWith({ day: 8, minute: 600, open: ['home', 'street', 'harbour'], place: 'shop', fitted: fitted(...free), lastFitted: everybody, seen: ['first-morning', 'bex-joins', PATS_VAN, 'len-ticket', 'len-pocket'], quests: questsOver })

    // 2. Do one thing: follow the line at the bottom, and press A there
    const { to } = guide(village, save)
    const { then } = press(village, save, { thing: rooms.street.things.find(({ id }) => id === (to as { thing: string }).thing)! }, 0, [])

    // 3. Check: it is the stop, and the ticket is what comes up
    expect([to, then]).toEqual([{ room: 'street', thing: 'tram-stop' }, { kind: 'ticket' }])
  })

  it('puts Len and the ticket before a favour, and a favour before the word that there is more past the tram', () => {
    // 1. Set up: all that is free mended in June, with Sunita after a word about her table: Len not heard yet, then heard, and then with “Not now” said to her
    const everybody = Object.fromEntries(village.parts.map(({ who }) => [who, 8]))
    const { 'wobbly-table': _, ...others } = questsOver
    const free = village.parts.filter(({ area }) => area === 'home' || area === 'street').map(({ id }) => id)
    const june = (seen: string[], quests: Save['quests'] = others) => saveWith({ day: 8, minute: 600, open: ['home', 'street', 'harbour'], place: 'shop', fitted: fitted(...free), lastFitted: everybody, seen: ['first-morning', 'bex-joins', PATS_VAN, ...seen], quests })
    const heard = ['len-ticket', 'len-pocket']
    const saves = [june([]), june(heard), june(heard, { ...others, 'wobbly-table': { step: 0, day: 8 } })]

    // 2. Do one thing: ask what is next
    const next = saves.map(save => guide(village, save).words)

    // 3. Check: Len, because there is no getting on without the ticket; then Sunita, who is free; and then the tram
    expect(next).toEqual(['Len is after a word', 'Sunita is after a word', 'There’s more past the tram. Ask for your ticket at the stop'])
  })

  it('puts Len and the ticket before kerb day as well, and kerb day before the word that there is more past the tram', () => {
    // 1. Set up: a Wednesday in June with all that is free mended and something out on the kerb: with Len not heard yet, and then heard
    const everybody = Object.fromEntries(village.parts.map(({ who }) => [who, 10]))
    const free = village.parts.filter(({ area }) => area === 'home' || area === 'street').map(({ id }) => id)
    const june = (seen: string[]) => saveWith({ day: 10, minute: 600, open: ['home', 'street', 'harbour'], place: 'shop', fitted: fitted(...free), lastFitted: everybody, seen: ['first-morning', 'bex-joins', PATS_VAN, ...seen], quests: questsOver, apart: { ...saveWith().apart, kerbDay: 3 } })

    // 2. Do one thing: ask what is next
    const next = [june([]), june(['len-ticket', 'len-pocket'])].map(save => guide(village, save).words)

    // 3. Check: Len, because there is no getting on without the ticket, and then whatever is outside the flats
    expect(next).toEqual(['Len is after a word', 'Kerb day: something’s outside the flats'])
  })

  it('keeps to what you are saving up for while somebody only has something to say', () => {
    // 1. Set up: Bex wants to join you in the shop, with only the lens gear left, which takes bay two. Then in bay two
    const saves = (['shop', 'works-2'] as const).map(place => lateOn(['lens-gear'], ['bex-joins'], { place, lastFitted: { Ida: 24 } }))

    // 2. Do one thing: ask what is next
    const next = saves.map(save => [wantsYou(village, save), guide(village, save).words])

    // 3. Check: the bay you need first, and Bex once there is nothing to save for
    expect(next).toEqual([[['Bex'], 'Saving up for the works, bay 1, £350'], [['Bex'], 'Bex is after a word']])
  })

  it('never has you saving up for a place that nothing left to mend needs, and sends you to bed instead', () => {
    // 1. Set up: only the lens gear left, which Ida will not ask for yet, in bay one and then in bay two
    const saves = (['works-1', 'works-2'] as const).map(place => lateOn(['lens-gear'], [], { place, lastFitted: { Ida: 24 } }))

    // 2. Do one thing: ask what is next
    const [saving, waiting] = saves.map(save => guide(village, save))

    // 3. Check: the gear is made in bay two, and nothing is made in bay three, so there is only the morning Ida asks to wait for
    const bed = { room: 'bedroom', thing: 'bed' }
    expect(saving).toEqual({ words: 'Saving up for the works, bay 2, £400', to: bed })
    expect(waiting).toEqual({ words: 'Nobody needs you until Saturday. There’s bed', to: bed })
  })
})

describe('the line at the bottom, late in the day', () => {
  /** Only the lens gear left, which Ida will not ask for yet, on soft feet. */
  const evening = (more: Partial<Save>) => lateOn(['lens-gear'], [], { lastFitted: { Ida: 24 }, printers: printers(1), ...more })

  it('leaves the parcels until the morning once it is bedtime, and the boxes too once it is late', () => {
    // 1. Set up: at the printers from just before eight, with a parcel in your hands, one on the shelf and a box to print
    const save = evening({ carrying: [sold('box-2')], shelf: [sold('box-3')], boxes: [box] })
    const hours = [19.9, 20, 21.9, 22, 24.5]

    // 2. Do one thing: ask what is next at each
    const words = hours.map(hour => guide(village, { ...save, minute: hour * 60 }, null, 'works').words)

    // 3. Check: one more on the printer before bed is worth doing, until ten
    expect(words).toEqual(['Take the parcels to the post office', '1 box to print', '1 box to print', 'Bed, whenever you like', 'Bed, whenever you like'])
  })

  it('never turns you back from bed when a printer comes free', () => {
    // 1. Set up: a box to print with the printer free, at seven and then at half past eight, on the way home from the works
    const save = evening({ boxes: [box] })
    const times = [19 * 60, 20 * 60 + 30].map(minute => ({ ...save, minute }))
    const wayHome = ['works', 'street', 'garden', 'kitchen', 'bedroom'] as const

    // 2. Do one thing: ask what is next in each room
    const [early, late] = times.map(now => wayHome.map(room => guide(village, now, null, room).words))

    // 3. Check: by day it is worth going back for, and in the evening only for as long as you are standing there
    expect(early).toEqual(wayHome.map(() => '1 box to print'))
    expect(late).toEqual(['1 box to print', ...wayHome.slice(1).map(() => 'Bed, whenever you like')])
  })

  it('has you wait up for a print that is ready by ten, and leaves the rest for the morning', () => {
    // 1. Set up: half past eight at night, with a piece of the lens gear that will be done at half past nine, and one at ten
    const save = evening({ minute: 20 * 60 + 30, asked: ['lens-gear'], measured: ['lens-gear'] })
    const saves = [60, 90].map(left => ({ ...save, printers: [{ ...printers(1)[0]!, job: { part: 'lens-gear', plastic: 'Nylon' as const, left, takes: 280 } }] }))

    // 2. Do one thing: ask what is next
    const words = saves.map(at => guide(village, at).words)

    // 3. Check: the first is worth it, and the second is not
    expect(words).toEqual(['Printing the next piece, ready at 9:30pm', 'Bed, whenever you like'])
  })

  it('says who another one is for, when nobody has asked you in person', () => {
    // 1. Set up: a morning after the light, when Pat would like another flap
    const save = lateOn([], [], { day: 40, asked: ['letterbox-flap'], measured: ['letterbox-flap'], printers: printers(1) })

    // 2. Do one thing: ask what is next
    const { words } = guide(village, save)

    // 3. Check: Pat, and that it is one more
    expect(words).toBe('Print the flap again, for Pat')
  })
})

describe('the line at the bottom, about parcels', () => {
  it('never sends you to the shelf at night for what you have no hand free for', () => {
    // 1. Set up: half past eight, a knob ready, and a parcel in your only hand
    const save = wheelGear({ minute: 20 * 60 + 30, asked: ['steam-tap-knob'], measured: ['steam-tap-knob'], shelf: [{ part: 'steam-tap-knob', plastic: 'PETG' }], carrying: [sold('box-1')], canCarry: 1 })

    // 2. Do one thing: ask what is next
    const { words } = guide(village, save)

    // 3. Check: both will be there in the morning
    expect(words).toBe('Bed, whenever you like')
  })

  it('says Pat only while Pat is there', () => {
    // 1. Set up: a parcel in your hands, before and after Pat goes up to the greenhouse at half past five
    const save = lateOn(['lens-gear'], [], { lastFitted: { Ida: 24 }, carrying: [sold('box-1')] })

    // 2. Do one thing: ask what is next at each
    const next = [17 * 60, 17 * 60 + 30].map(minute => guide(village, { ...save, minute }))

    // 3. Check: the same counter, and the right name for it
    expect(next.map(({ words }) => words)).toEqual(['Take the parcels to Pat', 'Take the parcels to the post office'])
    expect(next[1]!.to).toEqual(next[0]!.to)
  })

  it('has you pick them up, and not box them, once somebody packs them for you', () => {
    // 1. Set up: a finished box, too early on for Marta to be helping, and later on
    const shelf = [sold('box-1')]
    const saves = [wheelGear({ asked: [], shelf }), lateOn(['lens-gear'], [], { lastFitted: { Ida: 24 }, shelf })]

    // 2. Do one thing: ask what is next
    const words = saves.map(save => guide(village, save).words)

    // 3. Check: what you do, and then what is left of it
    expect(words).toEqual(['Box up what you’ve sold', 'Pick up the parcels'])
  })
})
