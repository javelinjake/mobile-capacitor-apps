// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useRef, useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { useDialogFocus } from '../src/dialog-focus'

afterEach(cleanup)

function Harness() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useDialogFocus(open, ref, () => setOpen(false))
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Open</button>
      {open
        ? (
            <div ref={ref} role="dialog" tabIndex={-1}>
              <button type="button">First</button>
              <button type="button" data-autofocus>Preferred</button>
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
})
