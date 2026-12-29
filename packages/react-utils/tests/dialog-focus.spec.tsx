// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useRef, useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { closeTopDialog, useDialogFocus } from '../src/dialog-focus'

afterEach(cleanup)

function Harness({ isDisabled = false }: { isDisabled?: boolean }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useDialogFocus(open, ref, () => setOpen(false))
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Open</button>
      {open
        ? (
            <div ref={ref} role="dialog" aria-modal="true" tabIndex={-1}>
              <button type="button">First</button>
              <button type="button" data-autofocus disabled={isDisabled}>Preferred</button>
            </div>
          )
        : null}
    </>
  )
}

describe('useDialogFocus', () => {
  it('moves focus in on open, closes on Escape and gives focus back', () => {
    render(<Harness />)
    const opener = screen.getByRole('button', { name: 'Open' })
    opener.focus()
    fireEvent.click(opener)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Preferred' }))

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(opener)
  })

  it('moves focus to the dialog when the button it would go to is disabled, so Escape still closes it', () => {
    render(<Harness isDisabled />)
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    expect(document.activeElement).toBe(screen.getByRole('dialog'))
  })
})

describe('closeTopDialog', () => {
  it('closes the dialog on top and says so, then says there is nothing to close', () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))

    act(() => {
      expect(closeTopDialog()).toBe(true)
    })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(closeTopDialog()).toBe(false)
  })
})
