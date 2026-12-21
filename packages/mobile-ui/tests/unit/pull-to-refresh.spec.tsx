import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PullToRefresh } from '../../src'

function pull(target: HTMLElement, distance: number) {
  fireEvent.touchStart(target, { touches: [{ clientY: 100 }] })
  fireEvent.touchEnd(target, { changedTouches: [{ clientY: 100 + distance }] })
}

function renderInScroller(scrollTop: number) {
  const onRefresh = vi.fn()
  render(
    <div data-testid="scroller" style={{ overflowY: 'auto' }}>
      <PullToRefresh onRefresh={onRefresh}>
        <p>Rows</p>
      </PullToRefresh>
    </div>,
  )
  screen.getByTestId('scroller').scrollTop = scrollTop
  return onRefresh
}

describe('pullToRefresh', () => {
  it('refreshes on a pull when the scroll container is at the top', () => {
    const onRefresh = renderInScroller(0)
    pull(screen.getByText('Rows'), 120)
    expect(onRefresh).toHaveBeenCalledTimes(1)
  })

  it('does not refresh while the scroll container is scrolled down, though the page itself is not', () => {
    const onRefresh = renderInScroller(400)
    expect(window.scrollY).toBe(0)
    pull(screen.getByText('Rows'), 120)
    expect(onRefresh).not.toHaveBeenCalled()
  })

  it('ignores a short drag', () => {
    const onRefresh = renderInScroller(0)
    pull(screen.getByText('Rows'), 30)
    expect(onRefresh).not.toHaveBeenCalled()
  })

  it('gives keyboard and screen reader users a Refresh button, hidden until it has focus', () => {
    const onRefresh = renderInScroller(400)
    const button = screen.getByRole('button', { name: 'Refresh' })
    // First inside, so it is the first thing reached; out of sight for touch.
    expect(button.parentElement?.firstElementChild).toBe(button)
    expect(button.className).toContain('sr-only')
    expect(button.className).toContain('focus:not-sr-only')
    // It works wherever the list is scrolled to, unlike the pull.
    fireEvent.click(button)
    expect(onRefresh).toHaveBeenCalledTimes(1)
  })

  it('takes the words on the button from the caller', () => {
    render(<PullToRefresh onRefresh={() => {}} refreshLabel="Refresh notes"><p>Rows</p></PullToRefresh>)
    expect(screen.getByRole('button', { name: 'Refresh notes' })).toBeTruthy()
  })
})
