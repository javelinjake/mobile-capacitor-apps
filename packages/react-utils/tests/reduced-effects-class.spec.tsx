// @vitest-environment jsdom
import type { EffectsSetting } from '../src/reduced-effects'
import { cleanup, render } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { useReducedEffects } from '../src/reduced-effects'

beforeAll(() => {
  window.matchMedia = (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })
})

afterEach(cleanup)

function Effects({ setting }: { setting: EffectsSetting }) {
  useReducedEffects(setting)
  return null
}

const hasClass = () => document.documentElement.classList.contains('reduce-effects')

describe('useReducedEffects with several instances', () => {
  it('keeps the class while another instance still asks for it', () => {
    const root = render(<Effects setting="on" />)
    const screen = render(<Effects setting="on" />)
    expect(hasClass()).toBe(true)

    screen.unmount()
    expect(hasClass()).toBe(true)

    root.unmount()
    expect(hasClass()).toBe(false)
  })

  it('does not let an instance that wants full effects remove the class', () => {
    const root = render(<Effects setting="on" />)
    const game = render(<Effects setting="off" />)
    expect(hasClass()).toBe(true)

    game.unmount()
    expect(hasClass()).toBe(true)
    root.unmount()
    expect(hasClass()).toBe(false)
  })

  it('removes the class when the setting turns off', () => {
    const view = render(<Effects setting="on" />)
    expect(hasClass()).toBe(true)
    view.rerender(<Effects setting="off" />)
    expect(hasClass()).toBe(false)
  })
})
