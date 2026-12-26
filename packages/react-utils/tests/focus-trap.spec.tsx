// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useRef, useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { useDialogFocus } from '../src/dialog-focus'

afterEach(cleanup)

function Dialog({ name, onClose, children }: { name: string, onClose: () => void, children?: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useDialogFocus(true, ref, onClose)
  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label={name} tabIndex={-1}>
      <button type="button">{`${name} first`}</button>
      <button type="button" disabled>{`${name} disabled`}</button>
      <button type="button">{`${name} last`}</button>
      {children}
    </div>
  )
}

function Page({ nested = false }: { nested?: boolean }) {
  const [open, setOpen] = useState(false)
  const [inner, setInner] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Open</button>
      <button type="button">Behind</button>
      {open
        ? (
            <Dialog name="Sheet" onClose={() => setOpen(false)}>
              {nested ? <button type="button" onClick={() => setInner(true)}>More</button> : null}
            </Dialog>
          )
        : null}
      {inner ? <Dialog name="Confirm" onClose={() => setInner(false)} /> : null}
    </>
  )
}

const tab = (shiftKey = false) => fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Tab', shiftKey })

describe('useFocusTrap through useDialogFocus', () => {
  it('wraps Tab and Shift+Tab inside the open dialog', () => {
    render(<Page />)
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    const first = screen.getByRole('button', { name: 'Sheet first' })
    const last = screen.getByRole('button', { name: 'Sheet last' })

    last.focus()
    tab()
    expect(document.activeElement).toBe(first)

    tab(true)
    expect(document.activeElement).toBe(last)
  })

  it('wraps past controls that Tab cannot land on: one that is out of sight, and one taken out of the order', () => {
    function Sheet() {
      const ref = useRef<HTMLDivElement>(null)
      useDialogFocus(true, ref, () => {})
      return (
        <div ref={ref} role="dialog" aria-modal="true" aria-label="Sheet" tabIndex={-1}>
          <span style={{ visibility: 'hidden' }}><button type="button">Not yet</button></span>
          <button type="button">First</button>
          <button type="button">Last</button>
          <button type="button" tabIndex={-1}>Only by pointer</button>
          <button type="button" style={{ visibility: 'hidden' }}>Not now</button>
        </div>
      )
    }
    render(<Sheet />)
    screen.getByText('Last').focus()

    tab()
    expect(document.activeElement).toBe(screen.getByText('First'))
    tab(true)
    expect(document.activeElement).toBe(screen.getByText('Last'))
  })

  it('brings focus back when it lands outside the dialog', () => {
    render(<Page />)
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    screen.getByRole('button', { name: 'Behind' }).focus()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Sheet first' }))
  })

  it('lets only the newest dialog trap, and hands back to the one under it', () => {
    render(<Page nested />)
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    const more = screen.getByRole('button', { name: 'More' })
    more.focus()
    fireEvent.click(more)

    const confirmLast = screen.getByRole('button', { name: 'Confirm last' })
    confirmLast.focus()
    tab()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Confirm first' }))

    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Confirm' }), { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Confirm' })).toBeNull()
    expect(document.activeElement).toBe(more)

    // The sheet traps again: More is its last control.
    tab()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Sheet first' }))
  })

  it('releases focus when the dialog closes', () => {
    render(<Page />)
    const opener = screen.getByRole('button', { name: 'Open' })
    opener.focus()
    fireEvent.click(opener)
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(document.activeElement).toBe(opener)
    screen.getByRole('button', { name: 'Behind' }).focus()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Behind' }))
  })
})
