import type { Move } from './moves'
import { formatNumber } from '@ld/utils/number/format-number'
import { ballRadius } from './broadcast'
import { camera, H, W } from './camera'
import { ballDepth } from './contacts'
import { ballAt, LENGTH, runAt } from './moves'

export const layers = ['Runs', 'Trajectory', 'Contacts', 'Depth', 'Pause at contacts'] as const
export type Layer = typeof layers[number]

export function marks(m: Move) {
  return { Pass: m.pass, Receive: m.receive, Shot: m.shoot, Contact: m.impact, Outcome: m.impact + 0.4 }
}

export function inspect(ctx: CanvasRenderingContext2D, move: Move, t: number, enabled: Layer[]) {
  const p = camera(move, t)
  ctx.save()
  ctx.font = '10px monospace'
  ctx.textAlign = 'center'
  const path = (sample: (time: number) => { x: number, y: number }, color: string) => {
    ctx.fillStyle = color
    for (let i = 0; i <= LENGTH * 20; i++) {
      const pt = sample(i / 20)
      ctx.fillRect(pt.x, pt.y, 1.5, 1.5)
    }
  }
  const ball = (time: number) => p(...ballAt(move, time))
  if (enabled.includes('Trajectory'))
    path(ball, '#ffef68')
  if (enabled.includes('Runs')) {
    for (const run of move.runs)
      path(time => p(...runAt(run, time)), '#bfffff')
  }
  if (enabled.includes('Contacts')) {
    ctx.strokeStyle = '#ffdb47'
    for (const time of [move.pass, move.receive, move.shoot, move.impact]) {
      const pt = ball(time)
      ctx.strokeRect(pt.x - 6, pt.y - 6, 12, 12)
    }
  }
  if (enabled.includes('Depth')) {
    ctx.fillStyle = 'white'
    for (const run of move.runs) {
      const pt = p(...runAt(run, t))
      ctx.fillText(formatNumber(pt.s, { decimals: 2 }), pt.x, pt.y + 10)
    }
    const pt = ball(t)
    ctx.fillStyle = '#ffff60'
    ctx.fillText(formatNumber(ballDepth(p, move, t), { decimals: 2 }), pt.x, pt.y - 10)
  }
  ctx.restore()
}

export function diagnostics(move: Move) {
  const warnings = new Set<string>()
  if (![move.pass, move.receive, move.shoot, move.impact].every(Number.isFinite))
    return 'Missing contact time'
  for (let i = 0; i <= LENGTH * 50; i++) {
    const t = i / 50
    const p = camera(move, t)
    const ball = p(...ballAt(move, t))
    if (ball.x < 5 || ball.x > W - 5 || ball.y < 5 || ball.y > H - 5)
      warnings.add('Ball clipped')
    if (t > move.impact)
      continue
    for (const run of move.runs.slice(0, 2)) {
      const pt = p(...runAt(run, t))
      if (pt.x < 0 || pt.x > W || pt.y > H)
        warnings.add('Attacker clipped')
    }
  }
  return [...warnings].join(' · ') || 'Contacts and framing checked'
}

// Width of the film in CSS pixels where the viewer's own layout puts it on each device.
export const previews = { 'Fit': 0, 'Phone 390×844': 366, 'Tablet 820×1180': 796, 'Landscape 844×390': 446 }
export type Preview = keyof typeof previews

// Smallest and largest ball across the build-up and finish, in CSS pixels at that width.
export function ballSize(move: Move, width: number) {
  let least = Infinity
  let most = 0
  for (let i = 0; i <= (move.impact + 0.5) * 50; i++) {
    const t = i / 50
    const across = 2 * ballRadius(camera(move, t)(...ballAt(move, t)).s) * width / W
    least = Math.min(least, across)
    most = Math.max(most, across)
  }
  return [least, most] as const
}
