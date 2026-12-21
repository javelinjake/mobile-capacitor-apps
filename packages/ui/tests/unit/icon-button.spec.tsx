import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ICON_NAMES, IconButton } from '../../src/icon-button'

describe('iconButton', () => {
  it('is named by its label, since the picture says nothing to a screen reader', () => {
    const onClick = vi.fn()
    render(<IconButton icon="share" label="Share who's played" onClick={onClick} />)
    const button = screen.getByRole('button', { name: 'Share who\'s played' })
    expect(button.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('is a full touch target whatever the picture\'s size', () => {
    render(<IconButton icon="info" label="How the table works" onClick={() => {}} />)
    const { className } = screen.getByRole('button', { name: 'How the table works' })
    expect(className).toContain('min-h-11')
    expect(className).toContain('min-w-11')
  })

  it('draws every picture in the set', () => {
    for (const icon of ICON_NAMES) {
      const { container, unmount } = render(<IconButton icon={icon} label={icon} onClick={() => {}} />)
      expect(container.querySelector('svg')?.childElementCount).toBeGreaterThan(0)
      unmount()
    }
  })
})
