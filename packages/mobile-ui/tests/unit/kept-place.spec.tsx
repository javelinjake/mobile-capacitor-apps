import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Link, MemoryRouter, Outlet, Route, Routes, useNavigate } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BottomTabBar, MobileShell, ScreenContent } from '../../src'

/** jsdom lays nothing out: a scroll box here is `tall` high and its `scrollTop` stops at that, like a real one. */
let tall = 2000
const tops = new WeakMap<Element, number>()
const observers: Array<() => void> = []

function Page({ name, to }: { name: string, to?: string }) {
  return (
    <ScreenContent>
      <div>
        <h1>{name}</h1>
        {to ? <Link to={to}>{`Open ${to}`}</Link> : null}
      </div>
    </ScreenContent>
  )
}

function Shell({ keepPlace }: { keepPlace: boolean }) {
  const navigate = useNavigate()
  return (
    <MobileShell keepPlace={keepPlace} footer={<BottomTabBar items={[{ to: '/home', label: 'Home' }, { to: '/squad', label: 'Squad' }]} />}>
      <button type="button" onClick={() => navigate(-1)}>Back</button>
      <Outlet />
    </MobileShell>
  )
}

function show(keepPlace = true) {
  render(
    <MemoryRouter initialEntries={['/home']}>
      <Routes>
        <Route element={<Shell keepPlace={keepPlace} />}>
          <Route path="/home" element={<Page key="home" name="Home screen" to="/detail" />} />
          <Route path="/squad" element={<Page key="squad" name="Squad screen" to="/home" />} />
          <Route path="/detail" element={<Page key="detail" name="Detail screen" />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

const box = () => screen.getByRole('main')
function scrollBox(top: number) {
  box().scrollTop = top
  fireEvent.scroll(box())
}
const press = (role: 'link' | 'button', name: string) => fireEvent.click(screen.getByRole(role, { name }))

describe('a screen keeps its place', () => {
  beforeEach(() => {
    tall = 2000
    observers.length = 0
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: () => void) {
        observers.push(callback)
      }

      observe() {}
      disconnect() {}
    })
    Object.defineProperty(HTMLElement.prototype, 'scrollTop', {
      configurable: true,
      get() { return tops.get(this as Element) ?? 0 },
      set(value: number) { tops.set(this as Element, Math.min(value, tall)) },
    })
    HTMLElement.prototype.scrollTo = function (this: HTMLElement, options?: ScrollToOptions | number) {
      this.scrollTop = typeof options === 'object' ? options.top ?? 0 : 0
    } as never
  })
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    delete (HTMLElement.prototype as { scrollTop?: number }).scrollTop
  })

  it('opens where it was left on Back, and at the top when a link opens it', () => {
    show()
    scrollBox(640)
    press('link', 'Open /detail')
    expect(screen.getByRole('heading', { name: 'Detail screen' })).toBeTruthy()
    expect(box().scrollTop).toBe(0)
    press('button', 'Back')
    expect(box().scrollTop).toBe(640)
  })

  it('opens where it was left on a return to its tab, but not from a link inside another screen', () => {
    show()
    scrollBox(640)
    press('link', 'Squad')
    expect(box().scrollTop).toBe(0)
    press('link', 'Home')
    expect(box().scrollTop).toBe(640)
    press('link', 'Squad')
    press('link', 'Open /home')
    expect(box().scrollTop).toBe(0)
  })

  it('scrolls to the top when the open tab is tapped again', () => {
    show()
    scrollBox(640)
    press('link', 'Home')
    expect(box().scrollTop).toBe(0)
  })

  it('waits for content that arrives late', () => {
    show()
    scrollBox(640)
    press('link', 'Open /detail')
    tall = 100
    press('button', 'Back')
    expect(box().scrollTop).toBe(100)
    tall = 2000
    act(() => observers.at(-1)!())
    expect(box().scrollTop).toBe(640)
  })

  it('does nothing in a shell that has not asked for it', () => {
    show(false)
    scrollBox(640)
    press('link', 'Open /detail')
    press('button', 'Back')
    expect(box().scrollTop).toBe(0)
  })
})
