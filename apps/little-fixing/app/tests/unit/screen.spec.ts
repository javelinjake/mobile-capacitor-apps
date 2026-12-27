import type { Screen } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { canLockWayUp, layoutFor, LEAST_SCALE, PAD, PAIR } from '@/lib/layout'
import { DEFAULTS, readPrefs, scaleOf, tapsGround, toSolid, WALKS } from '@/lib/prefs'
import { cameraAt, glance, liftFor, lookingFrom, slide } from '@/world/camera'

const NONE = { top: 0, bottom: 0, left: 0, right: 0 }
const upright: Record<string, Screen> = {
  'a small old iPhone': { width: 320, height: 568, density: 2, safe: NONE },
  'an iPhone': { width: 390, height: 844, density: 3, safe: { ...NONE, top: 47, bottom: 34 } },
  'an Android phone': { width: 412, height: 915, density: 2.625, safe: { ...NONE, top: 24, bottom: 24 } },
  'a tablet': { width: 834, height: 1194, density: 2, safe: { ...NONE, top: 24, bottom: 20 } },
}
const sideways: Record<string, Screen> = {
  'a small old iPhone': { width: 568, height: 320, density: 2, safe: NONE },
  'an iPhone': { width: 844, height: 390, density: 3, safe: { top: 0, bottom: 21, left: 47, right: 47 } },
  'an Android phone': { width: 915, height: 412, density: 2.625, safe: { ...NONE, left: 32 } },
}
const isWhole = (points: number, density: number) => Math.abs(points * density - Math.round(points * density)) < 1e-6

describe('laying out the screen', () => {
  it.each(Object.entries(upright))('starts the village on a whole pixel, inside the handheld, on %s', (_, screen) => {
    // 1. Set up: this phone, held upright

    // 2. Do one thing: lay it out
    const { village, frame, view } = layoutFor(screen)

    // 3. Check: every art pixel is the same square, and the frame is on the screen
    expect([village.left, village.top, view.scale].every(points => isWhole(points, screen.density))).toBe(true)
    expect(frame.left).toBeGreaterThanOrEqual(0)
    expect(frame.left + frame.width).toBeLessThanOrEqual(screen.width)
    expect(frame.top).toBeGreaterThanOrEqual(screen.safe.top)
  })

  it.each(Object.entries(upright))('fits the arrows and A and B side by side on %s', (_, screen) => {
    // 1. Set up: this phone, held upright

    // 2. Do one thing: lay it out
    const { edge, fit } = layoutFor(screen)

    // 3. Check: they fit between the edges, and an arrow is never under 44 points
    expect(edge.left + (PAD + PAIR) * fit + edge.right).toBeLessThanOrEqual(screen.width)
    expect(fit).toBeGreaterThanOrEqual(LEAST_SCALE)
  })

  it.each(Object.entries(sideways))('fills %s from edge to edge when it is sideways', (_, screen) => {
    // 1. Set up: this phone, on its side

    // 2. Do one thing: lay it out
    const { village, edge } = layoutFor(screen)

    // 3. Check: no gap down any side, and the buttons keep clear of the camera
    expect(village.width).toBeGreaterThanOrEqual(screen.width)
    expect(village.height).toBeGreaterThanOrEqual(screen.height)
    expect(edge.left).toBeGreaterThanOrEqual(screen.safe.left)
  })
})

describe('half of a split screen', () => {
  it.each([
    [360, 386, 28],
    [412, 457, 24],
  ])('has the buttons side by side and the words above them at %s by %s', (width, height, top) => {
    // 1. Set up: the top half of an Android phone
    const screen: Screen = { width, height, density: 3, safe: { ...NONE, top } }

    // 2. Do one thing: lay it out
    const { edge, fit, low } = layoutFor(screen)

    // 3. Check: both sets fit, no arrow is under 44 points, and the words clear the top of the buttons
    expect(edge.left + (PAD + PAIR) * fit + edge.right).toBeLessThanOrEqual(width)
    expect(fit).toBeGreaterThanOrEqual(LEAST_SCALE)
    expect(low).toBeGreaterThanOrEqual(edge.bottom + PAD)
  })
})

describe('which way up', () => {
  it('can be held on a phone and not on a tablet, whichever way each is turned', () => {
    // 1. Set up: a phone, a small tablet, and both on their sides
    const screens = [[412, 915], [915, 412], [744, 1133], [1133, 744]] as const

    // 2. Do one thing: ask about each
    const can = screens.map(([width, height]) => canLockWayUp({ width, height }))

    // 3. Check
    expect(can).toEqual([true, true, false, false])
  })
})

describe('the camera', () => {
  const map = { x: 0, y: 0, width: 400, height: 300 }

  it('keeps you in the middle, and stops at the edge of the map', () => {
    // 1. Set up: a map bigger than the screen
    const view = { width: 180, height: 170 }

    // 2. Do one thing: look at you in the middle of it, and then in its corner
    const looked = [cameraAt(map, view, { x: 200, y: 150 }), cameraAt(map, view, { x: 399, y: 299 })]

    // 3. Check: centred, then stopped with nothing past the edge
    expect(looked).toEqual([{ x: 110, y: 65 }, { x: 220, y: 130 }])
  })

  it('puts a map smaller than the screen in the middle of it', () => {
    // 1. Set up: a screen wider than the map
    const view = { width: 500, height: 170 }

    // 2. Do one thing: look at you anywhere on it
    const { x } = cameraAt(map, view, { x: 20, y: 150 })

    // 3. Check: 50 empty either side
    expect(x).toBe(-50)
  })
})

