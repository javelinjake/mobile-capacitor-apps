import { apart, kerbWords } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { maskOf } from '@/features/apart/mask'
import { createMatPainter } from '@/features/apart/paint-mat'
import { filledBy, fitMat, SHEET, sizesOf } from '@/features/apart/plan'
import { heldWords } from '@/features/apart/words'
import { BITS } from '@/world/art/apart'
import { paintedCanvas } from './painted'

/** What you see is what is so: whatever looks as though it is lying on something is what keeps it there, and nothing else is. */

beforeEach(paintedCanvas)
afterEach(() => void vi.restoreAllMocks())

const things = apart.THINGS.map(thing => [thing.id, thing] as const)
/** So few pixels that nobody could say whether one is on the other. */
const HARDLY = 3

/** Every way it can look, whatever order you go at it. */
function everyWay(thing: apart.Thing): apart.Pulls[] {
  const seen = new Map<string, apart.Pulls>()
  const waiting: apart.Pulls[] = [[]]
  while (waiting.length > 0) {
    const pulls = waiting.pop()!
    const key = [...pulls].sort().join()
    if (seen.has(key))
      continue
    seen.set(key, pulls)
    waiting.push(...apart.stillOn(thing, pulls).filter(({ id }) => apart.isFree(thing, pulls, id)).map(({ id }) => apart.pull(thing, pulls, id)))
  }
  return [...seen.values()]
}

describe.each(things)('%s, as it is drawn', (id, thing) => {
  /** How many pixels of one there are over the other. Asked again and again, so it is only ever counted once. */
  function counter() {
    const masks = new Map(thing.pieces.map(piece => [piece.id, maskOf(BITS[id]!.pieces[piece.id]!(piece.at[2], piece.at[3]))!]))
    const counted = new Map<string, number>()
    return (upper: apart.Piece, lower: apart.Piece, pulls: apart.Pulls): number => {
      const [[x, y, wide, high], [left, top]] = [apart.whereItIs(upper, pulls), apart.whereItIs(lower, pulls)]
      const key = [upper.id, x, y, lower.id, left, top].join()
      if (!counted.has(key)) {
        let count = 0
        for (let down = 0; down < high; down++) {
          for (let across = 0; across < wide; across++)
            count += masks.get(upper.id)!(across, down) && masks.get(lower.id)!(x + across - left, y + down - top) ? 1 : 0
        }
        counted.set(key, count)
      }
      return counted.get(key)!
    }
  }

  it('has nothing come off from under something you can see is on it', () => {
    // 1. Set up: every way it can look, and what is on top of what in the picture
    const ways = everyWay(thing)
    const over = counter()

    // 2. Do one thing: look at everything that would come off now
    const wrong = ways.flatMap((pulls) => {
      const on = apart.stillOn(thing, pulls)
      return on.flatMap((piece, index) => apart.isFree(thing, pulls, piece.id) ? on.slice(0, index).filter(upper => over(upper, piece, pulls) > 0).map(upper => `${piece.id} from under ${upper.id}`) : [])
    })

    // 3. Check: nothing is lying on any of it
    expect([...new Set(wrong)]).toEqual([])
  })

  it('never says that something is still on it when you can see that it is not', () => {
    // 1. Set up: every way it can look, and what is on top of what in the picture
    const ways = everyWay(thing)
    const over = counter()

    // 2. Do one thing: pull at everything in sight that is held, and hear what is on it
    const wrong = ways.flatMap(pulls => apart.inSight(thing, pulls).filter(({ id: piece }) => !apart.isFree(thing, pulls, piece)).flatMap((piece) => {
      const says = heldWords(thing, pulls, piece.id)
      return apart.stillOn(thing, pulls).filter(({ name }) => says === kerbWords.creaks([name], [])).filter(upper => over(upper, piece, pulls) < HARDLY).map(upper => `${upper.id} on ${piece.id}`)
    }))

    // 3. Check: whatever it says is on it, is
    expect([...new Set(wrong)]).toEqual([])
  })
})

describe('the bit that failed', () => {
  it('says that it comes out last, and never that something is on it when nothing is', () => {
    // 1. Set up: a toaster with only its crumb tray left on, which is nowhere near the lever
    const toaster = apart.thingCalled('toaster')!
    const pulls = ['sticker', 'screw-left', 'screw-right', 'cover', 'toast']

    // 2. Do one thing: pull at the lever
    const says = heldWords(toaster, pulls, apart.FAILED)

    // 3. Check: what it is, and what to go for
    expect(says).toBe('That’s the bit that failed. It comes out last. Start with the crumb tray.')
  })
})

describe('something to go for', () => {
  it.each(things)('is always named when you pull at the bit in the middle too soon: %s', (_id, thing) => {
    // 1. Set up: every way it can look while there is anything left to come off, and the names of what is free
    const ways = everyWay(thing).filter(pulls => !apart.isInBits(thing, pulls))

    // 2. Do one thing: pull at the bit that failed in each of them
    const wrong = ways.filter((pulls) => {
      const free = apart.stillOn(thing, pulls).filter(({ id }) => apart.isFree(thing, pulls, id)).map(({ name }) => kerbWords.notYetOut(name))
      return !free.includes(heldWords(thing, pulls, apart.FAILED))
    })

    // 3. Check: it is always told to start with something that will come
    expect(wrong).toEqual([])
  })
})

describe('a finger on the mat', () => {
  it('gets the bit it can see, though there is only a toe of it sticking out', () => {
    // 1. Set up: the bath toy, whole, with a small sock under the water and the top of it showing
    const whale = apart.thingCalled('bath-toy')!
    const art = BITS['bath-toy']!
    const { plan } = fitMat(sizesOf(whale, art), filledBy(whale, art.base(SHEET.width, SHEET.height)), 304, 340, 2)
    const painter = createMatPainter(whale, art, plan)
    const sock = whale.pieces.find(({ id }) => id === 'sock')!

    // 2. Do one thing: touch the top corner of the sock
    const touched = painter.touched([], plan.thing.x + (sock.at[0] + 3) * plan.large, plan.thing.y + (sock.at[1] + 2) * plan.large, 0)

    // 3. Check: the sock, and not the whale behind it
    expect(touched).toBe('sock')
  })
})
