import type { Print, Save } from '../src/rules/types'
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { boxPays, boxStage, stillToLay } from '../src/rules/boxes'
import { passTime } from '../src/rules/day'
import { layOut, startPlate, withSpareSquares } from '../src/rules/plates'
import { ownPrinters, printing } from '../src/rules/printers'
import { decodeSave, SAVE_VERSION } from '../src/rules/save'
import { UPGRADES } from '../src/rules/upgrades'
import { village } from '../src/rules/village'
import { play } from './player'

/**
 * Nine villages stored by the game as it was before there were boxes, by playing that game. The last two have side quests, the
 * beach, the pier games and Much Rattling in them. They are never to be changed or made again: somebody has one just like each
 * of them on their phone.
 */
interface VersionOne extends Omit<Save, 'version' | 'boxes' | 'nextBox' | 'plates'> {
  version: 1
  orders: { id: string, item: string, price: number, note: number }[]
  nextOrder: number
}

const folder = new URL('saves-v1/', import.meta.url)
const saves = readdirSync(folder).map((file) => {
  const text = readFileSync(new URL(file, folder), 'utf8')
  return { name: file.replace('.json', ''), text, old: JSON.parse(text) as VersionOne }
})

function read(text: string): Save {
  const result = decodeSave(village, text)
  if (!result.ok)
    throw new Error(result.detail)
  return result.value
}

const isSold = (print: Print) => print.for !== undefined && print.for !== 'stall'
const toCome = ({ boxes }: Save) => boxes.reduce((sum, box) => sum + boxPays(box), 0)
/** Everything printed or printing that nobody ordered, and where it is. */
const theRest = (save: Pick<Save, 'shelf' | 'carrying' | 'printers'>) => [save.shelf, save.carrying, printing(save)].map(prints => prints.filter(print => !isSold(print)))

