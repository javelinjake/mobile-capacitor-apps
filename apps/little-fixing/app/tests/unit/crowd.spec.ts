import type * as Phaser from 'phaser'
import type { Actor } from '@/game/cast'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createCrowd, isBlinking, tileUnder } from '@/world/crowd'
import { standInCanvas } from './canvas'

// The real stage brings Phaser with it, which will not start without a screen.
vi.mock('@/world/stage', () => ({ OVER: { bubble: 1 } }))

beforeEach(standInCanvas)
afterEach(() => void vi.restoreAllMocks())

/** A stage with nothing on it but pictures, which remembers the last one each of them was given, and where it was put. */
function pretendStage() {
  const shown: string[] = []
  const put: { x: number, y: number, depth: number }[] = []
  const image = (texture: string) => {
    const place = shown.push(texture) - 1
    put.push({ x: 0, y: 0, depth: 0 })
    const picture = new Proxy({}, {
      get: (_, name) => (...given: unknown[]) => {
        if (name === 'setTexture')
          shown[place] = String(given[0])
        if (name === 'setPosition')
          Object.assign(put[place]!, { x: given[0], y: given[1] })
        if (name === 'setDepth')
          put[place]!.depth = Number(given[0])
        return picture
      },
    })
    return picture
  }
  const scene = { textures: { addCanvas: () => {} }, add: { image: (_x: number, _y: number, texture: string) => image(texture) } }
  return { scene: scene as unknown as Phaser.Scene, looks: () => shown.filter(name => /-(?:stand|blink)$/.test(name)), put }
}

const tile = { x: 3, y: 3 }
const pat: Actor = { who: 'Pat', from: tile, at: tile, along: 1, steps: 0, facing: 'down', settles: 'down', path: [], isLeaving: false }

/** One moment of the village: Pat standing in it, and you with your eyes shut. */
function moment(now: number, isCalm: boolean) {
  const { scene, looks } = pretendStage()
  const crowd = createCrowd(scene)
  crowd.draw([pat], { now, stretch: 1, isCalm, wants: [], faces: () => null, seatAt: () => 0 })
  crowd.stand('you', 'down', 'blink', { x: 8, y: 16 }, 1)
  return looks()
}

describe('people standing about', () => {
  it('blink now and then, and keep their eyes open with Steady lights on, and so do you', () => {
    // 1. Set up: the moment Pat blinks, which is the first one in the room to
    const now = 2.45
    const isPatsBlink = isBlinking(now, 1.7)

    // 2. Do one thing: draw that moment, with things moving and with things keeping still
    const [moving, still] = [moment(now, false), moment(now, true)]

    // 3. Check: both pairs of eyes shut, and then neither
    expect(isPatsBlink).toBe(true)
    expect(moving).toEqual(['Pat-down-blink', 'you-down-blink'])
    expect(still).toEqual(['Pat-down-stand', 'you-down-stand'])
  })
})

/** Ten art pixels up on this tile, and on the floor anywhere else. */
const seatAt = ({ x, y }: typeof tile) => x === tile.x && y === tile.y ? 10 : 0

/** Pat's picture, shadow and bubble, with somebody or nobody else's chair under them. */
function patOn(seats: typeof seatAt, along = 1) {
  const { scene, put } = pretendStage()
  createCrowd(scene).draw([{ ...pat, from: along < 1 ? { x: 2, y: 3 } : tile, along }], { now: 0, stretch: 1, isCalm: true, wants: ['Pat'], faces: () => null, seatAt: seats })
  return put
}

describe('somebody sitting behind a table', () => {
  it('is drawn higher, with their shadow and their bubble, and is behind the same things as before', () => {
    // 1. Set up: Pat on the floor, with something to tell you
    const standing = patOn(() => 0)

    // 2. Do one thing: put a chair under them
    const sitting = patOn(seatAt)

    // 3. Check: all three are ten higher, and no nearer and no farther away
    expect(standing).toHaveLength(3)
    expect(sitting).toEqual(standing.map(({ x, y, depth }) => ({ x, y: y - 10, depth })))
  })

  it('goes up as they arrive, not all at once', () => {
    // 1. Set up: how high they are on the floor beside it
    const [floor] = patOn(() => 0)

    // 2. Do one thing: draw them half way on to it
    const [half] = patOn(seatAt, 0.5)

    // 3. Check: half way up
    expect(floor!.y - half!.y).toBe(5)
  })

  it('is who you mean when you tap the top of their hair', () => {
    // 1. Set up: the tile above the one Pat's head is on, which is where their hair is now
    const hair = { x: 3 * 16 + 8, y: 2 * 16 - 4 }

    // 2. Do one thing: tap it with Pat there, with nobody there, and with Pat on the floor
    const tapped = [tileUnder(hair, [pat], seatAt), tileUnder(hair, [], seatAt), tileUnder(hair, [pat], () => 0)]

    // 3. Check: Pat, and otherwise the tile you touched
    expect(tapped).toEqual([tile, { x: 3, y: 1 }, { x: 3, y: 1 }])
  })
})
