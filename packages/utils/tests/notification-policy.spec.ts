import { describe, expect, it } from 'vitest'
import { canSendNow, isClockTime, isQuietAt, parseClockTime, planNotifications, quietWindow } from '../src/notifications/policy'

const utc = (iso: string) => Date.parse(`${iso}Z`)

describe('clock times and quiet hours', () => {
  it('reads HH:MM and nothing else', () => {
    expect(parseClockTime('00:00')).toBe(0)
    expect(parseClockTime('22:30')).toBe(22 * 60 + 30)
    expect(parseClockTime('23:59')).toBe(23 * 60 + 59)
    for (const bad of ['24:00', '7:00', '07:60', '', 'noon', 7])
      expect(isClockTime(bad), String(bad)).toBe(false)
  })

  it('takes whole hours or minutes, across midnight or not', () => {
    expect(quietWindow([22, 8])).toEqual([22 * 60, 8 * 60])
    const night = { start: '22:30', end: '07:15' }
    expect(isQuietAt(22 * 60 + 29, night)).toBe(false)
    expect(isQuietAt(22 * 60 + 30, night)).toBe(true)
    expect(isQuietAt(7 * 60 + 14, night)).toBe(true)
    expect(isQuietAt(7 * 60 + 15, night)).toBe(false)
    expect(isQuietAt(13 * 60, { start: '12:00', end: '14:00' })).toBe(true)
    expect(isQuietAt(15 * 60, { start: '12:00', end: '14:00' })).toBe(false)
    expect(isQuietAt(3 * 60, { start: '09:00', end: '09:00' })).toBe(false)
  })

  it('moves a device alert to the minute quiet hours end', () => {
    const at = (day: number, hour: number, minute = 0) => new Date(2026, 10, day, hour, minute).getTime()
    const [moved] = planNotifications([{ id: 1, type: 'a', at: at(8, 23), title: 'a', body: 'a' }], { now: at(8, 12), quietHours: { start: '22:30', end: '07:15' } })
    expect(moved.at).toBe(at(9, 7, 15))
  })
})

describe('canSendNow', () => {
  const base = { at: utc('2026-07-01T12:00:00'), timeZone: 'Europe/London', type: 'reminder', sentToday: 0 }

  it('allows a message by default in the daytime', () => {
    expect(canSendNow(base)).toEqual({ ok: true })
  })

  it('refuses a type the person switched off', () => {
    expect(canSendNow({ ...base, enabledTypes: ['activity'] })).toEqual({ ok: false, reason: 'disabled' })
    expect(canSendNow({ ...base, enabledTypes: ['activity', 'reminder'] })).toEqual({ ok: true })
  })

  it('judges quiet hours in the person\'s own zone', () => {
    // 12:00 UTC is 08:00 in New York in July: inside 22:00-08:30 there, daytime in London.
    const quietHours = { start: '22:00', end: '08:30' }
    expect(canSendNow({ ...base, quietHours, timeZone: 'America/New_York' })).toEqual({ ok: false, reason: 'quiet' })
    expect(canSendNow({ ...base, quietHours, timeZone: 'Europe/London' })).toEqual({ ok: true })
    // 21:30 UTC is 22:30 in London (BST): the default [22, 8] is quiet.
    expect(canSendNow({ ...base, at: utc('2026-07-01T21:30:00') })).toEqual({ ok: false, reason: 'quiet' })
    expect(canSendNow({ ...base, at: utc('2026-07-01T21:30:00'), quietHours: null })).toEqual({ ok: true })
  })

  it('stops at the daily cap', () => {
    expect(canSendNow({ ...base, sentToday: 2 })).toEqual({ ok: true })
    expect(canSendNow({ ...base, sentToday: 3 })).toEqual({ ok: false, reason: 'cap' })
    expect(canSendNow({ ...base, sentToday: 3, maxPerDay: 5 })).toEqual({ ok: true })
  })
})
