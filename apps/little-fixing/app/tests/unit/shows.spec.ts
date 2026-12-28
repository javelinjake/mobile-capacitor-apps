import type { Print, Printer, Save } from '@ld/little-fixing-core'
import type { Showtime } from '@/world/flourish'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { isYoursDone, pickedUp } from '@/game/noticing'
import { newGame } from '@/game/store'
import { brassAt } from '@/world/brass'
import { createFlourish } from '@/world/flourish'
import { HOPS_FOR, lapseAt, PRINTS_FOR } from '@/world/lapse'
import { standInCanvas } from './canvas'

afterEach(() => {
  vi.restoreAllMocks()
})

const start = newGame(1).save
const print = (part: string, where: Partial<Print> = {}): Print => ({ part, plastic: 'ASA', ...where })
const FRAME = 1 / 60
/** Every frame of something, from the moment it begins until this many seconds later. */
const watch = <Look>(seconds: number, look: (since: number) => Look) => Array.from({ length: Math.round(seconds / FRAME) }, (_, frame) => look(frame * FRAME))

describe('picking up a print', () => {
  it('plays it from the bed up in a second and a half, and only ever grows', () => {
    // 1. Set up: a clock that starts as you pick it up
    // 2. Do one thing: watch until it is in your hands
    const looks = watch(2, lapseAt)
    const rows = looks.flatMap(look => look?.does === 'prints' ? [look.rows] : [])

    // 3. Check: a second and a half of it, from one row to all fourteen, and then a hop, and then nothing
    expect(PRINTS_FOR).toBe(1.5)
    expect([rows[0], rows.at(-1)]).toEqual([1, 14])
    expect(rows).toEqual([...rows].sort((one, other) => one - other))
    expect(lapseAt(PRINTS_FOR + HOPS_FOR / 2)?.does).toBe('hops')
    expect(lapseAt(PRINTS_FOR + HOPS_FOR)).toBeNull()
  })

  it('starts from the printer it was made on, or the workbench, or the shelf if the printer has moved on', () => {
    // 1. Set up: the same catch waiting in three places
    const from = (where: Partial<Print>) => {
      const waiting = print('hatch-catch', where)
      const before: Save = { ...start, shelf: [waiting] }
      return pickedUp(before, { ...before, shelf: [], carrying: [print('hatch-catch')] })
    }

    // 2. Do one thing: pick it up from each
    const places = [from({ printer: 'printer-1' }), from({ bench: 'allotments' }), from({})].map(taken => taken?.from)

    // 3. Check: each from where it was
    expect(places).toEqual(['printer-0', 'bench', 'shelf'])
  })

  it('starts from the stand the printer is on, in a bay where they do not stand in a row', () => {
    // 1. Set up: six printers in bay two, and a catch waiting on the last one you bought
    const printers = Array.from({ length: 6 }, (_, index): Printer => ({ id: `printer-${index + 1}`, kind: 'small', job: null }))
    const before: Save = { ...start, place: 'works-2', printers, shelf: [print('hatch-catch', { printer: 'printer-6' })] }

    // 2. Do one thing: pick it up
    const from = pickedUp(before, { ...before, shelf: [], carrying: [print('hatch-catch')] })?.from

    // 3. Check: from the first stand in bay two, and not from an empty one in bay one
    expect(from).toBe('printer-12')
  })

  it('is not for parcels, or for putting something down', () => {
    // 1. Set up: a parcel on the shelf, and a part in your hands
    const parcel: Save = { ...start, shelf: [print('hatch-catch', { for: 'box-1' })] }
    const holding: Save = { ...start, carrying: [print('hatch-catch')] }

    // 2. Do one thing: pick up the parcel, and fit the part
    const shows = [pickedUp(parcel, { ...parcel, shelf: [], carrying: parcel.shelf }), pickedUp(holding, start)]

    // 3. Check: nothing to watch
    expect(shows).toEqual([null, null])
  })
})

describe('a print that has come off', () => {
  it('is news when anything on the plate was for somebody who asked, and not when it was all to sell', () => {
    // 1. Set up: something to sell with a repair on the plate beside it, and the first by itself
    const lying = (one: Print, x: number) => ({ print: one, x, y: 0, block: [2, 2, 1] as [number, number, number] })
    const repair = lying(print('hatch-catch'), 0)
    const toSell = lying(print('radio-knob', { for: 'box-1' }), 2)
    const saves = [[toSell, repair], [toSell]].map((plate): Save => ({ ...start, printers: [{ id: 'printer-1', kind: 'small', job: { ...plate[0]!.print, left: 5, takes: 180, plate } }] }))

    // 2. Do one thing: let each finish
    const isNews = saves.map(before => isYoursDone(before, { ...before, printers: [{ ...before.printers[0]!, job: null }] }))

    // 3. Check: only the first
    expect(isNews).toEqual([true, false])
  })
})