describe('sliding out from under a page', () => {
  it('takes the same time on a slow phone and a fast one, and gets all the way', () => {
    // 1. Set up: a tenth of a second, cut into two frames and into twelve
    const slide100 = (frames: number, seconds: number) => Array.from({ length: frames }).reduce<number>(at => slide(at, 100, seconds / frames), 0)

    // 2. Do one thing: slide 100 across in each, and then for a whole second
    const [slow, fast] = [slide100(2, 0.1), slide100(12, 0.1)]
    const after = slide100(60, 1)

    // 3. Check: level part of the way, and there in the end
    expect(slow).toBeCloseTo(fast, 5)
    expect([slow > 50, slow < 90, after]).toEqual([true, true, 100])
  })

  it('is there at once when the phone asks for less movement', () => {
    // 1. Set up: a page has just opened

    // 2. Do one thing: slide with no time to take
    const at = slide(0, 100, Number.POSITIVE_INFINITY)

    // 3. Check: all the way in one frame
    expect(at).toBe(100)
  })
})

describe('what you chose on the Controls page', () => {
  it('comes back as you left it, each way up with its own', () => {
    // 1. Set up: a joystick sideways, arrows upright
    const chosen = { ...DEFAULTS, sideways: { walk: 'joystick', size: 'large' }, isSwapped: true, solid: 45 }

    // 2. Do one thing: store it and read it back
    const read = readPrefs(JSON.stringify(chosen))

    // 3. Check: the same
    expect(read).toEqual(chosen)
  })

  it.each([
    ['nothing', null],
    ['something broken', '{"upright":'],
    ['a list', '[]'],
    ['values from another version', '{"upright":{"walk":"wings","size":9},"solid":"very","wayUp":"diagonal"}'],
  ])('falls back to the defaults when the phone has stored %s', (_, stored) => {
    // 1. Set up: what was stored

    // 2. Do one thing: read it
    const read = readPrefs(stored)

    // 3. Check: a game you can play
    expect(read).toEqual(DEFAULTS)
  })

  it('keeps the see-through buttons between 25% and 100%, in fives', () => {
    // 1. Set up: values off the end of the slider and between two steps
    const values = [0, 25, 62, 63, 100, 300]

    // 2. Do one thing: round them
    const rounded = values.map(toSolid)

    // 3. Check: never invisible, never past solid
    expect(rounded).toEqual([25, 25, 60, 65, 100, 100])
  })

  it('taps the ground to walk until you say not to, and only ever stops where there is another way', () => {
    // 1. Set up: a phone from before there was a switch, and one with it off
    const older = readPrefs('{"solid":60}')
    const off = readPrefs('{"tapsToWalk":false}')

    // 2. Do one thing: ask both, sideways, for each way of walking, and upright
    const sideways = WALKS.map(walk => [walk, ...[older, off].map(prefs => tapsGround({ ...prefs, sideways: { ...prefs.sideways, walk } }, 'sideways'))])

    // 3. Check: on for the older one, off for the other, but never for "Just tap" and never upright
    expect(sideways).toEqual([['arrows', true, false], ['joystick', true, false], ['follow', true, false], ['tap', true, true]])
    expect(tapsGround(off, 'upright')).toBe(true)
  })

  it('makes large larger sideways, where there is room for it', () => {
    // 1. Set up: the three sizes
    const sizes = ['small', 'medium', 'large'] as const

    // 2. Do one thing: ask how big each is, both ways up
    const scales = [sizes.map(size => scaleOf(size, 'upright')), sizes.map(size => scaleOf(size, 'sideways'))]

    // 3. Check
    expect(scales).toEqual([[0.85, 1, 1.08], [0.85, 1, 1.15]])
  })
})

describe('somebody talking low down in a small room', () => {
  it('is lifted clear of their own words, and nobody else is moved', () => {
    // 1. Set up: a picture 170 high with the bottom 65 behind the words, and feet high up, just clear, low down, and at the very bottom
    const feet = [40, 100, 140, 170]

    // 2. Do one thing: ask how far the picture has to go up for each
    const lifts = feet.map(at => liftFor(at, 170, 65))

    // 3. Check: not at all, not at all, just enough, and never by more than the words take
    expect(lifts).toEqual([0, 0, 40, 65])
  })

  it('stays in the picture themselves, when it is you who is low down', () => {
    // 1. Set up: a short picture, 135 high with 65 behind the words, and you at the bottom of it
    const you = 130
    const heads = [80, 34, 0, -8]

    // 2. Do one thing: ask how far it goes up when whoever is talking starts this far down it
    const lifts = heads.map(head => liftFor(you, 135, 65, head))

    // 3. Check: all the way for somebody beside you, only as far as their head for anybody higher up, and never down
    expect(lifts).toEqual([65, 34, 0, 0])
  })
})

describe('watching somebody come over the water', () => {
  it('takes the picture across to them and back to you, and never a step past either', () => {
    // 1. Set up: you on one bank, and somebody setting off from the other
    const [you, them] = [{ x: 520, y: 112 }, { x: 200, y: 208 }]
    const share = [0]

    // 2. Do one thing: watch for two seconds, a sixtieth at a time, and then stop
    for (let frame = 0; frame < 240; frame++)
      share.push(glance(share.at(-1)!, frame < 120, 1 / 60))
    const middles = share.map(part => lookingFrom(you, them, part))

    // 3. Check: it starts on you, is on them by the time you stop, and ends on you, with no jump of more than a tile
    expect([middles[0], middles[120], middles.at(-1)]).toEqual([you, them, you])
    expect(Math.max(...middles.slice(1).map(({ x }, frame) => Math.abs(x - middles[frame]!.x)))).toBeLessThan(16)
  })
})
