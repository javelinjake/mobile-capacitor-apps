import type { FrameScheduler, QualityTier, RenderFrame } from '../src'
import { describe, expect, it } from 'vitest'
import { createRenderLoop } from '../src'

/** A display that refreshes every `interval` ms, plus `extra` ms of work per drawn frame. */
function display(interval: number) {
  let now = 0
  let next = 1
  const waiting = new Map<number, (now: number) => void>()
  const scheduler: FrameScheduler = {
    request: (callback) => {
      waiting.set(next, callback)
      return next++
    },
    cancel: handle => waiting.delete(handle),
  }
  const run = (ms: number, extraPerFrame = 0) => {
    const end = now + ms
    while (now < end) {
      now += interval
      const callbacks = [...waiting.values()]
      waiting.clear()
      for (const callback of callbacks)
        callback(now)
      now += extraPerFrame
    }
  }
  return { scheduler, run, pending: () => waiting.size }
}

function loop(tier: QualityTier, interval: number) {
  const screen = display(interval)
  const frames: RenderFrame[] = []
  const steps: [QualityTier, number][] = []
  const renderLoop = createRenderLoop({
    tier,
    scheduler: screen.scheduler,
    render: frame => frames.push(frame),
    onStepDown: (next, fps) => steps.push([next, Math.round(fps)]),
  })
  return { screen, frames, steps, renderLoop }
}

describe('createRenderLoop', () => {
  it('caps each tier on a 120 Hz display', () => {
    for (const [tier, expected] of [['eco', 30], ['standard', 60], ['smooth', 120]] as const) {
      const { screen, frames, renderLoop } = loop(tier, 1000 / 120)
      renderLoop.start()
      screen.run(1000)
      expect(frames.length, tier).toBeGreaterThanOrEqual(expected - 1)
      expect(frames.length, tier).toBeLessThanOrEqual(expected + 1)
    }
  })

  it('draws a still scene only when asked', () => {
    const { screen, frames, renderLoop } = loop('still', 1000 / 60)
    renderLoop.start()
    screen.run(1000)
    expect(frames).toHaveLength(1)
    expect(screen.pending()).toBe(0)
    renderLoop.invalidate()
    renderLoop.invalidate()
    screen.run(1000)
    expect(frames).toHaveLength(2)
  })

  it('stays one loop when a frame asks for another while it is being drawn', () => {
    for (const tier of ['still', 'standard'] as const) {
      const screen = display(1000 / 60)
      let drawn = 0
      const renderLoop = createRenderLoop({
        tier,
        scheduler: screen.scheduler,
        render: () => {
          drawn++
          renderLoop.invalidate()
        },
      })
      renderLoop.start()
      screen.run(200)
      expect(screen.pending(), tier).toBe(1)
      expect(drawn, tier).toBeLessThanOrEqual(13)
    }
  })

  it('draws nothing more when stopped from inside a frame', () => {
    const screen = display(1000 / 60)
    let drawn = 0
    const renderLoop = createRenderLoop({
      tier: 'standard',
      scheduler: screen.scheduler,
      render: () => {
        drawn++
        renderLoop.stop()
      },
    })
    renderLoop.start()
    screen.run(200)
    expect([drawn, screen.pending()]).toEqual([1, 0])
  })

  it('steps down a tier when frames keep coming late, and no lower than eco', () => {
    const { screen, steps, renderLoop } = loop('smooth', 1000 / 60)
    renderLoop.start()
    screen.run(4000)
    expect(steps).toEqual([])
    screen.run(8000, 25)
    expect(steps.map(([tier]) => tier)).toEqual(['standard', 'eco'])
    expect(renderLoop.tier()).toBe('eco')
    expect(renderLoop.fps()).toBeGreaterThan(20)
  })

  it('takes one long gap for a pause, and a run of them for a phone that is crawling', () => {
    const { screen, steps, renderLoop } = loop('smooth', 1000 / 60)
    renderLoop.start()
    for (let pause = 0; pause < 6; pause++) {
      screen.run(1000)
      screen.run(1, 2000)
    }
    expect(steps).toEqual([])
    screen.run(12_000, 400)
    expect(steps.map(([tier]) => tier)).toEqual(['standard', 'eco'])
    expect(renderLoop.fps()).toBeLessThan(4)
  })

  it('stops drawing when stopped, and restarts measuring after a stall', () => {
    const { screen, frames, steps, renderLoop } = loop('standard', 1000 / 60)
    renderLoop.start()
    screen.run(500)
    renderLoop.stop()
    const drawn = frames.length
    screen.run(5000)
    expect(frames.length).toBe(drawn)
    renderLoop.start()
    screen.run(500)
    expect(frames.length).toBeGreaterThan(drawn)
    expect(frames.find(frame => frame.now > 5000)?.delta).toBe(0)
    expect(steps).toEqual([])
  })
})
