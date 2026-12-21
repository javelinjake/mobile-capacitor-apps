import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { IntroSteps } from '../../src/intro-steps'

const STEPS = [
  { id: 'five', title: 'Five a day', body: <p>Five questions.</p> },
  { id: 'cheap', title: 'Rare is cheap', body: <p>The obvious answer costs the most.</p> },
  { id: 'win', title: 'Lowest spend wins', body: <p>Your five add up.</p> },
]

describe('introSteps', () => {
  it('shows one card at a time and finishes on the last card\'s own button', () => {
    const onDone = vi.fn()
    render(<IntroSteps label="How to play" steps={STEPS} doneLabel="Play" onDone={onDone} />)
    expect(screen.getByRole('region', { name: 'How to play' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Five a day' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Rare is cheap' })).toBeNull()
    expect(screen.getByRole('img', { name: 'Card 1 of 3' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    // The new card is read from its title.
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Rare is cheap' }))
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByRole('heading', { name: 'Lowest spend wins' })).toBeTruthy()
    expect(onDone).not.toHaveBeenCalled()

    // The last card has the action and nothing to skip.
    expect(screen.queryByRole('button', { name: 'Skip' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    expect(onDone).toHaveBeenCalledOnce()
  })

  it('can be skipped from any card before the last', () => {
    const onDone = vi.fn()
    render(<IntroSteps label="How to play" steps={STEPS} onDone={onDone} />)
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    expect(onDone).toHaveBeenCalledOnce()
  })

  it('keeps its buttons in a footer outside the scrolling card', () => {
    render(<IntroSteps label="How to play" steps={STEPS} onDone={() => {}} />)
    expect(screen.getByRole('main').contains(screen.getByRole('button', { name: 'Next' }))).toBe(false)
  })
})
