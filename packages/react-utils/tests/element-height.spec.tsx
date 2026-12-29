// @vitest-environment jsdom
import { act, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useElementHeight } from '../src'

afterEach(() => vi.unstubAllGlobals())

describe('useElementHeight', () => {
  it('follows the element as it grows, and is 0 once it has gone', () => {
    let height = 40
    let resized = () => {}
    const disconnect = vi.fn()
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: () => void) {
        resized = callback
      }

      observe() {}
      disconnect = disconnect
    })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => ({ height }) as DOMRect)
    function Screen({ open }: { open: boolean }) {
      const [ref, tall] = useElementHeight<HTMLDivElement>()
      return (
        <>
          {open ? <div ref={ref} /> : null}
          <output>{tall}</output>
        </>
      )
    }
    const { container, rerender } = render(<Screen open />)
    expect(container.textContent).toBe('40')
    height = 90
    act(() => resized())
    expect(container.textContent).toBe('90')
    rerender(<Screen open={false} />)
    expect(container.textContent).toBe('0')
    expect(disconnect).toHaveBeenCalled()
  })
})