describe('a save from before there were boxes', () => {
  it('is there for every stage an order could be at, up to the most printers there could be', () => {
    // 1. Set up: all of the stored villages
    const olds = saves.map(({ old }) => old)

    // 2. Do one thing: see where their orders are
    const everywhere = olds.flatMap(({ orders, shelf, carrying, printers }) => orders.map(({ id }) =>
      [carrying, shelf, printing({ printers })].findIndex(prints => prints.some(print => print.for === id))))

    // 3. Check: in your hands, on the shelf, on a printer and not started, and 24 printers that stay put
    expect(new Set(everywhere)).toEqual(new Set([0, 1, 2, -1]))
    expect(Math.max(...olds.map(save => ownPrinters(save).length))).toBe(24)
    expect(olds.every(({ version }) => version === 1)).toBe(true)
  })

  it.each(saves)('comes through with the same money to come, and every order at the price it was: $name', ({ text, old }) => {
    // 1. Set up: a village as it was stored
    const stored = text

    // 2. Do one thing: open it
    const now = read(stored)

    // 3. Check: the same pounds, for the same things, in boxes of one plastic and no more than five
    const priced = (things: { item: string, price: number }[]) => things.map(({ item, price }) => `${item} £${price}`).toSorted()
    expect([now.version, now.cash]).toEqual([SAVE_VERSION, old.cash])
    expect(priced(now.boxes.flatMap(({ pieces }) => pieces))).toEqual(priced(old.orders))
    expect(toCome(now)).toBe(old.orders.reduce((sum, { price }) => sum + price, 0))
    expect(now.boxes.every(({ pieces }) => pieces.length > 0 && pieces.length <= 5)).toBe(true)
    expect(new Set(now.boxes.map(({ id }) => id)).size).toBe(now.boxes.length)
    expect(now.boxes.map(({ id }) => id)).not.toContain(`box-${now.nextBox}`)
  })

  it.each(saves)('has every order as far along as it was: $name', ({ text, old }) => {
    // 1. Set up: how many orders were in your hands, ready, printing and not started
    const has = (prints: Print[]) => prints.filter(isSold).length
    const before = { held: has(old.carrying), ready: has(old.shelf), printing: has(printing(old)) }

    // 2. Do one thing: open it
    const now = read(text)

    // 3. Check: as many in parcels you are carrying, as many taped up on the shelf, and the same ones on the printers
    const inBoxesAt = (stage: string) => now.boxes.filter(box => boxStage(now, box) === stage).reduce((sum, { pieces }) => sum + pieces.length, 0)
    expect({ held: inBoxesAt('with-you'), ready: inBoxesAt('ready'), printing: has(printing(now)) }).toEqual(before)
    expect(now.printers.map(({ job }) => job && [job.part, job.plastic, job.left])).toEqual(old.printers.map(({ job }) => job && [job.part, job.plastic, job.left]))
  })

  it.each(saves)('never makes you wait for one thing because of another, or print anything twice: $name', ({ text, old }) => {
    // 1. Set up: a village as it was stored, and what had not been started in it
    const isStarted = (id: string) => [...old.carrying, ...old.shelf, ...printing(old)].some(print => print.for === id)
    const notStarted = old.orders.filter(({ id }) => !isStarted(id)).map(({ item }) => item)

    // 2. Do one thing: open it
    const now = read(text)

    // 3. Check: just those are still to print, in boxes with nothing in them but those, and each box that is ready is one parcel
    const toLay = now.boxes.filter(box => stillToLay(now, box).length > 0)
    const parcels = [...now.carrying, ...now.shelf].filter(isSold).map(print => print.for)
    expect(toLay.flatMap(box => stillToLay(now, box)).toSorted()).toEqual(notStarted.toSorted())
    expect(toLay.filter(box => stillToLay(now, box).length < box.pieces.length)).toEqual([])
    expect(parcels.toSorted()).toEqual(now.boxes.filter(({ pieces }) => pieces.every(({ isDone }) => isDone)).map(({ id }) => id).toSorted())
  })

  it.each(saves)('loses nothing else at all: $name', ({ text, old }) => {
    // 1. Set up: everything in it that has nothing to do with orders. The puzzle of the day was a place kept for something that wasn’t made yet, and nobody had done one
    const { version: _version, daily: _daily, orders: _orders, nextOrder: _nextOrder, shelf, carrying, printers, ...same } = old

    // 2. Do one thing: open it
    const now = read(text)

    // 3. Check: the very same, down to the last spool, and every part, stall copy and printer is where it was
    expect(now).toMatchObject(same)
    expect(theRest(now)).toEqual(theRest({ shelf, carrying, printers }))
    expect(now.printers.map(({ id, kind }) => [id, kind])).toEqual(printers.map(({ id, kind }) => [id, kind]))
    expect(now.plates).toEqual([])
  })

  it.each(saves)('pays every penny of it when you go on playing: $name', { timeout: 60_000 }, ({ text }) => {
    // 1. Set up: the village as it opens now
    const now = read(text)
    const ids = now.boxes.map(({ id }) => id)

    // 2. Do one thing: play on until all of those boxes have gone, and add up what was paid as each went
    let paid = 0
    let last = now
    const count = (save: Save) => {
      paid += last.boxes.filter(({ id }) => ids.includes(id) && !save.boxes.some(box => box.id === id)).reduce((sum, box) => sum + boxPays(box), 0)
      last = save
    }
    const end = play(now, ({ boxes }) => !boxes.some(({ id }) => ids.includes(id)), now.day + 30, undefined, count)
    // The last of them can go overnight.
    count(end)

    // 3. Check: every box was printed, posted and paid for
    expect(end.boxes.filter(({ id }) => ids.includes(id))).toEqual([])
    expect(paid).toBe(toCome(now))
  })

  it('keeps a favour half done, what the sea brought, what you won, and what is on the bench at Much Rattling', () => {
    // 1. Set up: the two villages with all of that in them, as they were stored
    const olds = ['quest-on-the-printer', 'down-the-line'].map(name => saves.find(one => one.name === name)!)

    // 2. Do one thing: open them
    const [letters, tips] = olds.map(({ text }) => read(text)) as [Save, Save]

    // 3. Check: the letters for HELLO still on their printer and still wanted, the lumpy pegs beside them, and Bea’s tips on that bench
    expect(letters.printers[0]!.job).toEqual({ part: 'platform-letters', plastic: 'ASA', skills: ['shape'], left: 95, takes: 95 })
    expect([letters.quests.hello, letters.asked.includes('platform-letters')]).toEqual([{ step: 3, day: 23, answer: 'hello' }, true])
    expect(letters.printers[5]!.job).toEqual({ part: 'shelf-pegs', plastic: 'PLA', for: 'stall', finish: 'beach', isLumpy: true, left: 30, takes: 30 })
    expect(tips.shelf.find(({ bench }) => bench)).toEqual({ part: 'drumstick-tips', plastic: 'TPU', bench: 'much-rattling', skills: ['fit'], mistake: 'too-loose' })
    expect([tips.beach.lumpy, tips.finishes.beach, tips.stock['music-box-key in beach, lumpy']]).toEqual([5, 5, 2])
    expect(Object.keys(tips.finds).length).toBeGreaterThan(8)
  })

  it('can have the lumpy filament it came with on a plate, which there was no such thing as when it was stored', () => {
    // 1. Set up: five prints of Beach, every one of them lumpy, and a printer nobody is using
    const now = read(saves.find(({ name }) => name === 'down-the-line')!.text)
    const save: Save = { ...now, minute: 600, stock: {}, printers: now.printers.map((printer, index) => index === 0 ? { ...printer, job: null } : printer) }

    // 2. Do one thing: fill a plate with things to sell, start it and let it finish
    const plate = withSpareSquares(village, save, { kind: 'small', plastic: 'PLA', finish: 'beach', things: [] })
    const after = passTime(village, startPlate(village, layOut(village, save, [plate]), 'printer-1', 'plate-1'), 200)

    // 3. Check: all of it lumpy, in the box for the stall, and that much less of it left
    const lumpy = Object.entries(after.stock).filter(([name]) => name.endsWith(' in beach, lumpy')).reduce((sum, [, count]) => sum + count, 0)
    expect(lumpy).toBe(plate.things.length)
    expect(lumpy).toBeGreaterThan(1)
    expect([after.finishes.beach, after.beach.lumpy ?? 0]).toEqual([5 - lumpy, 5 - lumpy])
  })

  it('can still open the works, however many small printers are in the shop', { timeout: 60_000 }, () => {
    // 1. Set up: somebody who never bought the ticket, and filled their shop with small printers up to the last space there was
    const now = read(saves.find(({ name }) => name === 'shop-full')!.text)
    const before = ownPrinters(now).map(({ kind }) => kind)

    // 2. Do one thing: play on from there, ticket and all
    const end = play(now, save => save.open.includes('works') && save.place.startsWith('works'), now.day + 60)

    // 3. Check: there was room for the large printer that the way in needs, and nothing had to go to make it
    expect(before).toEqual(Array.from({ length: 7 }, () => 'small'))
    expect(ownPrinters(end).map(({ kind }) => kind)).toContain('large')
    expect(ownPrinters(end).length).toBeGreaterThan(before.length)
    expect(end.place).toMatch(/^works/)
  })

  it('opens the same however many times, and once more as itself when it has been stored again', () => {
    // 1. Set up: every village, opened and stored
    const once = saves.map(({ text }) => read(text))

    // 2. Do one thing: open them again, from the old text and from the new
    const [again, stored] = [saves.map(({ text }) => read(text)), once.map(save => read(JSON.stringify(save)))]

    // 3. Check: no difference at all
    expect(again).toEqual(once)
    expect(stored).toEqual(once)
  })

  it('opens with half of it missing, and lets go of an order for something the game no longer has', () => {
    // 1. Set up: a village with only a day and its orders in it, one of them for a cat flap
    const old = { version: 1, day: 4, orders: [{ id: 'order-1', item: 'cat-flap', price: 5, note: 0 }, { id: 'order-2', item: 'gate-handle', price: 7, note: 3 }] }

    // 2. Do one thing: open it
    const now = read(JSON.stringify(old))

    // 3. Check: the handle in a box, with its own note, and nothing else
    expect(now.boxes).toEqual([{ id: 'box-1', plastic: 'ASA', pieces: [{ item: 'gate-handle', price: 7, isDone: false }], day: 4, note: 3 }])
  })

  it('leaves a print alone when there is no order for it', () => {
    // 1. Set up: something on the shelf that was made for the stall
    const old = { version: 1, orders: [], shelf: [{ part: 'gate-handle', plastic: 'ASA', for: 'stall' }] }

    // 2. Do one thing: bring it up to date
    const { shelf } = UPGRADES[1]!(old)

    // 3. Check: just as it was
    expect(shelf).toEqual(old.shelf)
  })
})
