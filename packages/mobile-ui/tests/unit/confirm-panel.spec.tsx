import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { BottomSheet, ConfirmPanel } from '../../src'

describe('confirmPanel', () => {
  it('asks in place, and answers yes or no', () => {
    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    render(<ConfirmPanel title="End the game?" body="Everyone goes back to the lobby." confirmLabel="Yes, end it" tone="error" onConfirm={onConfirm} onCancel={onCancel} />)
    expect(screen.getByRole('alertdialog', { name: 'End the game?' })).toBeTruthy()
    expect(screen.getByText('Everyone goes back to the lobby.')).toBeTruthy()
    const yes = screen.getByRole('button', { name: 'Yes, end it' })
    expect(yes.className).toContain('btn-primary')
    fireEvent.click(yes)
    expect(onConfirm).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: 'No, go back' }))
    expect(onCancel).toHaveBeenCalledOnce()
  })

  it('moves focus to the safe answer when it appears, and back to the sheet when it goes', () => {
    function Sheet() {
      const [sure, setSure] = useState(false)
      return (
        <BottomSheet open title="Room" onClose={() => {}}>
          {sure
            ? <ConfirmPanel title="End the game?" confirmLabel="Yes, end it" onConfirm={() => {}} onCancel={() => setSure(false)} />
            : <button type="button" onClick={() => setSure(true)}>End game</button>}
        </BottomSheet>
      )
    }
    render(<Sheet />)
    const end = screen.getByRole('button', { name: 'End game' })
    end.focus()
    fireEvent.click(end)

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'No, go back' }))

    // Escape answers no, and closes only the question, not the sheet.
    fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' })
    expect(screen.queryByRole('alertdialog')).toBeNull()
    // The button that asked was replaced by the panel, so focus goes to the sheet rather than being lost.
    expect(document.activeElement).toBe(screen.getByRole('dialog', { name: 'Room' }))
  })
})
