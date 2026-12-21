// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createUseTheme } from '../src/theme'

type Theme = 'light' | 'night'
const isTheme = (value: string | null): value is Theme => value === 'light' || value === 'night'

const store = new Map<string, string>()

beforeEach(() => {
  // Node's own experimental localStorage shadows jsdom's, so give the hook a plain one.
  store.clear()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
  })
  delete document.documentElement.dataset.theme
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function makeHook() {
  return createUseTheme<Theme>({ storageKey: 'test-theme', defaultTheme: 'light', darkTheme: 'night', isValidTheme: isTheme })
}

describe('createUseTheme', () => {
  it('shares one theme between every component that uses the hook', () => {
    const useTheme = makeHook()
    function Toggle() {
      const { toggleTheme } = useTheme()
      return <button type="button" onClick={toggleTheme}>Toggle</button>
    }
    function StatusBar() {
      const { theme, isDark } = useTheme()
      return <p>{`${theme}:${isDark ? 'dark' : 'light'}`}</p>
    }

    render(
      <>
        <Toggle />
        <StatusBar />
      </>,
    )
    expect(screen.getByText('light:light')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Toggle' }))
    expect(screen.getByText('night:dark')).toBeTruthy()
    expect(document.documentElement.dataset.theme).toBe('night')
    expect(store.get('test-theme')).toBe('night')
  })

  it('starts from the stored theme and applies it to the page', () => {
    store.set('test-theme', 'night')
    const useTheme = makeHook()
    function Probe() {
      return <p>{useTheme().theme}</p>
    }
    render(<Probe />)
    expect(screen.getByText('night')).toBeTruthy()
    expect(document.documentElement.dataset.theme).toBe('night')
  })

  it('updates a component mounted later with the current theme', () => {
    const useTheme = makeHook()
    function Probe({ label }: { label: string }) {
      const { theme, setTheme } = useTheme()
      return <button type="button" onClick={() => setTheme('night')}>{`${label}:${theme}`}</button>
    }
    render(<Probe label="a" />)
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'a:light' }))
    })
    render(<Probe label="b" />)
    expect(screen.getByText('b:night')).toBeTruthy()
  })
})
