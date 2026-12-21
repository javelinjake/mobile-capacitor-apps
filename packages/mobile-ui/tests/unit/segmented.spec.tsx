import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { SegmentedControl } from '../../src/segmented'

const OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'Week' },
  { value: 'all', label: 'All-time' },
]

function Harness({ variant }: { variant?: 'pill' | 'blocks' }) {
  const [value, setValue] = useState('today')
  return <SegmentedControl label="Period" variant={variant} options={OPTIONS} value={value} onChange={setValue} />
}

describe('segmentedControl', () => {
  it('is a radio group with one tab stop, on the checked option', () => {
    render(<Harness />)
    expect(screen.getByRole('radiogroup', { name: 'Period' })).toBeTruthy()
    // It sets a value and owns no panels, so it must not claim to be tabs.
    expect(screen.queryByRole('tablist')).toBeNull()
    expect(screen.queryByRole('tab')).toBeNull()
    const radios = screen.getAllByRole('radio')
    expect(radios.map(radio => radio.tabIndex)).toEqual([0, -1, -1])
    expect(radios[0]?.getAttribute('aria-checked')).toBe('true')
    expect(radios[1]?.getAttribute('aria-checked')).toBe('false')
  })

  it('selects on a press', () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('radio', { name: 'Week' }))
    expect(screen.getByRole('radio', { name: 'Week' }).getAttribute('aria-checked')).toBe('true')
    expect(screen.getByRole('radio', { name: 'Today' }).getAttribute('aria-checked')).toBe('false')
  })

  it('moves and selects with the arrow keys, wrapping, and with Home and End', () => {
    render(<Harness variant="blocks" />)
    const option = (name: string) => screen.getByRole('radio', { name })
    fireEvent.keyDown(option('Today'), { key: 'ArrowRight' })
    expect(option('Week').getAttribute('aria-checked')).toBe('true')
    expect(document.activeElement).toBe(option('Week'))
    expect(option('Week').tabIndex).toBe(0)
    expect(option('Week').className).toContain('bg-primary')

    fireEvent.keyDown(option('Week'), { key: 'ArrowLeft' })
    fireEvent.keyDown(option('Today'), { key: 'ArrowLeft' })
    expect(option('All-time').getAttribute('aria-checked')).toBe('true')

    fireEvent.keyDown(option('All-time'), { key: 'Home' })
    expect(option('Today').getAttribute('aria-checked')).toBe('true')
    fireEvent.keyDown(option('Today'), { key: 'End' })
    expect(option('All-time').getAttribute('aria-checked')).toBe('true')

    // Up and Down too, as in any radio group.
    fireEvent.keyDown(option('All-time'), { key: 'ArrowDown' })
    expect(option('Today').getAttribute('aria-checked')).toBe('true')
    fireEvent.keyDown(option('Today'), { key: 'ArrowUp' })
    expect(option('All-time').getAttribute('aria-checked')).toBe('true')
  })
})
