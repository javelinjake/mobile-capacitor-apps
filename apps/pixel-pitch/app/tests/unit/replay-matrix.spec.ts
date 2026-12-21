import { FAMILY_IDS, VARIATIONS } from '@ld/pixel-pitch-core'
import { createRng } from '@ld/utils/random/rng'
import { expect, it } from 'vitest'
import { camera, H, W } from '@/features/game/replays/camera'
import { ballAt, mirror } from '@/features/game/replays/moves'
import { sequenceFor } from '@/features/game/replays/sequences'

it('keeps the ball in frame through impact in 486 seeded broadcast runs', () => {
  const failures: string[] = []
  for (const family of FAMILY_IDS) {
    for (const variation of VARIATIONS) {
      for (const seed of [1, 2, 3]) {
        const rng = createRng(`${family}:${variation}:${seed}`)
        const draw = () => rng.next() * 2 - 1
        const scene = sequenceFor(family, variation, { pace: draw(), aim: draw(), angle: draw(), height: draw() })!
        for (const move of [scene, mirror(scene)]) {
          for (let frame = 0; frame <= Math.ceil(move.impact * 60); frame++) {
            const t = Math.min(move.impact, frame / 60)
            const ball = camera(move, t)(...ballAt(move, t))
            if (!(ball.x >= 4 && ball.x <= W - 4 && ball.y >= 4 && ball.y <= H - 4)) {
              failures.push(`${family} ${variation} at ${t.toFixed(2)} (${Math.round(ball.x)}, ${Math.round(ball.y)})`)
              break
            }
          }
        }
      }
    }
  }
  expect(failures).toEqual([])
})
