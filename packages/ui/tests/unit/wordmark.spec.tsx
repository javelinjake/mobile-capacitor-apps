import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { fittedTextSize, Wordmark } from '../../src/wordmark'

const tileOf = (element: HTMLElement) => element.querySelector<HTMLElement>('[data-wordmark-tile]')!

describe('wordmark', () => {
  it('keeps the name as written for a screen reader, and sets it in capitals with CSS', () => {
    render(<Wordmark name="Roomsnug" size="lg" as="h1" />)
    const heading = screen.getByRole('heading', { level: 1, name: 'Roomsnug' })
    expect(tileOf(heading).className).toContain('uppercase')
  })

  it('sizes the text in rem and everything else in em, so it scales as one piece', () => {
    const { container } = render(<Wordmark name="Roomsnug" size="lg" />)
    const root = container.firstElementChild as HTMLElement
    expect(root.className).toContain('text-[2.875rem]')
    // The clear space round the tile is half the text size.
    expect(root.className).toContain('p-[0.5em]')
    const tile = tileOf(root)
    expect(tile.className).toContain('px-[0.38em]')
    expect(tile.className).toContain('py-[0.28em]')
    expect(tile.style.boxShadow).toBe('0.14em 0.14em 0 var(--ld-wordmark-shadow, var(--color-primary))')
    expect(tile.style.transform).toBe('rotate(-3deg)')
  })

  it('has a shadow at lg and md, none at sm, and eases the tilt when small', () => {
    const { container, rerender } = render(<Wordmark name="Roomsnug" size="md" />)
    expect(tileOf(container.firstElementChild as HTMLElement).style.boxShadow).not.toBe('')
    rerender(<Wordmark name="Roomsnug" size="sm" />)
    const small = tileOf(container.firstElementChild as HTMLElement)
    expect(small.style.boxShadow).toBe('')
    expect(small.style.transform).toBe('rotate(-2deg)')
    rerender(<Wordmark name="Roomsnug" size="sm" shadow />)
    expect(tileOf(container.firstElementChild as HTMLElement).style.boxShadow).not.toBe('')
  })

  it('shrinks to the space it has, never below 16px, and leaves a logo that fits alone', () => {
    // 46px text makes a logo 384px wide; the screen gives it 335px.
    expect(fittedTextSize(46, 384, 335)).toBe(40)
    // At 200% text size the same logo is 768px wide.
    expect(fittedTextSize(92, 768, 335)).toBe(40)
    expect(fittedTextSize(22, 400, 100)).toBe(16)
    expect(fittedTextSize(46, 300, 335)).toBeNull()
    expect(fittedTextSize(46, 335, 335)).toBeNull()
    // Nothing to measure yet (not laid out): leave it alone.
    expect(fittedTextSize(Number.NaN, 0, 0)).toBeNull()
    expect(fittedTextSize(46, 384, 0)).toBeNull()
  })

  it('drops the shadow and outlines the tile on a dark ground', () => {
    const { container } = render(<Wordmark name="Roomsnug" size="lg" onDark />)
    const tile = tileOf(container.firstElementChild as HTMLElement)
    expect(tile.style.boxShadow).toBe('')
    expect(tile.style.outline).toContain('3px solid')
  })
})
