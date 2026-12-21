import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { NumberLine, spreadRows } from '../../src/number-line'
import { Slider } from '../../src/slider'

describe('slider', () => {
  it('reads the value out, steps with the buttons and never leaves its range', () => {
    const onChange = vi.fn()
    const { rerender } = render(<Slider label="Your answer" value={50} min={0} max={60} step={5} format={value => `${value} min`} onChange={onChange} />)
    const range = screen.getByRole('slider', { name: 'Your answer' })
    expect(range.getAttribute('aria-valuetext')).toBe('50 min')
    fireEvent.click(screen.getByRole('button', { name: 'More: 55 min' }))
    expect(onChange).toHaveBeenLastCalledWith(55)
    fireEvent.change(range, { target: { value: '23' } })
    expect(onChange).toHaveBeenLastCalledWith(25)

    rerender(<Slider label="Your answer" value={60} min={0} max={60} step={5} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'More: 60' }))
    expect(onChange).toHaveBeenLastCalledWith(60)
  })

  it('counts steps from the bottom of its range, with no float noise', () => {
    const onChange = vi.fn()
    const { rerender } = render(<Slider label="Odd" value={1} min={1} max={9} step={2} onChange={onChange} />)
    fireEvent.change(screen.getByRole('slider', { name: 'Odd' }), { target: { value: '3' } })
    expect(onChange).toHaveBeenLastCalledWith(3)
    rerender(<Slider label="Tenths" value={0.2} min={0} max={1} step={0.1} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'More: 0.3' }))
    expect(onChange).toHaveBeenLastCalledWith(0.3)
  })

  it('does nothing when disabled', () => {
    const onChange = vi.fn()
    render(<Slider label="Locked" value={3} min={0} max={10} disabled onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Less: 2' }))
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe('numberLine', () => {
  it('keeps labels apart and on the line, as near their place as they can be', () => {
    expect(spreadRows([0, 0, 0], 10, 100)).toEqual([0, 10, 20])
    expect(spreadRows([0, 50, 95], 10, 100)).toEqual([0, 50, 90])
    expect(spreadRows([88, 90, 95], 10, 100)).toEqual([70, 80, 90])
  })

  it('lists the marks and guides smallest first, with what each says', () => {
    render(
      <NumberLine
        label="Everyone's taps"
        min={0}
        max={20}
        marks={[{ key: 'a', value: 12, label: 'Sam', detail: '12.0s' }, { key: 'b', value: 6, label: 'Priya', detail: '6.0s', tone: 'accent' }]}
        guides={[{ key: 'target', value: 7.5, label: 'Target 7.5s' }]}
      />,
    )
    expect(screen.getByRole('figure', { name: 'Everyone\'s taps' })).toBeTruthy()
    expect(screen.getAllByRole('listitem').map(item => item.textContent)).toEqual(['Priya6.0s', 'Target 7.5s', 'Sam12.0s'])
  })
})
