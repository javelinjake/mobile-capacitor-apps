import { act, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { CardStepper } from '../../src/card-stepper'

const CARDS = [1, 2, 3].map(n => ({ id: `s${n}`, content: <p>{`Story body ${n}`}</p> }))

describe('cardStepper', () => {
  it('labels each card as a slide and counts from the first', () => {
    render(<CardStepper label="Stories" cards={CARDS} counter={(i, total) => `Story ${i + 1} of ${total}`} />)
    expect(screen.getByRole('region', { name: 'Stories' }).getAttribute('aria-roledescription')).toBe('carousel')
    const slides = screen.getAllByRole('group')
    expect(slides).toHaveLength(3)
    expect(slides[0]?.getAttribute('aria-roledescription')).toBe('slide')
    expect(slides[1]?.getAttribute('aria-label')).toBe('Story 2 of 3')
    expect(screen.getByText('Story 1 of 3', { selector: 'p' })).toBeTruthy()
  })

  it('puts the counter beside the pips, under the cards, when compact', () => {
    render(<CardStepper compact label="Stories" cards={CARDS} counter={(i, total) => `Story ${i + 1} of ${total}`} />)
    const counter = screen.getByText('Story 1 of 3', { selector: 'p' })
    const strip = screen.getAllByRole('group')[0]!.parentElement!
    // After the strip in the page, and sharing a row with the pips.
    expect(strip.compareDocumentPosition(counter) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(counter.parentElement!.contains(screen.getByRole('button', { name: 'Show Story 2 of 3' }))).toBe(true)
  })

  it('goes on with Next and wraps to the first, updating the counter and footer', () => {
    render(<CardStepper label="Stories" cards={CARDS} nextLabel="Next story" footer={i => `Footer ${i}`} />)
    const next = screen.getByRole('button', { name: 'Next story' })
    fireEvent.click(next)
    expect(screen.getByText('2 of 3', { selector: 'p' })).toBeTruthy()
    expect(screen.getByText('Footer 1')).toBeTruthy()
    fireEvent.click(next)
    fireEvent.click(next)
    expect(screen.getByText('1 of 3', { selector: 'p' })).toBeTruthy()
  })

  it('steps with the arrow keys without wrapping', () => {
    render(<CardStepper label="Stories" cards={CARDS} />)
    const strip = screen.getAllByLabelText('Stories').find(element => element.tabIndex === 0)!
    fireEvent.keyDown(strip, { key: 'ArrowLeft' })
    expect(screen.getByText('1 of 3', { selector: 'p' })).toBeTruthy()
    fireEvent.keyDown(strip, { key: 'ArrowRight' })
    fireEvent.keyDown(strip, { key: 'ArrowRight' })
    fireEvent.keyDown(strip, { key: 'ArrowRight' })
    expect(screen.getByText('3 of 3', { selector: 'p' })).toBeTruthy()
  })

  it('jumps to a card from its pip and marks the current one', () => {
    render(<CardStepper label="Stories" cards={CARDS} counter={(i, total) => `Story ${i + 1} of ${total}`} />)
    const third = screen.getByRole('button', { name: 'Show Story 3 of 3' })
    expect(screen.getByRole('button', { name: 'Show Story 1 of 3' }).getAttribute('aria-current')).toBe('true')
    fireEvent.click(third)
    expect(third.getAttribute('aria-current')).toBe('true')
    expect(screen.getByText('Story 3 of 3', { selector: 'p' })).toBeTruthy()
  })

  it('hides Next on a touch screen, where the swipe does the job', () => {
    render(<CardStepper label="Stories" cards={CARDS} nextLabel="Next story" />)
    expect(screen.getByRole('button', { name: 'Next story' }).className).toContain('pointer-coarse:hidden')
  })

  it('lets the next card peek in, and shows no pips or Next for a single card', () => {
    const { rerender } = render(<CardStepper label="Stories" cards={CARDS} />)
    expect(screen.getAllByRole('group')[0]?.className).toContain('w-[86%]')
    rerender(<CardStepper label="Stories" cards={CARDS.slice(0, 1)} />)
    expect(screen.getAllByRole('group')[0]?.className).toContain('w-full')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('plays the hint once under Strict Mode, and says when it has', () => {
    vi.useFakeTimers()
    const scrollBy = vi.fn()
    const original = HTMLElement.prototype.scrollBy
    HTMLElement.prototype.scrollBy = scrollBy as typeof original
    try {
      const onHinted = vi.fn()
      const { rerender } = render(<StrictMode><CardStepper label="Stories" cards={CARDS} hint onHinted={onHinted} /></StrictMode>)
      act(() => {
        vi.advanceTimersByTime(1500)
      })
      expect(scrollBy.mock.calls.map(call => (call[0] as ScrollToOptions).left)).toEqual([64, -64])
      expect(onHinted).toHaveBeenCalledOnce()

      // A re-render with a new callback does not play it again.
      rerender(<StrictMode><CardStepper label="Stories" cards={CARDS} hint onHinted={() => {}} /></StrictMode>)
      act(() => {
        vi.advanceTimersByTime(1500)
      })
      expect(scrollBy).toHaveBeenCalledTimes(2)
    }
    finally {
      HTMLElement.prototype.scrollBy = original
      vi.useRealTimers()
    }
  })
})
