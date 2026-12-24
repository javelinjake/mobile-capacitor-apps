import type { Pad } from '@/components/play/steering'
import { FURTHEST_DRAG, makeField } from '@ld/thatll-do-core'
import { describe, expect, it } from 'vitest'
import { toScreen, viewOf } from '@/components/field/view'
import { createSteering, padPush } from '@/components/play/steering'

const field = makeField(10, { gate: { x: 0.5, width: 1 } })
const view = viewOf(field, { width: 390, height: 844, top: 84, bottom: 140 })
const dog = { x: 195, y: 400 }

const buttons = (...pressed: number[]) => Array.from({ length: 16 }, (_, button) => ({ pressed: pressed.includes(button) }))

describe('dragging anywhere', () => {
  it('stands still until there is a push, and stops when it is let go', () => {
    const steering = createSteering(() => 'drag')
    expect(steering.want(dog, field, view, [])).toBeNull()
    steering.fingerDown(1, { x: 300, y: 700 })
    expect(steering.want(dog, field, view, [])).toBeNull()
    steering.fingerMoved(1, { x: 300, y: 660 })
    expect(steering.want(dog, field, view, [])!.y).toBeLessThan(dog.y)
    steering.fingerUp(1)
    expect(steering.want(dog, field, view, [])).toBeNull()
  })

  it('turns round at once after a long drag, because the middle is pulled along', () => {
    const steering = createSteering(() => 'drag')
    steering.fingerDown(1, { x: 100, y: 400 })
    steering.fingerMoved(1, { x: 300, y: 400 })
    steering.fingerMoved(1, { x: 300 - FURTHEST_DRAG * 2, y: 400 })
    expect(steering.want(dog, field, view, [])!.x).toBeLessThan(dog.x)
  })

  it('takes no notice of a second finger', () => {
    const steering = createSteering(() => 'drag')
    steering.fingerDown(1, { x: 100, y: 400 })
    steering.fingerDown(2, { x: 200, y: 400 })
    steering.fingerMoved(2, { x: 260, y: 400 })
    expect(steering.want(dog, field, view, [])).toBeNull()
    steering.fingerUp(2)
    expect(steering.isAsking([])).toBe(true)
  })
})

it('runs to a finger, when that is how they like it', () => {
  const steering = createSteering(() => 'finger')
  const place = { x: 120, y: 300 }
  steering.fingerDown(1, toScreen(view, place))
  const want = steering.want(dog, field, view, [])!
  expect(want.x).toBeCloseTo(place.x)
  expect(want.y).toBeCloseTo(place.y)
})

describe('without a finger', () => {
  it('goes by the arrow keys, and by W, A, S and D', () => {
    const steering = createSteering(() => 'drag')
    expect(steering.keyDown('ArrowUp')).toBe(true)
    expect(steering.keyDown('D')).toBe(true)
    const want = steering.want(dog, field, view, [])!
    expect(want.x).toBeGreaterThan(dog.x)
    expect(want.y).toBeLessThan(dog.y)
    steering.keyUp('ArrowUp')
    steering.keyUp('d')
    expect(steering.isAsking([])).toBe(false)
    expect(steering.keyDown('Enter')).toBe(false)
  })

  it('goes by a gamepad’s stick or its arrows, and not by a stick that is nearly still', () => {
    const still: Pad = { axes: [0.1, 0.1], buttons: buttons() }
    expect(padPush([null, still])).toEqual({ x: 0, y: 0 })
    expect(padPush([{ axes: [0, -0.9], buttons: buttons() }]).y).toBeLessThan(0)
    expect(padPush([{ axes: [0, 0], buttons: buttons(14) }]).x).toBeLessThan(0)
    expect(createSteering(() => 'finger').want(dog, field, view, [{ axes: [0, 0], buttons: buttons(13) }])!.y).toBeGreaterThan(dog.y)
  })

  it('forgets everything when the game is paused', () => {
    const steering = createSteering(() => 'drag')
    steering.keyDown('ArrowUp')
    steering.fingerDown(1, { x: 1, y: 1 })
    steering.letGo()
    expect(steering.isAsking([])).toBe(false)
  })
})
