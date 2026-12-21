import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { RowAction } from '../../src'

describe('rowAction', () => {
  it('shows its action as a plain button, in reach of a keyboard and a screen reader', () => {
    const onAction = vi.fn()
    render(<RowAction actionLabel="Delete" onAction={onAction}><p>Monday</p></RowAction>)
    const button = screen.getByRole('button', { name: 'Delete' })
    button.focus()
    expect(document.activeElement).toBe(button)
    fireEvent.click(button)
    expect(onAction).toHaveBeenCalledTimes(1)
  })

  it('names the row it acts on when rows share a label', () => {
    render(
      <>
        <RowAction actionLabel="Delete" actionName="Delete Monday's note" onAction={() => {}}><p>Monday</p></RowAction>
        <RowAction actionLabel="Delete" actionName="Delete Tuesday's note" onAction={() => {}}><p>Tuesday</p></RowAction>
      </>,
    )
    expect(screen.getByRole('button', { name: 'Delete Monday\'s note' }).textContent).toBe('Delete')
    expect(screen.getByRole('button', { name: 'Delete Tuesday\'s note' })).toBeTruthy()
  })
})
