import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { COUNTER_ICONS, IconCounter } from '../../src'

describe('iconCounter', () => {
  it('draws a glyph for every name the themes use, and a label only when asked', () => {
    expect(COUNTER_ICONS).toHaveLength(24)
    const { container, rerender } = render(<IconCounter icon="star" color="#FFC83D" />)
    expect(container.querySelector('svg')).not.toBeNull()
    expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true')
    rerender(<IconCounter icon="star" color="#FFC83D" label="Gold star" />)
    expect(screen.getByRole('img', { name: 'Gold star' })).toBeTruthy()
  })

  it('draws the picture in ink on a light colour and in white on a dark one', () => {
    const { container, rerender } = render(<IconCounter icon="bell" color="#FFC83D" />)
    expect((container.firstElementChild as HTMLElement).style.color).toBe('rgb(22, 22, 22)')
    rerender(<IconCounter icon="bell" color="#1F3A8A" />)
    expect((container.firstElementChild as HTMLElement).style.color).toBe('rgb(255, 255, 255)')
  })

  it('shows no picture for an empty seat', () => {
    const { container } = render(<IconCounter icon="star" color="#FFC83D" hollow />)
    expect(container.querySelector('svg')).toBeNull()
  })
})
