import type { Project } from './camera'
import type { Move } from './moves'
import { ballAt, runAt, sideOf } from './moves'

export function touches(m: Move) {
  const foot = (left: boolean) => left === (sideOf(m) === 1) ? 'left' as const : 'right' as const
  // A set piece has no pass: the passer never has the ball.
  return [
    ...(m.still ? [] : [{ player: 0, foot: foot(true), start: 0, release: m.pass }]),
    { player: m.striker ?? 1, foot: foot(m.id === 'save'), start: m.receive, release: m.shoot },
  ]
}

// Scale increases strictly towards the lens, including the height of an airborne ball.
// A sprite's feet sit on one plane. Keep its own touch visible until separation.
export function ballDepth(p: Project, m: Move, t: number) {
  const [x, y, z] = ballAt(m, t)
  if (y < 0)
    return -1
  const ball = p(x, y, z)
  let depth = ball.s
  for (const touch of touches(m)) {
    if (t < touch.start - 0.12 || t > touch.release + 0.2)
      continue
    const actor = p(...runAt(m.runs[touch.player], t))
    const overlaps = Math.abs(actor.x - ball.x) < actor.s * 0.67
      && ball.y >= actor.y - actor.s * 2 && ball.y <= actor.y + actor.s * 0.35
    if (overlaps || (t >= touch.start && t <= touch.release))
      depth = Math.max(depth, actor.s)
  }
  return depth
}
