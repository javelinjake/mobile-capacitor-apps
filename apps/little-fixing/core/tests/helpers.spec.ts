import type { Block, Print, Printer, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { passTime, sleep } from '../src/rules/day'
import { helpers, letThemHelp } from '../src/rules/helpers'
import { find } from '../src/rules/items'
import { hasCracked } from '../src/rules/jobs'
import { fillForMe, layOut } from '../src/rules/plates'
import { village } from '../src/rules/village'
import { boxOf, everywhere, fitted, plenty, printers, saveWith } from './save-with'

const large: Printer = { id: 'large', kind: 'large', job: null }
const working = (save: Save) => save.printers.filter(({ job }) => job).map(({ job }) => job!.for ?? job!.part)
/** Ten in the morning in your shop, with Bex on the till and three idle printers. */
const shop = saveWith({
  day: 9,
  minute: 10 * 60,
  place: 'shop',
  open: everywhere,
  hasTicket: true,
  fitted: fitted('cup-hooks', 'printer-feet'),
  printers: printers(3),
  spools: plenty,
})
/** The same shop with Dev on nights. */
const five = { ...shop, printers: printers(5) }

describe('who joins you', () => {
  it('goes by what you have built, and nobody is hired', () => {
    // 1. Set up: a village where nobody has a reason to come, and then one reason at a time
    const parts = village.parts.map(({ id }) => id).filter(id => id !== 'star-map-pins' && id !== 'belt-roller')
    const garage = saveWith({ place: 'garage' })
    const saves = [
      { ...garage, fitted: fitted(...parts.slice(0, 29)), printers: printers(4) },
      { ...garage, place: 'shop' as const, printers: [...printers(4), { ...large, kind: 'travelling' as const }] },
      { ...garage, place: 'works-1' as const, printers: [...printers(4), large] },
      { ...garage, fitted: fitted(...parts.slice(0, 30)) },
      { ...garage, fitted: fitted('belt-roller') },
      { ...garage, fitted: fitted('star-map-pins') },
    ]

    // 2. Do one thing: see who has come
    const joined = saves.map(save => helpers(village, save))

    // 3. Check: Bex with the shop, Dev with five printers that stay put, Marta at thirty parts, Tomasz and Wren for theirs
    expect(joined).toEqual([[], ['Bex'], ['Bex', 'Dev'], ['Marta'], ['Tomasz'], ['Wren']])
  })
})

/** This many boxes of the same things, laid out one after another with “Fill it for me”. */
function laidOut(save: Save, count: number, ...things: string[]): Save {
  const boxes = Array.from({ length: count }, (_, index) => boxOf(`box-${index + 1}`, things))
  return boxes.reduce((after, box) => layOut(village, after, fillForMe(village, after, box, 'small')), { ...save, boxes })
}

describe('the day shift', () => {
  it('starts the plates you laid out, in the order you laid them', () => {
    // 1. Set up: three idle printers, and five plates in the queue
    const save = laidOut(shop, 5, 'cup-hooks', 'cup-hooks')

    // 2. Do one thing: let a minute go by
    const after = passTime(village, save, 1)

    // 3. Check: the first three are printing and the other two are waiting their turn
    expect(working(after)).toEqual(['box-1', 'box-2', 'box-3'])
    expect(after.plates.map(({ id }) => id)).toEqual(['plate-4', 'plate-5'])
    expect(after.spools.PLA).toBe(plenty.PLA - 6)
  })

  it('takes a finished plate off and puts the next one on', () => {
    // 1. Set up: one printer, and two plates of three hours each
    const save = laidOut({ ...shop, printers: printers(1) }, 2, 'cup-hooks', 'cup-hooks')

    // 2. Do one thing: let four hours go by
    const after = passTime(village, save, 240)

    // 3. Check: the first box is on the shelf, and the second has been printing for an hour
    expect(after.shelf.map(print => print.for)).toEqual(['box-1'])
    expect(after.printers[0]!.job).toMatchObject({ for: 'box-2', left: 120 })
  })

  it('never chooses anything: what you have not laid out stays as it is', () => {
    // 1. Set up: a box nobody has laid out, a repair that only wants printing, and a stall with nothing for it
    const save = { ...five, fitted: fitted('cup-hooks', 'printer-feet', 'stall-pegs'), boxes: [boxOf('box-1', ['cup-hooks', 'dragon-eggs'])], asked: ['steam-tap-knob'], measured: ['steam-tap-knob'] }

    // 2. Do one thing: leave them to it, for a whole day and a night
    const later = passTime(village, save, 12 * 60)
    const morning = sleep(village, later)

    // 3. Check: every printer is idle, and not a print of plastic has gone
    expect([later, morning].map(working)).toEqual([[], []])
    expect(morning.spools).toEqual(save.spools)
    expect(letThemHelp(village, save)).toBe(save)
  })

  it('leaves the last idle large printer while a big job is waiting for it', () => {
    // 1. Set up: a large and two small, three plates, and Olwen waiting for the dodgem corner. And the same once it is printed
    const save = laidOut({ ...shop, printers: [large, ...printers(2)], asked: ['dodgem-corner'] }, 3, 'cup-hooks', 'cup-hooks')
    const printed: Save = { ...save, shelf: [{ part: 'dodgem-corner', plastic: 'TPU' }] }

    // 2. Do one thing: let a minute go by, before it is printed and after
    const after = [save, printed].map(each => passTime(village, each, 1))

    // 3. Check: the large one is left alone until the corner is made
    expect(after.map(({ printers: [first] }) => first!.job?.for)).toEqual([undefined, 'box-3'])
  })

  it('moves on to the next plate when there is no plastic for the first', () => {
    // 1. Set up: hooks in PLA with none left, in front of pots in ASA
    const boxes = [boxOf('box-1', ['cup-hooks', 'cup-hooks']), boxOf('box-2', ['plant-pots', 'plant-pots'])]
    const save = boxes.reduce((after, box) => layOut(village, after, fillForMe(village, after, box, 'small')), { ...shop, boxes, spools: { ...plenty, PLA: 1 } })

    // 2. Do one thing: let a minute go by
    const after = passTime(village, save, 1)

    // 3. Check: the pots are printing, and the hooks are still first in the queue
    expect([working(after), after.plates.map(({ plastic }) => plastic)]).toEqual([['box-2'], ['PLA']])
  })

  it('leaves you a repair that has something to settle at the bench, and starts it once you have', () => {
    // 1. Set up: a letterbox flap on a plate, which is particular about its first layer, and a box behind it
    const asked = { ...shop, asked: ['letterbox-flap'], measured: ['letterbox-flap'] }
    const flap = { kind: 'small' as const, plastic: 'PLA' as const, things: [{ item: 'letterbox-flap', x: 0, y: 0, block: [3, 2, 1] as Block }] }
    const save = layOut(village, laidOut(asked, 1, 'cup-hooks', 'cup-hooks'), [flap])
    const flapFirst = { ...save, plates: save.plates.toReversed() }

    // 2. Do one thing: let a minute go by, before the first layer is down and after
    const after = [flapFirst, { ...flapFirst, settled: { 'letterbox-flap': { layer: 'neat' as const } } }].map(each => passTime(village, each, 1))

    // 3. Check: only the box is printing the first time, and both the second, with the flap as neat as you made it
    expect(after.map(working)).toEqual([['box-1'], ['letterbox-flap', 'box-1']])
    expect(after[0]!.plates).toHaveLength(1)
    expect(after[1]!.printers[0]!.job!.isNeat).toBe(true)
  })

  it('ends at ten, when Bex goes home and Dev carries on', () => {
    // 1. Set up: a minute to ten, with nothing started, in a shop with three printers and in a works with five
    const late = [shop, five].map(save => laidOut({ ...save, minute: 22 * 60 }, 1, 'cup-hooks', 'cup-hooks'))

    // 2. Do one thing: let a minute go by
    const after = late.map(save => passTime(village, save, 1))

    // 3. Check: nobody is there to start it, and then Dev is
    expect(after.map(working)).toEqual([[], ['box-1']])
  })
})

describe('the night shift', () => {
  it('starts the next plates all night as the printers finish', () => {
    // 1. Set up: bedtime, with five boxes of two plates each, and five printers. And the same with four, which is too few for Dev
    const pots = ['plant-pots', 'plant-pots', 'plant-pots', 'plant-pots', 'plant-pots']
    const save = laidOut({ ...five, minute: 23 * 60 }, 5, ...pots)
    const nobody = laidOut({ ...five, printers: printers(4), minute: 23 * 60 }, 5, ...pots)

    // 2. Do one thing: sleep
    const [morning, without] = [save, nobody].map(each => sleep(village, each))

    // 3. Check: the first plates are done by five and the rest are on. Without Dev, nothing went on before Bex came in
    expect(save.plates).toHaveLength(10)
    expect(morning!.printers.map(({ job }) => job!.left)).toEqual([240, 240, 240, 240, 240])
    expect(morning!.plates).toEqual([])
    expect(without!.printers.map(({ job }) => job!.left)).toEqual([360, 360, 360, 360])
  })

  it('has to be quiet too, until the printers have soft feet', () => {
    // 1. Set up: ten at night with a plate waiting, and no feet on the printers
    const save = laidOut({ ...five, minute: 22 * 60, fitted: fitted('cup-hooks') }, 1, 'cup-hooks', 'cup-hooks')

    // 2. Do one thing: let the night go by, as far as nobody can stay up
    const after = passTime(village, save, 150)

    // 3. Check: nothing started
    expect(working(after)).toEqual([])
  })
})

describe('your delivery rider', () => {
  const egg: Print = { part: 'dragon-eggs', plastic: 'PLA', for: 'box-2' }
  const withBelt = saveWith({ day: 9, open: everywhere, fitted: fitted('belt-roller'), boxes: [boxOf('box-1', ['cup-hooks']), boxOf('box-2', ['dragon-eggs', 'egg-cups'])], nextBox: 3, shelf: [egg, { part: 'gate-handle', plastic: 'ASA' }] })

  it('takes finished boxes to Pat, and you are paid without going', () => {
    // 1. Set up: a box finished in the middle of the day, with the belt running
    const save = { ...withBelt, minute: 12 * 60 }

    // 2. Do one thing: let a minute go by
    const after = passTime(village, save, 1)

    // 3. Check: paid, crossed out, and only the part for a job is still on the shelf
    expect([after.cash, after.boxes.map(({ id }) => id), after.shelf.map(({ part }) => part)]).toEqual([22 + 31, ['box-1'], ['gate-handle']])
  })

  it('takes the night’s boxes in the morning, so they are on the new day’s page', () => {
    // 1. Set up: a box that finished after he went home
    const save = { ...withBelt, minute: 23 * 60 }

    // 2. Do one thing: let the evening go on, and then sleep
    const later = passTime(village, save, 30)
    const morning = sleep(village, later)

    // 3. Check: nothing at half past eleven, and one parcel posted by the time you are up
    expect(later.today).toEqual([])
    expect(morning.today).toEqual([{ what: 'posted', count: 1, money: 31 }])
  })
})

describe('your apprentice', () => {
  const knob: Print = { part: 'radio-knob', plastic: 'ASA' }
  /** Len's knob was PLA and has cracked, and there is a new one on the shelf. */
  const cracked = saveWith({
    day: 30,
    open: everywhere,
    fitted: { ...fitted('star-map-pins'), 'radio-knob': { day: 20, plastic: 'PLA', pieces: 1 } },
    asked: ['radio-knob'],
    measured: ['radio-knob'],
    shelf: [knob],
  })

  it('fits a new one of anything that has cracked', () => {
    // 1. Set up: a new knob finished, and Len waiting
    const save = cracked

    // 2. Do one thing: let a minute go by
    const after = passTime(village, save, 1)

    // 3. Check: it is in, under the day it was first mended, and it pays nothing, the same as if you had done it
    expect([after.fitted['radio-knob'], after.asked, after.shelf]).toEqual([{ ...cracked.fitted['radio-knob'], plastic: 'ASA', isNeat: true }, [], []])
    expect(after.cash).toBe(22)
  })

  it('leaves you the first of everything, and anything somebody wants another of', () => {
    // 1. Set up: a knob nobody has had before, and one for somebody whose first is as good as new
    const first = { ...cracked, fitted: fitted('star-map-pins') }
    const another = { ...cracked, fitted: fitted('star-map-pins', 'radio-knob') }

    // 2. Do one thing: let a minute go by
    const after = [first, another].map(save => passTime(village, save, 1))

    // 3. Check: both are still on the shelf, for you to take
    expect(after.map(({ shelf }) => shelf)).toEqual([[knob], [knob]])
  })

  it('leaves alone a copy somebody has ordered, and one out on a workbench', () => {
    // 1. Set up: Len is waiting, and the only knobs are for a box and at the harbour
    const saves = [{ ...knob, for: 'box-1' }, { ...knob, bench: 'harbour' as const }].map(print => ({ ...cracked, shelf: [print] }))

    // 2. Do one thing: let a minute go by
    const after = saves.map(save => passTime(village, save, 1))

    // 3. Check: Len is still waiting, both times
    expect(after.map(({ asked, shelf }) => [asked.length, shelf.length])).toEqual([[1, 1], [1, 1]])
  })

  it('leaves alone anything down the line, which is an hour on the railcar she never took', () => {
    // 1. Set up: Bea’s drum foot has cracked in Much Rattling, and there is a new one on your shelf at home
    const drum = { part: 'drum-foot', plastic: find(village, 'drum-foot').plastic }
    const save = { ...cracked, asked: ['drum-foot'], fitted: { ...fitted('star-map-pins', 'drum-foot'), 'drum-foot': { day: 1, plastic: 'PLA' as const, pieces: 1 } }, shelf: [drum] }

    // 2. Do one thing: let a minute go by
    const after = passTime(village, save, 1)

    // 3. Check: it is still on the shelf, and still yours to take
    expect(hasCracked(village, save, 'drum-foot')).toBe(true)
    expect([after.asked, after.shelf]).toEqual([['drum-foot'], [drum]])
  })

  it('does not race you to it when you have one in your hands', () => {
    // 1. Set up: you are carrying one knob to Len, and there is a second on the shelf
    const save = { ...cracked, carrying: [knob] }

    // 2. Do one thing: let a minute go by
    const after = passTime(village, save, 1)

    // 3. Check: Len is still waiting for yours
    expect([after.asked, after.carrying]).toEqual([['radio-knob'], [knob]])
  })
})

describe('everybody together', () => {
  it('leaves the save alone when there is nothing to do', () => {
    // 1. Set up: everybody there, and nothing to print, pack or fit
    const save = { ...five, fitted: fitted('printer-feet', 'belt-roller', 'star-map-pins') }

    // 2. Do one thing: ask them to help
    const after = letThemHelp(village, save)

    // 3. Check: the very same save, so nothing redraws
    expect(after).toBe(save)
  })
})
