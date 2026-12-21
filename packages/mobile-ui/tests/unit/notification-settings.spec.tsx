import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { NotificationSettings } from '../../src/notification-settings'

const TYPES = [
  { id: 'daily', label: 'Daily questions', description: 'Once a day' },
  { id: 'nudges', label: 'Nudges' },
]

function setup(overrides: Partial<Parameters<typeof NotificationSettings>[0]> = {}) {
  const props = {
    types: TYPES,
    enabled: ['daily'],
    onToggle: vi.fn(),
    quietHours: { start: '22:00', end: '07:30' },
    onQuietHoursChange: vi.fn(),
    status: 'granted' as const,
    ...overrides,
  }
  render(<NotificationSettings {...props} />)
  return props
}

describe('notificationSettings', () => {
  it('shows a switch per type, reflecting and reporting changes', () => {
    const props = setup()
    const daily = screen.getByRole('switch', { name: 'Daily questions' }) as HTMLInputElement
    const nudges = screen.getByRole('switch', { name: 'Nudges' }) as HTMLInputElement
    expect(daily.checked).toBe(true)
    expect(nudges.checked).toBe(false)
    expect(daily.getAttribute('aria-describedby')).toBeTruthy()
    fireEvent.click(nudges)
    expect(props.onToggle).toHaveBeenCalledWith('nudges', true)
    fireEvent.click(daily)
    expect(props.onToggle).toHaveBeenCalledWith('daily', false)
  })

  it('asks for permission when not granted, and disables switches when blocked', () => {
    const onEnable = vi.fn()
    setup({ status: 'prompt', onEnable })
    fireEvent.click(screen.getByRole('button', { name: 'Turn on' }))
    expect(onEnable).toHaveBeenCalledOnce()
  })

  it('disables the switches when notifications are blocked', () => {
    setup({ status: 'denied' })
    expect(screen.getByText('Notifications are blocked')).toBeTruthy()
    expect((screen.getByRole('switch', { name: 'Nudges' }) as HTMLInputElement).disabled).toBe(true)
  })

  it('edits quiet hours in a sheet, and turns them off', () => {
    const props = setup()
    fireEvent.click(screen.getByRole('button', { name: /Quiet hours/ }))
    const dialog = screen.getByRole('dialog', { name: 'Quiet hours' })
    expect(document.activeElement).toBe(dialog)
    const from = screen.getByLabelText('From') as HTMLInputElement
    expect(from.value).toBe('22:00')
    fireEvent.change(from, { target: { value: '23:15' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(props.onQuietHoursChange).toHaveBeenCalledWith({ start: '23:15', end: '07:30' })
    expect(screen.queryByRole('dialog')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /Quiet hours/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Off' }))
    expect(props.onQuietHoursChange).toHaveBeenLastCalledWith(null)
  })

  it('closes the sheet with Escape', () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: /Quiet hours/ }))
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
