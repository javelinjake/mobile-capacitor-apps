import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmDialog } from '../../src/primitives'
import { ToastProvider, useToast } from '../../src/toast'

describe('confirmDialog', () => {
  it('starts on Cancel and cancels on Escape', () => {
    const onCancel = vi.fn()
    render(<ConfirmDialog open title="Leave?" body="Sure?" confirmLabel="Leave" onConfirm={() => {}} onCancel={onCancel} />)
    expect(screen.getByRole('dialog', { name: 'Leave?' })).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancel' }))
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(onCancel).toHaveBeenCalledOnce()
  })

  it('keeps clear of the safe areas with the shared --safe-* insets', () => {
    render(<ConfirmDialog open title="Leave?" body="Sure?" confirmLabel="Leave" onConfirm={() => {}} onCancel={() => {}} />)
    const overlay = screen.getByRole('dialog').parentElement!
    expect(overlay.style.paddingTop).toBe('calc(1rem + var(--safe-top, 0px))')
    expect(overlay.style.paddingBottom).toBe('calc(1rem + var(--safe-bottom, 0px))')
  })

  it('is drawn at the top of the page, so a moved or animated parent cannot box it in', () => {
    const { container } = render(
      <div style={{ transform: 'translateY(0)' }}>
        <ConfirmDialog open title="Leave?" body="Sure?" confirmLabel="Leave" onConfirm={() => {}} onCancel={() => {}} />
      </div>,
    )
    const overlay = screen.getByRole('dialog').parentElement!
    expect(overlay.parentElement).toBe(document.body)
    expect(container.contains(overlay)).toBe(false)
  })
})

describe('toastProvider', () => {
  it('keeps toasts clear of the safe areas with the shared --safe-* insets', () => {
    function Push() {
      const toast = useToast()
      return <button type="button" onClick={() => toast.push('Saved')}>Push</button>
    }
    const { container } = render(<ToastProvider><Push /></ToastProvider>)
    fireEvent.click(screen.getByRole('button', { name: 'Push' }))
    const region = container.querySelector<HTMLElement>('[aria-live="polite"]')!
    expect(region.textContent).toBe('Saved')
    expect(region.style.paddingTop).toBe('var(--safe-top, 0px)')
    expect(region.style.paddingRight).toBe('var(--safe-right, 0px)')
  })
})
