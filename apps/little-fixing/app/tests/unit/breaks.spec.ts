import { BREAKS } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ICON_SIZE, outlinedRows } from '@/world/art/icons'
import { broken, FALLS } from '@/world/art/icons/breaks'
import { picture } from '@/world/art/paint'
import { standInCanvas } from './canvas'

beforeEach(standInCanvas)
afterEach(() => void vi.restoreAllMocks())

const kinds = BREAKS.map(({ id }) => id)

describe('the pictures of a break', () => {
  it('are nothing like each other, even with the colours taken away', () => {
    // 1. Set up: the shape of each, with no colour in it
    const shapes = kinds.map(id => outlinedRows(`break-${id}`).join('').replace(/[^.]/g, 'K'))

    // 2. Do one thing: count the pixels that are different between every two of them
    const different = shapes.flatMap((one, index) => shapes.slice(index + 1).map(other => [...one].filter((pixel, at) => pixel !== other[at]).length))

    // 3. Check: at least an eighth of the picture is
    expect(Math.min(...different)).toBeGreaterThan(ICON_SIZE * ICON_SIZE / 8)
  })

  it.each(kinds)('can be made of any thing: one that is %s, whichever end of it went', (how) => {
    // 1. Set up: something longer than it is high, whole
    const whole = picture(30, 10, () => {})

    // 2. Do one thing: break each end of it in turn
    const all = (['left', 'right', 'up', 'down'] as const).map(goes => broken(whole, how, { at: 5, goes }))

    // 3. Check: each is a new picture the same way up, with room all round it for the bit that falls, and the whole one is still whole
    expect(all.map(({ width, height }) => [width, height])).toEqual(Array.from({ length: 4 }, () => [30 + FALLS * 2, 10 + FALLS * 2]))
    expect(all).not.toContain(whole)
    expect([whole.width, whole.height]).toEqual([30, 10])
  })
})
