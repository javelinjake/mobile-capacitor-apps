import type { Flick, Point } from '@ld/treble-top-core'
import { SIGHT, THROW } from '@ld/treble-top-core'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useSight } from '@/components/throwing/use-sight'

const onFlick = vi.fn<(aim: Point, flick: Flick) => void>()
const onPress = vi.fn()
let padWidth = 390

function Pad() {
  const { aim, pad } = useSight({ isLeftHanded: false, onFlick })
  return (
    <div data-testid="pad" {...pad}>
      <button type="button" onClick={onPress}>Fat trebles</button>
      <output>{`${Math.round(aim.x)},${Math.round(aim.y)}`}</output>
    </div>
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  padWidth = 390
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, 0, padWidth, 600))
  render(<Pad />)
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

/** jsdom has no times of its own on a made-up event, so each one is given the time it happened. */
function finger(type: 'pointerDown' | 'pointerMove' | 'pointerUp', on: HTMLElement, x: number, y: number, at: number, pointerId = 1) {
  const event = new MouseEvent(type.toLowerCase(), { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 })
  Object.defineProperties(event, { pointerId: { value: pointerId }, timeStamp: { value: at } })
  fireEvent(on, event)
}

/** A good flick, straight up, starting from a finger at rest. `scale` is how much bigger than a phone the screen is. */
function flick(on: HTMLElement, scale = 1) {
  finger('pointerDown', on, 195 * scale, 500 * scale, 1000)
  for (let ms = 10; ms <= THROW.readMs; ms += 10)
    finger('pointerMove', on, 195 * scale, (500 - THROW.goodSpeed * ms) * scale, 1100 + ms)
  finger('pointerUp', on, 195 * scale, (500 - THROW.goodSpeed * THROW.readMs) * scale, 1105 + THROW.readMs)
}

describe('one finger, two moves', () => {
  it('throws at where the sight was resting when it is flicked', () => {
    flick(screen.getByTestId('pad'))
    expect(onFlick).toHaveBeenCalledOnce()
    const [aim, thrown] = onFlick.mock.calls[0]!
    expect(aim).toEqual(SIGHT.start)
    expect(thrown.speed).toBeCloseTo(THROW.goodSpeed)
  })

  it('holds the sight still through a slow flick, and for the next dart', () => {
    const pad = screen.getByTestId('pad')
    const { x, y } = SIGHT.start
    for (const start of [1000, 3000, 5000]) {
      finger('pointerDown', pad, 195, 500, start)
      for (let ms = 10; ms <= 220; ms += 10) {
        finger('pointerMove', pad, 195, 500 - 150 * (ms / 220) ** 2, start + ms)
        expect(screen.getByRole('status').textContent).toBe(`${x},${y}`)
      }
      finger('pointerUp', pad, 195, 350, start + 225)
      expect(screen.getByRole('status').textContent).toBe(`${x},${y}`)
    }
    expect(onFlick.mock.calls.map(([aim]) => aim)).toEqual([SIGHT.start, SIGHT.start, SIGHT.start])
  })

  it('reads the same flick as no harder on a tablet', () => {
    padWidth = 780
    flick(screen.getByTestId('pad'), 2)
    expect(onFlick.mock.calls[0]![1].speed).toBeCloseTo(THROW.goodSpeed)
  })

  it('slides the sight and throws nothing', () => {
    const pad = screen.getByTestId('pad')
    finger('pointerDown', pad, 195, 500, 1000)
    for (let i = 1; i <= 10; i++)
      finger('pointerMove', pad, 195 + i * 2, 500, 1000 + i * 40)
    finger('pointerUp', pad, 215, 500, 1500)
    expect(onFlick).not.toHaveBeenCalled()
    expect(Number(screen.getByRole('status').textContent.split(',')[0])).toBeGreaterThan(10)
  })

  it('takes no notice of a second finger', () => {
    const pad = screen.getByTestId('pad')
    finger('pointerDown', pad, 195, 500, 1000)
    finger('pointerDown', pad, 100, 500, 1010, 2)
    finger('pointerUp', pad, 100, 300, 1060, 2)
    expect(onFlick).not.toHaveBeenCalled()
  })

  it('throws when the flick starts on a beer mat, and leaves a press on one alone', () => {
    const mat = screen.getByRole('button')
    finger('pointerDown', mat, 195, 500, 0)
    finger('pointerUp', mat, 196, 500, 60)
    fireEvent.click(mat)
    expect(onFlick).not.toHaveBeenCalled()
    expect(onPress).toHaveBeenCalledOnce()

    flick(mat)
    expect(onFlick).toHaveBeenCalledOnce()
  })
})
