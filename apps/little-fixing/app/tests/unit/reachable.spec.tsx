import { cleanup, render, screen } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useReachable } from '@/features/phone/use-reachable'

/** How tall the words are. There is room for 200 points of them. */
let height = 0
beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    disconnect() {}
  })
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(200)
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(() => height)
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function Page({ words }: { words: string }) {
  const box = useRef<HTMLDivElement>(null)
  useReachable(box)
  return (
    <div ref={box}>
      <section role="dialog" aria-labelledby="title">
        <div className="lf-more" data-testid="words">
          <h1 id="title">Bed</h1>
          <p key={words}>{words}</p>
        </div>
      </section>
    </div>
  )
}

describe('words too long for their page', () => {
  it('can be tabbed to, by the name of the page, only while there is something to scroll', async () => {
    // 1. Set up: a page whose words fit
    height = 200
    const { rerender } = render(<Page words="Short" />)
    const before = screen.getByTestId('words').getAttribute('tabindex')

    // 2. Do one thing: the page says something longer, and then something short again
    height = 201
    rerender(<Page words="Long" />)
    const long = await screen.findByRole('region', { name: 'Bed' })
    const stop = long.tabIndex
    height = 200
    rerender(<Page words="Short" />)
    await vi.waitFor(() => expect(screen.queryByRole('region')).toBeNull())

    // 3. Check: a stop for Tab in the middle, and none at either end
    expect([before, stop, screen.getByTestId('words').getAttribute('tabindex')]).toEqual([null, 0, null])
  })
})
