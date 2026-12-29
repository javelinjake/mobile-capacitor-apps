// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createDevicePrefs, isOneOf, isSwitch } from '../src'

function make() {
  return createDevicePrefs({
    key: 'test-prefs',
    defaults: { sound: true, quality: 'auto' as 'auto' | 'still' },
    allows: { sound: isSwitch, quality: isOneOf('auto', 'still') },
  })
}

describe('createDevicePrefs', () => {
  beforeEach(() => localStorage.clear())

  it('keeps a change for the next time the app opens', () => {
    make().update({ sound: false })
    expect(make().get()).toEqual({ sound: false, quality: 'auto' })
  })

  it('goes back to the default for a saved value that is no longer a choice, and keeps the rest', () => {
    localStorage.setItem('test-prefs', JSON.stringify({ sound: false, quality: 'ultra' }))
    expect(make().get()).toEqual({ sound: false, quality: 'auto' })
    localStorage.setItem('test-prefs', '{not json')
    expect(make().get()).toEqual({ sound: true, quality: 'auto' })
  })

  it('tells components, and still works when nothing can be stored', () => {
    const prefs = make()
    const { result } = renderHook(() => prefs.use())
    const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full')
    })
    act(() => prefs.update({ quality: 'still' }))
    expect(result.current.quality).toBe('still')
    full.mockRestore()
  })
})
