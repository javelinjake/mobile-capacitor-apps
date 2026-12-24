import { makeField } from '@ld/thatll-do-core'
import { describe, expect, it } from 'vitest'
import { toField, toScreen, viewOf } from '@/components/field/view'

const SCREENS = [
  { name: 'a phone', width: 390, height: 844, top: 84, bottom: 140 },
  { name: 'a small phone', width: 320, height: 568, top: 68, bottom: 120 },
  { name: 'an iPad on its side', width: 1180, height: 820, top: 84, bottom: 140 },
]

describe('fitting the field to the screen', () => {
  for (const { name, ...room } of SCREENS) {
    it(`shows all of it, however many sheep, on ${name}`, () => {
      for (const sheep of [10, 300]) {
        const field = makeField(sheep)
        const view = viewOf(field, room)
        const corner = toScreen(view, { x: field.width, y: field.height })
        expect(view.left).toBeGreaterThanOrEqual(-0.01)
        expect(corner.x).toBeLessThanOrEqual(room.width + 0.01)
        expect(view.top).toBe(room.top)
        expect(corner.y).toBeLessThanOrEqual(room.height - room.bottom + 0.01)
      }
    })
  }

  it('finds the same place in the field from the screen', () => {
    const view = viewOf(makeField(300), SCREENS[0])
    const place = { x: 411, y: 702 }
    const back = toField(view, toScreen(view, place))
    expect(back.x).toBeCloseTo(place.x)
    expect(back.y).toBeCloseTo(place.y)
  })
})
