import type { Dog, Field } from './types'
import { holdBack } from './crossings'
import { FLOCK, GROUND } from './numbers'

export function pushOutOfBushes(body: { x: number, y: number }, field: Field, gap: number) {
  for (const bush of field.bushes) {
    const ex = body.x - bush.x
    const ey = body.y - bush.y
    const away = Math.sqrt(ex * ex + ey * ey) || 1
    if (away < bush.r + gap) {
      body.x = bush.x + ex / away * (bush.r + gap)
      body.y = bush.y + ey / away * (bush.r + gap)
    }
  }
}

/** The dog runs for `want`, but takes a moment to turn. That is what makes a wide swing better than a straight dash. */
export function stepDog(dog: Dog, field: Field, want: { x: number, y: number }, dt: number) {
  const { reach } = field
  const dx = want.x - dog.x
  const dy = want.y - dog.y
  const away = Math.sqrt(dx * dx + dy * dy) || 1
  const go = Math.min(FLOCK.dogTop * reach, away * 5)
  const ax = dx / away * go - dog.vx
  const ay = dy / away * go - dog.vy
  const change = Math.sqrt(ax * ax + ay * ay) || 1
  const most = Math.min(change, FLOCK.dogTurn * reach * dt)
  dog.vx += ax / change * most
  dog.vy += ay / change * most
  const oldX = dog.x
  const oldY = dog.y
  dog.x += dog.vx * dt
  dog.y += dog.vy * dt
  dog.x = Math.min(field.width - GROUND.dogEdge, Math.max(GROUND.dogEdge, dog.x))
  dog.y = Math.min(field.height - GROUND.dogEdge, Math.max(field.wallY + GROUND.dogWall, dog.y))
  pushOutOfBushes(dog, field, GROUND.dogBush)
  for (const crossing of field.crossings)
    holdBack(crossing, dog, oldX, oldY, 4)
}
