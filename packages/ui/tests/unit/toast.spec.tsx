import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TOAST_MS, ToastProvider, useToast } from '../../src/toast'

function Pusher() {
  const toast = useToast()
  return (
    <>
      <button type="button" onClick={() => toast.push('Skipped: +63 tokens', 'success')}>Skip</button>
      <button type="button" onClick={() => toast.push('Saved')}>Save</button>
      <button type="button" onClick={() => toast.push('Offline', 'error')}>Fail</button>
    </>
  )
}

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
/** The toast on show in full, or null. */
const shown = () => document.querySelector<HTMLElement>('[data-toast]')
const region = () => document.querySelector<HTMLElement>('[data-toast-region]')!

describe('toastProvider', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('counts the same message pushed again as one toast, and keeps it for its last push', () => {
    render(<ToastProvider><Pusher /></ToastProvider>)
    for (let at = 0; at < 7; at++) press('Skip')
    expect(document.querySelectorAll('[data-toast]')).toHaveLength(1)
    expect(shown()?.textContent).toBe('Skipped: +63 tokens×7')
    expect(document.querySelectorAll('[data-toast-peek]')).toHaveLength(0)

    act(() => vi.advanceTimersByTime(TOAST_MS - 100))
    press('Skip')
    act(() => vi.advanceTimersByTime(TOAST_MS - 100))
    expect(shown()?.textContent).toBe('Skipped: +63 tokens×8')
    act(() => vi.advanceTimersByTime(200))
    expect(shown()).toBeNull()
  })

  it('shows the newest in full with at most two older ones peeking behind it', () => {
    render(<ToastProvider><Pusher /></ToastProvider>)
    press('Skip')
    press('Save')
    press('Fail')
    press('Save')
    // Save came again, so it is at the front; three others wait, two of them peeking.
    expect(document.querySelectorAll('[data-toast]')).toHaveLength(1)
    expect(shown()?.textContent).toBe('Saved×2')
    expect(document.querySelectorAll('[data-toast-peek]')).toHaveLength(2)

    // All pushed at once, so all go at once.
    act(() => vi.advanceTimersByTime(TOAST_MS))
    expect(shown()).toBeNull()
  })

  it('shows the one before when the newest goes first', () => {
    render(<ToastProvider><Pusher /></ToastProvider>)
    press('Fail')
    act(() => vi.advanceTimersByTime(1000))
    press('Save')
    act(() => vi.advanceTimersByTime(TOAST_MS - 1000))
    // Offline has gone; Saved is left alone.
    expect(shown()?.textContent).toBe('Saved')
    expect(document.querySelectorAll('[data-toast-peek]')).toHaveLength(0)
  })

  it('is one live region, there before any toast, so each toast is read once', () => {
    render(<ToastProvider><Pusher /></ToastProvider>)
    // Already in the page and listening before the first toast arrives.
    expect(region().getAttribute('aria-live')).toBe('polite')
    expect(region().getAttribute('aria-atomic')).toBe('true')
    expect(region().textContent).toBe('')

    press('Fail')
    press('Save')
    expect(region().textContent).toBe('Saved')
    // Nothing inside is a second live region: no status or alert role, no aria-live of its own.
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(region().querySelectorAll('[aria-live], [role]')).toHaveLength(0)
  })
})
