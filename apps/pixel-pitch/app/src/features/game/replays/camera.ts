import type { Move, XY, XYZ } from './moves'
import { ballAt, ease, kept, LENGTH, mix, runAt } from './moves'

export const W = 480
export const H = 270
export interface Point { x: number, y: number, s: number }
export type Project = (x: number, y: number, height?: number) => Point
export type Paint = CanvasRenderingContext2D
export const point = ({ x, y }: Point): XY => [x, y]

// Pitch and players share the same pinhole projection. Ease into a tighter frame at
// the strike. Sample ahead of the passer and follow the run after the finish.
export function camera(m: Move, t: number): Project {
  const wide = kept(m) ? 0.24 : 0.2
  const turn = Math.sqrt(1 - wide ** 2)
  const tilt = 0.49
  const up = Math.sqrt(1 - tilt ** 2)
  const zoom = ease(t, 0.62, m.impact + 0.42)
  const react = ease(t, m.impact + 0.15, LENGTH)
  const preferred = 17.35 + zoom * 6.65 + (m.id === 'goal' ? 2 : -3) * react
  const sample = (at: number) => ballAt(m, at)[0]
  const follow = (sample(t - 0.4) + 2 * sample(t - 0.1) + sample(t + 0.2)) / 4
  const scorer = runAt(m.runs[1], t)
  const pan = mix(follow * 0.32, m.id === 'goal' ? scorer[0] * 0.74 : follow * 0.48, react)
  const base = 96 + 17 * zoom - (m.id === 'goal' ? 31 : 0) * react
  // Pull back for deep starts and long strikes. Follow the ground so a bounce cannot shake the lens.
  const [across, down] = ballAt(m, t)
  const depth = Math.max(0, turn * down + wide * across)
  const distance = depth * tilt / (1 - up * depth / 51)
  const limit = (H - base - 18) / Math.max(1, distance)
  const lens = preferred - Math.log1p(Math.exp(2 * (preferred - limit))) / 2
  const origin = mix(270, 248, zoom) - pan * lens
  return (x, y, z = 0) => {
    const d = turn * y + wide * x
    const s = lens / (1 - (up * d + tilt * z) / 51)
    return { x: origin + (turn * x - wide * y) * s, y: base + (d * tilt - up * z) * s, s }
  }
}

export function poly(c: Paint, corners: XY[], color: string) {
  c.fillStyle = color
  c.beginPath()
  for (const [x, y] of corners)
    c.lineTo(x, y)
  c.closePath()
  c.fill()
}

export function line(c: Paint, a: XY, b: XY, color: string, width = 1) {
  c.lineWidth = width
  c.strokeStyle = color
  c.beginPath()
  c.moveTo(...a)
  c.lineTo(...b)
  c.stroke()
}
export function oval(c: Paint, x: number, y: number, rx: number, ry: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  c.fill()
}
export function projectLine(c: Paint, p: Project, a: XYZ, b: XYZ, color: string, width: number) {
  line(c, point(p(...a)), point(p(...b)), color, width)
}
