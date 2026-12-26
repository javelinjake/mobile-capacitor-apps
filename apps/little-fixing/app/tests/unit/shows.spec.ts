import type { Print, Save } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { pickedUp } from '@/game/noticing'
import { newGame } from '@/game/store'
import { brassAt } from '@/world/brass'
import { HOPS_FOR, lapseAt, PRINTS_FOR } from '@/world/lapse'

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

  it('is not for parcels, or for putting something down', () => {
    // 1. Set up: a parcel on the shelf, and a part in your hands
    const parcel: Save = { ...start, shelf: [print('hatch-catch', { for: 'order-1' })] }
    const holding: Save = { ...start, carrying: [print('hatch-catch')] }

    // 2. Do one thing: pick up the parcel, and fit the part
    const shows = [pickedUp(parcel, { ...parcel, shelf: [], carrying: parcel.shelf }), pickedUp(holding, start)]

    // 3. Check: nothing to watch
    expect(shows).toEqual([null, null])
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
