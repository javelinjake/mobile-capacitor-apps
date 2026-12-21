import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ScreenDialog } from '../../src'

describe('screenDialog', () => {
  it('is a named modal over the whole screen, with focus moved into it', () => {
    render(<ScreenDialog open title="Live moment"><button type="button">Take it</button></ScreenDialog>)
    const dialog = screen.getByRole('dialog', { name: 'Live moment' })
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(dialog.className).toContain('fixed')
    expect(dialog.contains(document.activeElement)).toBe(true)
  })

  it('has no close button, and Escape only closes it when asked to', () => {
    const { rerender } = render(<ScreenDialog open title="Live moment"><span>Choose</span></ScreenDialog>)
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull()
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.getByRole('dialog')).toBeTruthy()

    const onClose = vi.fn()
    rerender(<ScreenDialog open title="Live moment" onClose={onClose}><span>Choose</span></ScreenDialog>)
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('draws nothing while closed', () => {
    render(<ScreenDialog open={false} title="Live moment"><span>Choose</span></ScreenDialog>)
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
