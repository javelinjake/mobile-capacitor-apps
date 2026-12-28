import type { Save } from '@ld/little-fixing-core'
import type * as Phaser from 'phaser'
import type { Glow } from '@/world/art/light'
import { lightAt, village } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { newGame } from '@/game/store'
import { setStage } from '@/world/stage'
import { standInCanvas } from './canvas'

// Phaser itself will not start without a screen, and all the stage asks of it is a number.
vi.mock('phaser', () => ({ BlendModes: { MULTIPLY: 1 } }))
const painted = vi.hoisted(() => [] as unknown[][])
vi.mock('@/world/art/light', async original => ({ ...await original<object>(), paintLight: (_canvas: unknown, _light: unknown, glows: unknown[]) => void painted.push([...glows]) }))

beforeEach(() => {
  standInCanvas()
  painted.length = 0
})
afterEach(() => void vi.restoreAllMocks())

/** Takes any picture, and does nothing with it. */
function pretendScene() {
  const image: object = new Proxy({}, { get: () => () => image })
  const textures = { addCanvas: () => {}, exists: () => false, get: () => ({ canvas: null, refresh: () => {} }) }
  return { textures, add: { image: () => image } } as unknown as Phaser.Scene
}

describe('the light in a room', () => {
  it('changes when one lamp goes out as another comes on', () => {
    // 1. Set up: the lens room at night, every piece in, with only the lamp somebody left on the floor
    const fitted = Object.fromEntries(village.parts.map(({ id, plastic, pieces = 1 }) => [id, { day: 1, plastic, pieces }]))
    const before: Save = { ...newGame(1).save, minute: 21 * 60 + 30, fitted }
    const stage = setStage(pretendScene(), 'lens-room')
    const night = lightAt(before.minute, 'May')
    stage.light(night, before)
    stage.light(night, before)

    // 2. Do one thing: the light comes back on
    stage.light(night, { ...before, seen: [...before.seen, 'the-light'] })

    // 3. Check: painted once for each, from a different lamp
    const [lamp, lens] = painted as Glow[][]
    expect(painted).toHaveLength(2)
    expect([lamp, lens].map(glows => glows!.length)).toEqual([1, 1])
    expect(lens![0]!.reach.x).toBeGreaterThan(lamp![0]!.reach.x)
  })
})