describe('the brass hook', () => {
  it('comes up out of a neat job with sparks round it, stops, and goes', () => {
    // 1. Set up: a part that has just gone in, and could not have come out better
    // 2. Do one thing: watch it
    const looks = watch(3, since => brassAt(since, false))
    const heights = looks.flatMap(look => look?.hook ? [look.hook.up] : [])

    // 3. Check: sparks first, a hook that ends up over the part, and all of it over in under two and a half seconds
    expect(looks.some(look => look && look.sparks.length > 8)).toBe(true)
    expect(Math.max(...heights)).toBeGreaterThan(20)
    expect(brassAt(2.4, false)).toBeNull()
    expect(heights.every(up => up >= 0)).toBe(true)
  })

  it('is only there, and does not move, with "Steady lights" on', () => {
    // 1. Set up: the same, where nothing moves by itself
    // 2. Do one thing: watch it
    const looks = watch(3, since => brassAt(since, true)).filter(look => look !== null)

    // 3. Check: one still picture, the whole time
    expect(new Set(looks.map(look => JSON.stringify(look))).size).toBe(1)
    expect(looks[0]!.sparks).toEqual([])
  })
})

/** The two shows in a room with nothing else in it. Says how many pictures of theirs there are to see after each save. */
function inTheRoom({ isCalm = false, since = 0.5 } = {}) {
  standInCanvas()
  const shown = new Set<object>()
  function image() {
    const one: Record<string, unknown> = {}
    const same = () => one
    for (const does of ['setDepth', 'setOrigin', 'setTexture', 'setPosition', 'setAlpha', 'setCrop'])
      one[does] = same
    one.setVisible = (is: boolean) => {
      is ? shown.add(one) : shown.delete(one)
      return one
    }
    return one
  }
  const scene = { add: { image }, textures: { addCanvas: () => {} } } as unknown as Parameters<typeof createFlourish>[0]
  const flourish = createFlourish(scene, 0, id => id)
  const stage = { id: 'bedroom', middleOf: () => ({ x: 40, y: 40 }), bedOf: () => ({ x: 20, y: 20 }) } as unknown as Showtime['stage']
  return (save: Save, part: string | null = null): number => {
    flourish.draw({ session: { save, fitted: { part, since } } as unknown as Showtime['session'], stage, isCalm, seconds: 1 / 60, you: { x: 0, y: 0 } })
    return shown.size
  }
}

describe('who gets a show', () => {
  const fitted = (part: string, came: Partial<Save['fitted'][string]>): Save => ({ ...start, fitted: { [part]: { day: 1, plastic: 'ASA', pieces: 1, ...came } } })

  it('is a neat job with something in it to be neat at, and not a quick one, or a second one that squeaks', () => {
    // 1. Set up: a neat catch, one that is only fine, one that squeaks on a hook that is brass already, and the garden gate
    const jobs = [
      { part: 'hatch-catch', save: fitted('hatch-catch', { isNeat: true }) },
      { part: 'hatch-catch', save: fitted('hatch-catch', {}) },
      { part: 'hatch-catch', save: fitted('hatch-catch', { isNeat: true, mistake: 'too-tight' }) },
      { part: 'gate-handle', save: fitted('gate-handle', { isNeat: true }) },
    ]

    // 2. Do one thing: look at each, half a second after it went in
    const pictures = jobs.map(({ part, save }) => inTheRoom()(save, part))

    // 3. Check: sparks and a hook for the first, and nothing at all for the others. The gate looks as it always has
    expect(pictures[0]).toBeGreaterThan(8)
    expect(pictures.slice(1)).toEqual([0, 0, 0])
  })

  it('is the same for a side quest and for a village down the line, which have hooks of their own', () => {
    // 1. Set up: a neat catch, a neat stopper for Mags’s bottle and a neat ring for Hilda’s teapot, each a second and a half after it went in
    const neat = ['hatch-catch', 'bottle-stopper', 'teapot-lid-ring'].map(part => ({ part, save: fitted(part, { isNeat: true }) }))

    // 2. Do one thing: count what there is to see, early on when it is sparks, and later when it is the hook
    const [early, later] = [0.2, 1.5].map(since => neat.map(({ part, save }) => inTheRoom({ since })(save, part)))

    // 3. Check: as many sparks for all of them, and then a hook each
    expect(early![0]).toBeGreaterThan(5)
    expect(early).toEqual(neat.map(() => early![0]))
    expect(later).toEqual(neat.map(() => later![0]))
    expect(later![0]).toBeGreaterThan(0)
  })

  it('is any print you pick up, and none with "Steady lights" on', () => {
    // 1. Set up: a catch lying on the printer
    const waiting: Save = { ...start, shelf: [print('hatch-catch', { printer: 'printer-1' })] }
    const holding: Save = { ...waiting, shelf: [], carrying: waiting.shelf }

    // 2. Do one thing: pick it up, with things moving and with them still
    const pictures = [false, true].map((isCalm) => {
      const look = inTheRoom({ isCalm })
      look(waiting)
      return look(holding)
    })

    // 3. Check: the print and the nozzle over it, and then nothing
    expect(pictures).toEqual([2, 0])
  })
})
