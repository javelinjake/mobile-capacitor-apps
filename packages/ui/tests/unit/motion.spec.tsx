import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Reveal, Stagger, staggerDelay } from '../../src/motion'

describe('staggerDelay', () => {
  it('adds one step per index after the start', () => {
    expect(staggerDelay(0)).toBe(0)
    expect(staggerDelay(3)).toBe(240)
    expect(staggerDelay(2, 50, 100)).toBe(200)
    expect(staggerDelay(-1, 50, 100)).toBe(100)
    expect(staggerDelay(200, 40, 0, 480)).toBe(480)
    expect(staggerDelay(5, 40, 100, 480)).toBe(300)
  })
})

describe('stagger', () => {
  it('gives each child the animation class and an increasing delay, keeping its own class', () => {
    render(
      <Stagger motion="slide" step={100} start={50}>
        <div className="row">A</div>
        <div className="row">B</div>
        {null}
        text
      </Stagger>,
    )
    const a = screen.getByText('A')
    const b = screen.getByText('B')
    expect(a.className).toBe('row ld-slide')
    expect(a.style.getPropertyValue('--ld-delay')).toBe('50ms')
    expect(b.style.getPropertyValue('--ld-delay')).toBe('150ms')
    const wrapped = screen.getByText('text')
    expect(wrapped.tagName).toBe('SPAN')
    expect(wrapped.style.getPropertyValue('--ld-delay')).toBe('250ms')
  })
})

describe('reveal', () => {
  it('renders the chosen element with the motion class and delay', () => {
    render(<Reveal motion="pop" as="li" delay={120}>Hi</Reveal>)
    const item = screen.getByText('Hi')
    expect(item.tagName).toBe('LI')
    expect(item.classList.contains('ld-pop')).toBe(true)
    expect(item.style.getPropertyValue('--ld-delay')).toBe('120ms')
  })
})
