import { describe, expect, it, vi } from 'vitest'
import { handleBack } from '../src/use-back-button'

vi.mock('@capacitor/app', () => ({ App: { addListener: vi.fn(), minimizeApp: vi.fn() } }))

describe('handleBack', () => {
  it('walks history while there is some', () => {
    const onBack = vi.fn()
    const onExit = vi.fn()
    expect(handleBack(true, { onBack, onExit })).toBe('back')
    expect(onBack).toHaveBeenCalledOnce()
    expect(onExit).not.toHaveBeenCalled()
  })

  it('at the root, lets onExit close what is on top, and goes to the background when it returns false', () => {
    const onBack = vi.fn()
    let layers = 2
    const onExit = () => {
      if (layers === 0)
        return false
      layers -= 1
    }
    expect(handleBack(false, { onBack, onExit })).toBe('handled')
    expect(handleBack(false, { onBack, onExit })).toBe('handled')
    expect(handleBack(false, { onBack, onExit })).toBe('background')
    expect(onBack).not.toHaveBeenCalled()
  })

  it('goes to the background at the root when there is no onExit', () => {
    expect(handleBack(false, { onBack: vi.fn() })).toBe('background')
  })
})
