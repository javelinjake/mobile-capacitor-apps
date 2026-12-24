import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SwitchRow } from '../../src/settings'

describe('switchRow', () => {
  it('can look like a tick box, and still reads out as a switch with its description', () => {
    const onChange = vi.fn()
    render(<ul><SwitchRow look="tick" label="Large print" description="Motions at 26 points" checked={false} onChange={onChange} /></ul>)
    const row = screen.getByRole('switch', { name: 'Large print', description: 'Motions at 26 points' })
    expect(row.className).toContain('checkbox')
    fireEvent.click(row)
    expect(onChange).toHaveBeenCalledWith(true)
  })
})
