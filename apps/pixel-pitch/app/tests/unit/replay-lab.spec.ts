import { describe, expect, it } from 'vitest'
import { camera, H, W } from '@/features/game/replays/camera'
import { ballDepth, touches } from '@/features/game/replays/contacts'
import { ballAt, BAR, beat, foot, LENGTH, moves, POST, runAt } from '@/features/game/replays/moves'

describe.each(moves)('the $label illustration', (move) => {
  it('paints the ball after the controlling boots through release', () => {
    for (const touch of touches(move)) {
      for (let t = touch.start; t <= touch.release + 0.15; t += 0.01) {
        const p = camera(move, t)
        const actor = p(...runAt(move.runs[touch.player], t))
        const ball = p(...ballAt(move, t))
        if (t <= touch.release || (Math.abs(actor.x - ball.x) < actor.s * 0.45 && Math.abs(actor.y - ball.y) < actor.s))
          expect(ballDepth(p, move, t)).toBeGreaterThanOrEqual(actor.s)
      }
    }
  })

  it('connects pass, first touch, shot and impact, including a first-time finish', () => {
    expect(ballAt(move, move.pass).slice(0, 2)).toEqual(foot(move, 0, move.pass))
    expect(ballAt(move, move.receive).slice(0, 2)).toEqual(foot(move, 1, move.receive))
    expect(ballAt(move, move.shoot).slice(0, 2)).toEqual(foot(move, 1, move.shoot))
    expect(ballAt(move, move.impact)).toEqual(move.target)
    expect(beat(move, move.impact - 0.001)).toBe(2)
    expect(beat(move, move.impact)).toBe(3)
  })

  it('keeps the ball in frame, above the turf and on a continuous path in either direction', () => {
    let last = ballAt(move, 0)
    const path = Array.from({ length: LENGTH * 60 + 1 }, (_, i) => ballAt(move, i / 60))
    for (let i = 0; i < path.length; i++) {
      const position = path[i]
      const point = camera(move, i / 60)(...position)
      expect(position[2]).toBeGreaterThanOrEqual(0.149)
      expect(point.x).toBeGreaterThan(5)
      expect(point.x).toBeLessThan(W - 5)
      expect(point.y).toBeGreaterThan(32)
      expect(point.y).toBeLessThan(H - 5)
      expect(Math.hypot(...position.map((n, j) => last[j] - n))).toBeLessThan(0.35)
      last = position
    }
    expect(path.reverse().every((value, i) => ballAt(move, (path.length - i - 1) / 60).every((n, j) => n === value[j]))).toBe(true)
  })

  it('distinguishes the net, a parry behind and a shot that bounces back off the upright', () => {
    const [x, y, z] = move.target
    const after = ballAt(move, move.impact + 0.3)
    if (move.id === 'goal') {
      expect(Math.abs(x)).toBeLessThan(POST)
      expect(z).toBeLessThan(BAR)
      expect(after[1]).toBeLessThan(0)
    }
    else if (move.id === 'save') {
      expect(y).toBeGreaterThan(0)
      expect(after[0]).toBeLessThan(-POST)
      expect(after[1]).toBeLessThan(0)
    }
    else {
      expect(Math.abs(x - POST)).toBeLessThan(0.02)
      expect(after[1]).toBeGreaterThan(y)
      expect(after[0]).toBeGreaterThan(POST)
    }
  })
})
