import { describe, expect, it } from 'vitest'
import { camera, H, W } from '@/features/game/replays/camera'
import { families, seededPresentation } from '@/features/game/replays/catalogue'
import { ballDepth, touches } from '@/features/game/replays/contacts'
import { ballSize, diagnostics, previews } from '@/features/game/replays/inspection'
import { ballAt, foot, LENGTH, mirror, moves, POST, runAt } from '@/features/game/replays/moves'

describe.each(moves)('the $label illustration attacking the other flank', (move) => {
  const flipped = mirror(move)

  it('mirrors every run, contact and bounce exactly and changes nothing else', () => {
    for (let i = 0; i <= LENGTH * 50; i++) {
      const t = i / 50
      const [x, y, z] = ballAt(move, t)
      expect(ballAt(flipped, t)).toEqual([0 - x, y, z])
      move.runs.forEach((run, n) => expect(runAt(flipped.runs[n], t)).toEqual([0 - runAt(run, t)[0], runAt(run, t)[1]]))
    }
    expect(foot(flipped, 1, move.shoot)[0]).toBeCloseTo(-foot(move, 1, move.shoot)[0])
    expect(touches(flipped).map(touch => touch.foot)).not.toEqual(touches(move).map(touch => touch.foot))
    expect(mirror(flipped)).toEqual({ ...move, side: 1 })
  })

  it('keeps the same finish, the ball in frame and in front of its own boots', () => {
    expect(Math.abs(flipped.target[0])).toBe(Math.abs(move.target[0]))
    if (move.id === 'post')
      expect(Math.abs(Math.abs(flipped.target[0]) - POST)).toBeLessThan(0.02)
    expect(diagnostics(flipped)).toBe('Contacts and framing checked')
    for (let t = 0; t <= LENGTH; t += 1 / 60) {
      const point = camera(flipped, t)(...ballAt(flipped, t))
      expect(point.x).toBeGreaterThan(5)
      expect(point.x).toBeLessThan(W - 5)
      expect(point.y).toBeLessThan(H - 5)
    }
    for (const touch of touches(flipped)) {
      for (let t = touch.start; t <= touch.release; t += 0.01) {
        const p = camera(flipped, t)
        expect(ballDepth(p, flipped, t)).toBeGreaterThanOrEqual(p(...runAt(flipped.runs[touch.player], t)).s)
      }
    }
  })
})

describe('the replay inspector', () => {
  it('lists 27 families of three, with the prototype scenes the only ones drawn', () => {
    const catalogue = families.filter(family => family.name !== 'Prototype')
    expect(catalogue).toHaveLength(27)
    expect(catalogue.every(family => family.variations.length === 3 && !family.scenes)).toBe(true)
    expect(families[0].scenes).toEqual(moves.map(move => move.id))
  })

  it('derives the same flank and two different kits from the same seed', () => {
    expect(seededPresentation('42')).toEqual(seededPresentation('42'))
    const looks = Array.from({ length: 40 }, (_, i) => seededPresentation(String(i)))
    expect(looks.every(({ look }) => look.home !== look.away)).toBe(true)
    expect(new Set(looks.map(({ side }) => side))).toEqual(new Set([1, -1]))
    expect(seededPresentation('7', false).look.shadows).toBe(false)
  })

  it('reports the ball size on each device preview, larger on a tablet than a phone', () => {
    for (const move of moves) {
      const [phoneLeast] = ballSize(move, previews['Phone 390×844'])
      const [tabletLeast, tabletMost] = ballSize(move, previews['Tablet 820×1180'])
      expect(phoneLeast).toBeGreaterThanOrEqual(2 * 4 * previews['Phone 390×844'] / W)
      expect(tabletLeast).toBeGreaterThan(phoneLeast)
      expect(tabletMost).toBeGreaterThanOrEqual(tabletLeast)
    }
  })
})
