import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Meter, StatTile, StepPips } from '../../src/indicators'
import { Ticker } from '../../src/ticker'

describe('stepPips', () => {
  it('collapses a long row into a count and a bar', () => {
    const states = Array.from({ length: 20 }, (_, i) => (i < 12 ? 'done' : 'todo') as 'done' | 'todo')
    const { container } = render(<StepPips label="12 of 20 played" collapseAfter={8} states={states} />)
    expect(screen.getByRole('img', { name: '12 of 20 played' })).toBeTruthy()
    expect(container.textContent).toBe('12/20')
    expect(container.querySelectorAll('[data-state]')).toHaveLength(0)
  })

  it('is one image named by its label, with a pip per state', () => {
    render(<StepPips label="Question 2 of 5" states={['done', 'current', 'todo', 'todo', 'error']} />)
    const pips = screen.getByRole('img', { name: 'Question 2 of 5' })
    expect(pips.children).toHaveLength(5)
    expect(pips.children[1]?.getAttribute('data-state')).toBe('current')
  })
})

describe('meter', () => {
  it('exposes its value, range and text', () => {
    render(<Meter label="Premier League" value={12} max={10} valueText="10 of 10" />)
    const meter = screen.getByRole('meter', { name: 'Premier League' })
    expect(meter.getAttribute('aria-valuenow')).toBe('10')
    expect(meter.getAttribute('aria-valuemax')).toBe('10')
    expect(meter.getAttribute('aria-valuetext')).toBe('10 of 10')
  })
})

describe('statTile', () => {
  it('shows a label and a value', () => {
    render(<StatTile label="Played" value={42} />)
    expect(screen.getByText('Played')).toBeTruthy()
    expect(screen.getByText('42')).toBeTruthy()
  })
})

describe('ticker', () => {
  it('gives screen readers the items once, and hides the moving copy', () => {
    render(<Ticker label="Latest" items={['One', 'Two']} />)
    const region = screen.getByRole('region', { name: 'Latest' })
    expect(screen.getAllByRole('listitem').map(item => item.textContent)).toEqual(['One', 'Two'])
    const marquee = region.querySelector('.ld-marquee')
    expect(marquee?.getAttribute('aria-hidden')).toBe('true')
    expect(marquee?.textContent).toContain('One · Two')
  })

  it('renders nothing with no items', () => {
    const { container } = render(<Ticker label="Latest" items={[]} />)
    expect(container.innerHTML).toBe('')
  })
})
