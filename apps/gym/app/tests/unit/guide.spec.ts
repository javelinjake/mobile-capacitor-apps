import { describe, expect, it } from 'vitest'
import { exercises } from '@/lib/workout/exercises'
import { guideFor, guideIds } from '@/lib/workout/guide'

describe('exercise guide', () => {
  it('covers every catalogue exercise and nothing else', () => {
    expect(exercises.filter(e => !guideFor(e.id)).map(e => e.id)).toEqual([])
    const known = new Set(exercises.map(e => e.id))
    expect(guideIds.filter(id => !known.has(id))).toEqual([])
  })

  it('gives each one muscles, a set-up, two or three cues and one mistake', () => {
    for (const id of guideIds) {
      const entry = guideFor(id)!
      expect(entry.muscles.length, id).toBeGreaterThan(3)
      expect(entry.setup.endsWith('.'), id).toBe(true)
      expect(entry.mistake.endsWith('.'), id).toBe(true)
      expect(entry.cues.length, id).toBeGreaterThanOrEqual(2)
      expect(entry.cues.length, id).toBeLessThanOrEqual(3)
    }
  })

  it('makes no medical claims', () => {
    const claims = /\b(?:injur|pain|heal|cure|treat|prevent|therap|rehab|safe for|burns? fat|weight loss|doctor|posture)/i
    for (const id of guideIds)
      expect(JSON.stringify(guideFor(id)), id).not.toMatch(claims)
  })

  it('has nothing for a custom exercise, or for a name every object has', () => {
    expect(guideFor('custom-123')).toBeNull()
    expect(guideFor('constructor')).toBeNull()
  })
})
