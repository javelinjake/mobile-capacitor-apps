import { feteGame as game } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { newGame } from '@/game/store'
import { createCushionPainter, planCushion } from '@/world/art/big-days/fete/cushion'
import { paintHooplaStall } from '@/world/art/big-days/fete/on-the-front'
import { wordsWide, writeMiddle } from '@/world/art/kit/letters'
import { picture } from '@/world/art/paint'
import { places } from '@/world/places'
import { standInCanvas } from '../canvas'

vi.mock('@/world/art/kit/letters', async (real) => {
  const letters = await real<typeof import('@/world/art/kit/letters')>()
  return { ...letters, writeMiddle: vi.fn(letters.writeMiddle) }
})

beforeEach(() => {
  standInCanvas()
  vi.mocked(writeMiddle).mockClear()
})
afterEach(() => vi.restoreAllMocks())

const written = () => vi.mocked(writeMiddle).mock.calls.map(([, words]) => words)

describe('what is written at the Fete', () => {
  it('says how big the ring is on the ring, until the tape comes out', () => {
    // 1. Set up: the cushion on a small phone, with somebody who has an eye for it
    const save = { ...newGame(1).save, day: 20 }
    const paint = createCushionPainter(planCushion(160, 112), save, game.cushionFor(save))
    const shown = { says: 250, eye: { from: 200, to: 280 }, isMeasured: false, nearest: null, rosettes: {}, isYours: true } as const
    const looks = [null, 100].map(tape => ({ ...shown, tape }))

    // 2. Do one thing: paint it before the tape, and with the tape out
    const said = looks.map((look) => {
      vi.mocked(writeMiddle).mockClear()
      picture(160, 112, brush => paint(brush, look))
      return written().includes(String(game.RING))
    })

    // 3. Check: there while you are thinking, and out of the way after
    expect(said).toEqual([true, false])
  })

  it('has all of HOOPLA to the right of the street lamp in front of it', () => {
    // 1. Set up: where the lamp is, and where the stall starts
    const lamp = places.street.sprites.find(({ name }) => name === 'lamp-bench')!
    const stall = 14 * 16

    // 2. Do one thing: paint the stall
    paintHooplaStall(false)

    // 3. Check: the first letter is past the lamp, and the last one is still on the cloth
    const [, words, from, , wide] = vi.mocked(writeMiddle).mock.calls.find(([, sign]) => sign === 'HOOPLA')!
    const starts = from + Math.floor((wide - wordsWide(words)) / 2)
    expect(stall + starts).toBeGreaterThan(lamp.x + 8)
    expect(starts + wordsWide(words)).toBeLessThanOrEqual(64)
  })
})
