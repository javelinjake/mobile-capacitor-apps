import type { Block, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { rooms } from '../src/places/rooms'
import { putInTub } from '../src/rules/beach'
import { buyGear, buySpool } from '../src/rules/buying'
import { sleep } from '../src/rules/day'
import { everyPart } from '../src/rules/items'
import { canGo } from '../src/rules/jobs'
import { runPrinters, startPrint } from '../src/rules/printing'
import { decodeSave, newSave, SAVE_VERSION } from '../src/rules/save'
import { UPGRADES } from '../src/rules/upgrades'
import { village } from '../src/rules/village'
import { boxOf, everywhere, fitted, saveWith } from './save-with'

/** Every workbench you can walk up to, as the maps have them, and not as the rules under test say. */
const WORKBENCHES = Object.values(rooms).flatMap(({ things }) => things.flatMap(({ use }) => use.kind === 'bench' ? [use.bench] : []))

/** A village with something in every field. */
function livedIn(): Save {
  let save = saveWith({
    seed: 77,
    day: 13,
    minute: 21 * 60,
    cash: 300,
    open: everywhere,
    hasTicket: true,
    place: 'shop',
    fitted: { ...fitted('gate-handle', 'reel-handle', 'stall-pegs'), 'radio-knob': { day: 9, plastic: 'PLA', pieces: 1 } },
    lastFitted: { 'Mrs Lall': 11 },
    cracks: [{ part: 'radio-knob', day: 16 }],
    asked: ['hose-joint'],
    measured: ['hose-joint'],
    carrying: [{ part: 'dragon-eggs', plastic: 'PLA', for: 'box-4' }],
    boxes: [
      { id: 'box-4', plastic: 'PLA', pieces: [{ item: 'dragon-eggs', price: 24, isDone: true }, { item: 'egg-cups', price: 7, isDone: true }], day: 11, note: 512, isNeat: true },
      boxOf('box-5', ['gate-handle', 'stall-pegs', 'gate-handle'], { isLarge: true, day: 12 }),
    ],
    nextBox: 6,
    plates: [{ id: 'plate-3', kind: 'small', plastic: 'ASA', things: [{ item: 'gate-handle', for: 'box-5', x: 0, y: 0, block: [4, 1, 1] }, { item: 'stall-pegs', for: 'stall', x: 0, y: 1, block: [1, 3, 1] }] }],
    stock: { 'gate-handle': 2 },
    friends: ['radio-knob'],
    lastStall: 13,
    seen: ['tram-runs'],
    heard: { Bex: [3, 0, 7], Pat: [1] },
    skills: { layer: 2, fit: 1 },
    settled: { 'hose-joint': { fit: 'neat' }, 'star-map-pins': { plate: 'fine', tall: 2 } },
    deliveries: [{ id: 'parcel-1', day: 14, spools: { PLA: 2, ASA: 1 }, finishes: { silk: 1 } }],
    finishes: { silk: 6, wood: 0, glow: 0, beach: 3 },
    stamps: 4,
    quests: { 'wobbly-table': { step: 4, day: 5, answer: 'level' } },
    presents: { Bex: 12 },
    giving: { underArm: 'toast-rack in wood', heard: ['Arthur'], tried: { Len: ['bee'] } },
    keptBack: ['dragon-eggs in silk'],
    cardsDone: 4,
    rewards: ['shelf'],
    designs: ['toast-rack'],
    finds: { goose: 1 },
    beach: { day: 13, taken: ['tideline-1'], bits: 17, tubs: ['tops', 'not-plastic'], wound: 3, lumpy: 2 },
    apart: { taken: ['toaster', 'desk-lamp'], underArm: [], off: ['bulb'], done: ['toaster'], kerbDay: 10, skipDay: 0, jar: 3 },
    homeShelf: ['dragon-eggs', null],
    patsWindow: [null, 'dragon-eggs in silk'],
    cards: [{ id: 'card-1', who: 'Pat', item: 'gate-handle', count: 2, finish: 'silk', day: 12, pays: 14, note: 3 }],
    bigDays: {
      'mending-morning': { year: 1, went: 'eight', place: 8, recalled: 8 },
      'marrow-show': { year: 1, answer: 'said so' },
      'long-table': { year: 0, heard: 1, made: { year: 1, item: 'table-rings' } },
      'fete': { year: 1, went: 'half', isGoing: true },
    },
    lantern: '0123'.repeat(25),
    plans: { bench: { money: 40, prints: 2, made: { 'plan-slat': 3 } }, plinth: { money: 1590, prints: 30, made: { 'plan-tile': 10, 'plan-bracket': 10, 'plan-foot': 9, 'plan-plaque': 1 }, choice: 'cat', day: 6 }, bandstand: { money: 40, prints: 0, turn: 'stars' } },
    letters: [{ id: 'chapter:other-light', day: 6, isRead: true }],
    posted: [{ card: '1:neat:1', day: 9 }],
    sent: [{ place: 'bakery', day: 9, spools: ['PLA'] }],
    small: { id: 'warm-tap', day: 9, got: [0], since: 600, came: { 'warm-tap': 9 }, done: { 'line-pier': 8 } },
    flashes: { letters: 'HELO', said: { hello: { day: 12, answer: 'HELLO' } } },
    daily: { count: 3, done: [[356, 358]] },
    odd: { 'by-six': { day: 11, answer: 'noon' } },
    goes: { 'hook-a-duck': { day: 13, tries: 2 }, 'claw': { day: 12, tries: 1, won: 'egg' } },
    wire: 'printer-1',
    leans: 'right',
  })
  save = buyGear(village, save, 'travelling-printer')
  save = startPrint(village, sleep(village, save), 'printer-2', 'hose-joint', 'PETG', 'allotments')
  return buySpool(village, save, 'PETG')
}
const without = (save: Save, ...fields: (keyof Save)[]) => Object.fromEntries(Object.entries(save).filter(([field]) => !fields.includes(field as keyof Save)))

/** What was read, or an error with why not. */
function read(raw: unknown): Save {
  const result = decodeSave(village, raw)
  if (!result.ok)
    throw new Error(result.detail)
  return result.value
}

describe('reading a stored save', () => {
  it('gives back exactly what was stored, as text or already parsed', () => {
    // 1. Set up: a new village, and one that has been lived in
    const saves = [newSave(5), livedIn()]

    // 2. Do one thing: store each as text and read it back
    const back = saves.map(save => read(JSON.stringify(save)))

    // 3. Check: the same, to the last print, whichever way it comes
    expect(back).toEqual(saves)
    expect(read(saves[1])).toEqual(saves[1])
  })

  it('leaves a save from a newer version of the game well alone', () => {
    // 1. Set up: a save from the version after this one, with something in it nobody here has heard of
    const newer = { ...newSave(5), version: SAVE_VERSION + 1, boat: 'red' }

    // 2. Do one thing: read it
    const result = decodeSave(village, newer)

    // 3. Check: it says why, so nothing writes over it
    expect(result).toMatchObject({ ok: false, reason: 'future' })
  })

  it('brings an old save up to date, one step at a time', () => {
    // 1. Set up: a save from two versions back, when money was in pence and the day had another name
    const { cash: _cash, day: _day, ...same } = newSave(5)
    const old = { ...same, version: SAVE_VERSION - 2, pence: 4200, morning: 9 }
    const upgrades = {
      [SAVE_VERSION - 2]: ({ pence, ...rest }: Record<string, unknown>) => ({ ...rest, cash: pence as number / 100 }),
      [SAVE_VERSION - 1]: ({ morning, cash, ...rest }: Record<string, unknown>) => ({ ...rest, day: morning, cash: cash as number + 1 }),
    }

    // 2. Do one thing: read it with those two steps, and with only the first
    const result = decodeSave(village, old, upgrades)
    const missing = decodeSave(village, old, { [SAVE_VERSION - 2]: upgrades[SAVE_VERSION - 2]! })

    // 3. Check: both steps were taken in order, and a missing one is a refusal and not a guess
    expect(result).toEqual({ ok: true, value: { ...newSave(5), day: 9, cash: 43 } })
    expect(missing).toMatchObject({ ok: false, reason: 'invalid', detail: `Error: No way on from version ${SAVE_VERSION - 1}` })
  })

  it('has a step ready for every version there has ever been', () => {
    // 1. Set up: every version before this one
    const versions = Array.from({ length: SAVE_VERSION - 1 }, (_, index) => index + 1)

    // 2. Do one thing: look for the way on from each
    const missing = versions.filter(version => !UPGRADES[version])

    // 3. Check: none is missing, so raising the version without one turns this red
    expect(missing).toEqual([])
  })

  it('fills in what is missing from the rest of the village, rather than losing it', () => {
    // 1. Set up: a lived-in village with half its fields gone, and one with only its day and one plastic
    const save = { ...livedIn(), gear: ['backpack' as const] }
    const holes = without(save, 'open', 'canCarry', 'nextBox', 'plates', 'measured', 'friends', 'today', 'seen', 'lastStall')

    // 2. Do one thing: read them
    const back = read(holes)
    const bare = read({ version: SAVE_VERSION, day: 4, spools: { PLA: 3 } })

    // 3. Check: the gate is still open, the backpack still holds four, and the next box gets a new number
    expect([back.cash, back.printers, back.fitted]).toEqual([save.cash, save.printers, save.fitted])
    expect([canGo(back, 'street'), back.canCarry, back.friends, back.today]).toEqual([true, 4, [], []])
    expect(back.boxes.map(({ id }) => id)).not.toContain(`box-${back.nextBox}`)
    expect(back.plates).toEqual([])
    expect(back.measured).toContain('hose-joint')
    expect(bare).toEqual({ ...newSave(0), day: 4, spools: { PLA: 3, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 } })
  })

  it('opens a village from before the bench, the parcels and the months, with none of them started', () => {
    // 1. Set up: a village as it was stored before any of those were there
    const NEW = ['skills', 'settled', 'deliveries', 'finishes', 'stamps', 'quests', 'presents', 'giving', 'keptBack', 'rewards', 'designs', 'finds', 'beach', 'apart', 'homeShelf', 'patsWindow', 'cards', 'cardsDone', 'odd', 'bigDays', 'lantern', 'plans', 'letters', 'daily', 'goes', 'wire', 'leans', 'posted', 'sent', 'small'] as const
    const before = without(livedIn(), ...NEW)

    // 2. Do one thing: read it
    const back = read(before)

    // 3. Check: everything it had, and an empty page for everything else
    const fresh = newSave(77)
    expect(back).toMatchObject(before)
    expect(NEW.map(field => back[field])).toEqual(NEW.map(field => fresh[field]))
  })

  it('keeps everything the bench has to remember, and opens an old village that has none of it', () => {
    // 1. Set up: a neat print, a tight one and one on props, a new printer, a droop, a ring and a job half settled. And the same without any
    const save = saveWith({
      asked: ['big-wheel-gear'],
      printers: [{ id: 'printer-1', kind: 'large', isNew: true, job: { part: 'big-wheel-gear', plastic: 'Nylon', left: 5, takes: 9, skills: ['fit', 'layer'], isNeat: true } }],
      carrying: [{ part: 'hatch-catch', plastic: 'ASA', skills: ['fit'], mistake: 'too-tight' }],
      shelf: [{ part: 'stall-pegs', plastic: 'ASA', skills: ['way'], hasProps: true }],
      fitted: { 'radio-knob': { day: 1, plastic: 'PLA', pieces: 1, mistake: 'too-loose' } },
      cracks: [{ part: 'radio-knob', day: 4, since: 1 }],
      settled: { 'big-wheel-gear': { fit: 'neat' } },
      skills: { fit: 3, layer: 0 },
      seen: ['ring-hatch-catch', 'taught-fit'],
    })
    const old = saveWith({ printers: [{ id: 'printer-1', kind: 'small', job: { part: 'radio-knob', plastic: 'PLA', left: 5, takes: 9 } }], cracks: [{ part: 'radio-knob', day: 4 }] })

    // 2. Do one thing: read both
    const back = [save, old].map(read)

    // 3. Check: exactly as they were
    expect(back).toEqual([save, old])
  })

  it('knows every finish on sale, every skill a job asks for and every printer there is to buy', () => {
    // 1. Set up: a village with something in each finish in your bag, every skill begun, and one of each printer
    const skills = Object.fromEntries(everyPart(village).flatMap(({ skills: asked = [] }) => asked.map(skill => [skill, 1])))
    const carrying = village.finishes.map(({ id }) => ({ part: 'dragon-eggs', plastic: 'PLA' as const, finish: id }))
    const printers = (['small', 'large', 'travelling'] as const).map((kind, index) => ({ ...saveWith().printers[0]!, id: `printer-${index + 1}` as const, kind }))
    const save = saveWith({ skills, carrying, printers })

    // 2. Do one thing: open it
    const opened = read(JSON.stringify(save))

    // 3. Check: all of it is there. One left out of the list would have turned away the whole village of anybody who had it
    expect([opened.skills, opened.carrying, opened.printers]).toEqual([skills, carrying, printers])
    expect(Object.keys(skills).toSorted()).toEqual(['fit', 'gears', 'layer', 'plate', 'shape', 'way'])
  })

  it('keeps a plateful that is printing, down to the last square', () => {
    // 1. Set up: a printer half way through a plate with a repair on it, something for a box and something for the stall
    const knob = { part: 'radio-knob', plastic: 'ASA' as const, isNeat: true as const }
    const plate = [
      { print: knob, x: 0, y: 0, block: [2, 2, 1] as Block },
      { print: { part: 'gate-handle', plastic: 'ASA' as const, for: 'box-1' }, x: 0, y: 2, block: [4, 1, 1] as Block },
      { print: { part: 'plant-pots', plastic: 'ASA' as const, for: 'stall' }, x: 2, y: 3, block: [2, 2, 2] as Block },
    ]
    const save = saveWith({ boxes: [boxOf('box-1', ['gate-handle'])], printers: [{ id: 'printer-1', kind: 'small', job: { ...knob, left: 95, takes: 360, plate } }] })

    // 2. Do one thing: read it, and the same with one of the blocks too short
    const back = read(JSON.stringify(save))
    const wrong = decodeSave(village, JSON.stringify(save).replace('[2,2,2]', '[2,2]'))

    // 3. Check: exactly as it was, and a block without a height is no block at all
    expect(back).toEqual(save)
    expect(wrong).toMatchObject({ ok: false, reason: 'invalid' })
  })

  it('will not have a print, a printer or a crack with nonsense from the bench in it', () => {
    // 1. Set up: a skill nobody has, a mistake there is no such thing as, a printer that is new in words, and a day that is not one
    const print = { part: 'hatch-catch', plastic: 'ASA' }
    const wrong = [
      { carrying: [{ ...print, skills: ['juggling'] }] },
      { carrying: [{ ...print, mistake: 'purple' }] },
      { printers: [{ id: 'printer-1', kind: 'small', job: null, isNew: 'very' }] },
      { cracks: [{ part: 'hatch-catch', day: 4, since: 'Monday' }] },
    ]

    // 2. Do one thing: read a village with each of them
    const results = wrong.map(field => decodeSave(village, { ...saveWith(), ...field }))

    // 3. Check: none of the four gets in
    expect(results.map(({ ok }) => ok)).toEqual([false, false, false, false])
  })

  it('will not have a tub there is not, and never opens a village with the belt stuck', () => {
    // 1. Set up: a save with a fourth tub in it, and one from a day when a go was twelve bits, with eleven of them away
    const beachWith = (tubs: string[]) => ({ ...livedIn(), beach: { day: 9, taken: [], bits: 12, tubs } })

    // 2. Do one thing: read both, and put one more bit in the second
    const [odd, long] = [['skip'], Array.from({ length: 11 }, () => 'tops')].map(tubs => decodeSave(village, beachWith(tubs)))
    const after = putInTub(long!.ok ? long.value : livedIn(), 'tops')

    // 3. Check: the first is not a village, and the second one winds
    expect(odd!.ok).toBe(false)
    expect([after.beach.bits, after.beach.tubs]).toEqual([2, undefined])
  })

  it('lets go of a part the game no longer has, and keeps the rest', () => {
    // 1. Set up: a village with a part in every list that is not one of the 60
    const save = saveWith({
      asked: ['gate-handle', 'cat-flap'],
      fitted: { 'cat-flap': { day: 1, plastic: 'PLA', pieces: 1 } },
      cracks: [{ part: 'cat-flap', day: 4 }],
      printers: [{ id: 'printer-1', kind: 'small', job: { part: 'cat-flap', plastic: 'PLA', left: 5, takes: 9 } }],
      shelf: [{ part: 'cat-flap', plastic: 'PLA' }],
      carrying: [{ part: 'cat-flap', plastic: 'PLA' }],
      boxes: [
        { id: 'box-1', plastic: 'PLA', pieces: [{ item: 'cat-flap', price: 5, isDone: false }], day: 1, note: 0 },
        { id: 'box-2', plastic: 'PLA', pieces: [{ item: 'cat-flap', price: 5, isDone: false }, { item: 'egg-cups', price: 7, isDone: true }], day: 1, note: 0 },
      ],
      plates: [
        { id: 'plate-1', kind: 'small', plastic: 'PLA', things: [{ item: 'cat-flap', for: 'box-1', x: 0, y: 0, block: [2, 2, 1] }] },
        { id: 'plate-2', kind: 'small', plastic: 'PLA', things: [{ item: 'cat-flap', for: 'box-2', x: 0, y: 0, block: [2, 2, 1] }, { item: 'egg-cups', for: 'stall', x: 2, y: 0, block: [2, 2, 2] }] },
      ],
      stock: { 'cat-flap': 1 },
      homeShelf: ['cat-flap', 'dragon-eggs'],
      patsWindow: ['dragon-eggs in silk', 'cat-flap in silk'],
      friends: ['cat-flap'],
      settled: { 'cat-flap': { way: 'neat' } },
      cards: [{ id: 'card-1', who: 'Bex', item: 'cat-flap', count: 1, day: 1, pays: 5, note: 0 }],
    })

    // 2. Do one thing: read it, and sleep on it
    const back = read(save)

    // 3. Check: no flap anywhere, a gap where it was on the shelf and in the window, Bex is still waiting, and the night goes
    // by without a hitch. A box that was only waiting for a flap is ready to post, and a plate with something else on it is
    // still in the queue
    expect(JSON.stringify(back)).not.toContain('cat-flap')
    expect(back.asked).toEqual(['gate-handle'])
    expect([back.homeShelf, back.patsWindow]).toEqual([[null, 'dragon-eggs'], ['dragon-eggs in silk', null]])
    expect([back.boxes.map(({ id }) => id), back.shelf]).toEqual([['box-2'], [{ part: 'egg-cups', plastic: 'PLA', for: 'box-2' }]])
    expect(back.plates.map(({ things }) => things.length)).toEqual([1])
    expect(sleep(village, { ...back, minute: 21 * 60 }).day).toBe(2)
  })

  it('goes on printing a plate when the game has let go of something on it', () => {
    // 1. Set up: a cat flap and a gate handle on one printer, and nothing but a cat flap on another
    const flap = { print: { part: 'cat-flap', plastic: 'ASA' as const }, x: 0, y: 0, block: [2, 2, 1] as Block }
    const handle = { print: { part: 'gate-handle', plastic: 'ASA' as const, for: 'stall' }, x: 0, y: 2, block: [4, 1, 1] as Block }
    const job = { ...flap.print, left: 60, takes: 180 }
    const save = saveWith({ printers: [{ id: 'printer-1', kind: 'small', job: { ...job, plate: [flap, handle] } }, { id: 'printer-2', kind: 'small', job: { ...job, plate: [flap] } }] })

    // 2. Do one thing: read it
    const back = read(save)

    // 3. Check: an hour left for the handle by itself, and the other printer is free
    expect(back.printers.map(printer => printer.job)).toEqual([{ ...handle.print, left: 60, takes: 180, plate: [handle] }, null])
  })

  it('says when it is not a save at all', () => {
    // 1. Set up: things that are not saves
    const nonsense = ['', '{"version":1', 'null', '[]', '7', null, undefined, {}, { version: '1' }, { version: 1.5 }, { version: 0 }]

    // 2. Do one thing: read each
    const results = nonsense.map(raw => decodeSave(village, raw))

    // 3. Check: invalid, every one, and never an error
    expect(results.map(result => result.ok ? 'fine' : result.reason)).toEqual(nonsense.map(() => 'invalid'))
  })

  it.each(WORKBENCHES)('keeps a print on the workbench (%s), while it prints and while it waits for you', (bench) => {
    // 1. Set up: the travelling printer half way through a job there, and the same job when it has come off
    const printing = startPrint(village, saveWith({
      open: everywhere,
      asked: ['teapot-lid-ring'],
      measured: ['teapot-lid-ring'],
      printers: [{ id: 'printer-2', kind: 'travelling', job: null }],
    }), 'printer-2', 'teapot-lid-ring', 'PETG', bench)
    const waiting = runPrinters(village, printing, 24 * 60)

    // 2. Do one thing: close the app and open it again, both times
    const [first, second] = [printing, waiting].map(save => decodeSave(village, JSON.parse(JSON.stringify(save))))

    // 3. Check: it is the same game, print and all, and not a save nobody can read
    expect(printing.printers[0]!.job).toMatchObject({ bench })
    expect(first).toEqual({ ok: true, value: printing })
    expect(waiting.shelf).toMatchObject([{ part: 'teapot-lid-ring', bench }])
    expect(second).toEqual({ ok: true, value: waiting })
  })

  it('says when one field has the wrong thing in it, for every field there is', () => {
    // 1. Set up: a lived-in village, and one wrong thing for each of its fields
    const save = livedIn()
    const wrong: Record<Exclude<keyof Save, 'version'>, unknown> = {
      seed: 'seven',
      day: 0,
      minute: Number.NaN,
      cash: -1,
      open: ['the moon'],
      hasTicket: 'yes',
      place: 'castle',
      asked: 'gate-handle',
      measured: [3],
      found: [null],
      fitted: { 'gate-handle': { day: 1, plastic: 'cheese', pieces: 1 } },
      lastFitted: { Bex: null },
      cracks: [{ part: 'gate-handle' }],
      printers: [{ id: 'printer-1', kind: 'huge', job: null }],
      spools: { PLA: -2 },
      shelf: [{ part: 'gate-handle', plastic: 'ASA', bench: 'pier' }],
      carrying: [null],
      canCarry: 0,
      gear: ['hoverboard'],
      boxes: [{ id: 'box-1', plastic: 'ASA', pieces: [{ item: 'gate-handle', price: '7', isDone: false }], day: 1, note: 0 }],
      nextBox: null,
      plates: [{ id: 'plate-1', kind: 'small', plastic: 'ASA', things: [{ item: 'gate-handle', x: 0, y: 0, block: [4, 1] }] }],
      stock: { 'gate-handle': 1.5 },
      keptBack: 'dragon-eggs',
      friends: {},
      lastStall: 'Saturday',
      today: [{ what: 'stolen', count: 1, money: 5 }],
      seen: [1],
      heard: { Bex: ['hello'] },
      skills: { juggling: 2 },
      settled: { 'gate-handle': { fit: 'marvellous' } },
      deliveries: [{ id: 'parcel-1', day: 2, spools: { cheese: 1 } }],
      finishes: { silk: -1 },
      stamps: 1.5,
      quests: { 'wobbly-table': { step: 'two', day: 1 } },
      presents: { Bex: 'yes' },
      giving: { underArm: null, heard: 'Bex', tried: {} },
      rewards: 'garden',
      designs: [4],
      finds: { goose: 'one' },
      beach: { day: 1, taken: 'goose', bits: 0 },
      apart: { taken: ['toaster'], jar: 3 },
      homeShelf: [7],
      patsWindow: 'dragon-eggs',
      cards: [{ id: 'card-1', who: 'Pat', item: 'gate-handle', count: 1, day: 3, pays: '9', note: 0 }],
      odd: { 'by-six': 'noon' },
      cardsDone: 'two',
      bigDays: { regatta: 1 },
      lantern: 100,
      plans: { bench: { money: 40 } },
      letters: [{ id: 'hello', day: 'Monday' }],
      posted: [{ card: 1, day: 9 }],
      sent: [{ place: 'bakery', day: 9, spools: ['wool'] }],
      small: { id: 'warm-tap' },
      flashes: { letters: ['H'], said: {} },
      daily: { count: 1, done: [[358]] },
      book: { counted: 'all of it', day: 3 },
      goes: { claw: { day: 3, tries: 1, won: 'the bear' } },
      wire: 3,
      leans: 'over',
    }

    // 2. Do one thing: read it with each one wrong in turn
    const results = Object.entries(wrong).map(([field, value]) => [field, decodeSave(village, { ...save, [field]: value })] as const)

    // 3. Check: each is refused by name, so nothing half read is ever played
    expect(results.filter(([, result]) => result.ok).map(([field]) => field)).toEqual([])
    expect(results.every(([field, result]) => !result.ok && result.detail.includes(field))).toBe(true)
  })
})
