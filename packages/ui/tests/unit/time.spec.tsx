import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Countdown, formatClock, formatShort, isoDuration, TimerBar } from '../../src/time'

describe('formatClock', () => {
  it('is HH:MM:SS, rounding part seconds up', () => {
    expect(formatClock((4 * 3600 + 7 * 60 + 9) * 1000)).toBe('04:07:09')
    expect(formatClock(500)).toBe('00:00:01')
    expect(formatClock(0)).toBe('00:00:00')
    expect(formatClock(-5000)).toBe('00:00:00')
  })
})

describe('formatShort', () => {
  it('is hours and minutes from an hour up, m:ss under it', () => {
    expect(formatShort((3600 + 5 * 60) * 1000)).toBe('1h 05m')
    expect(formatShort(195_000)).toBe('3:15')
    expect(formatShort(9_000)).toBe('0:09')
    expect(formatShort(0)).toBe('0:00')
  })
})

describe('isoDuration', () => {
  it('is an ISO 8601 duration', () => {
    expect(isoDuration((2 * 3600 + 3 * 60 + 4) * 1000)).toBe('PT2H3M4S')
  })
})

describe('countdown', () => {
  it('shows the time left from the given now in a <time>', () => {
    render(<Countdown to={10_000_000} now={10_000_000 - 65_000} />)
    const time = screen.getByText('00:01:05')
    expect(time.tagName).toBe('TIME')
    expect(time.getAttribute('datetime')).toBe('PT0H1M5S')
  })

  it('uses the short format and calls onDone once at zero', () => {
    const onDone = vi.fn()
    const { rerender } = render(<Countdown to={100_000} now={40_000} format="short" onDone={onDone} />)
    expect(screen.getByText('1:00')).toBeTruthy()
    expect(onDone).not.toHaveBeenCalled()
    rerender(<Countdown to={100_000} now={100_000} format="short" onDone={onDone} />)
    rerender(<Countdown to={100_000} now={101_000} format="short" onDone={onDone} />)
    expect(screen.getByText('0:00')).toBeTruthy()
    expect(onDone).toHaveBeenCalledOnce()
  })
})

describe('timerBar', () => {
  it('shows the seconds in a timer and drains the bar', () => {
    const { container } = render(<TimerBar totalMs={30_000} remainingMs={19_000} />)
    expect(screen.getByRole('timer').textContent).toBe('0:19')
    expect(screen.getByText('Time left')).toBeTruthy()
    const fill = container.querySelector<HTMLElement>('[aria-hidden="true"] > div')
    expect(fill?.style.width).toBe(`${(19 / 30) * 100}%`)
    expect(fill?.className).toContain('bg-primary')
  })

  it('turns to the error colour under five seconds', () => {
    const { container } = render(<TimerBar totalMs={30_000} remainingMs={4_000} label="Hurry" />)
    expect(screen.getByRole('timer').className).toContain('text-error')
    expect(container.querySelector('[aria-hidden="true"] > div')?.className).toContain('bg-error')
  })
})
