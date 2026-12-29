// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { drawSimply, FrameWatch, isSoftware } from '@/lib/graphics'

function watched(gaps: number[]) {
  const watch = new FrameWatch()
  gaps.forEach(gap => watch.add(gap))
  return watch
}

describe('noticing that a phone is struggling', () => {
  it('does, after some seconds of slow frames', () => {
    expect(watched(Array.from({ length: 150 }, () => 45)).struggling).toBe(true)
  })

  it('does not over smooth driving with one stutter in it', () => {
    expect(watched([...Array.from({ length: 400 }, () => 17), 600]).struggling).toBe(false)
  })

  it('does not before it has seen enough, or for the time the app was put away', () => {
    expect(watched(Array.from({ length: 20 }, () => 60)).struggling).toBe(false)
    expect(watched([...Array.from({ length: 300 }, () => 17), 60000, 60000]).struggling).toBe(false)
  })
})

describe('how to draw', () => {
  it('knows a machine with no graphics chip', () => {
    expect(isSoftware('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)')).toBe(true)
    expect(isSoftware('Adreno (TM) 740')).toBe(false)
    expect(isSoftware('Mali-G715')).toBe(false)
  })

  it('goes by what the player chose, either way', () => {
    expect(drawSimply({ graphics: 'full', graphicsChosen: true })).toBe(false)
    expect(drawSimply({ graphics: 'simple', graphicsChosen: true })).toBe(true)
  })
})
