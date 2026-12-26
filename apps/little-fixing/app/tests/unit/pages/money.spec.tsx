import type { Save } from '@ld/little-fixing-core'
import type { AppPage } from '@/game/pages'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StatusLine } from '@/features/handheld/Status'
import { boxOf } from '../box'
import { standInCanvas } from '../canvas'
import { gameWith, openPage } from '../page'

beforeEach(() => {
  standInCanvas()
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }))
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

/** Late in the year, and in the evening of a good day. */
const RICH: Partial<Save> = { cash: 12480, day: 31, minute: 21 * 60, today: [{ what: 'posted', count: 34, money: 1052 }] }
const PAGES: AppPage[] = [{ kind: 'counter', seller: 'Pat' }, { kind: 'place', place: 'garage' }, { kind: 'bedtime' }]

describe('money', () => {
  it('has a comma once there are thousands of it, on every page that says how much you have', () => {
    // 1. Set up: £12,480 in your pocket
    // 2. Do one thing: read what you have, along the top of the handheld and on three pages
    render(<StatusLine save={gameWith(RICH).getShown().save} />)
    const alongTheTop = screen.getAllByText('£12,480')
    const onPages = PAGES.map((page) => {
      openPage(page, { save: RICH })
      const found = within(screen.getByRole('dialog')).getAllByText('£12,480')
      cleanup()
      return found.length
    })

    // 3. Check: all four are written the same way
    expect([alongTheTop.length, ...onPages]).toEqual([1, 1, 1, 1])
  })

  it('has one in what the day came to, and in what the orders will', () => {
    // 1. Set up: a day of parcels worth £1,052, and three boxes worth £1,500
    const boxes = Array.from({ length: 3 }, (_, index) => boxOf(`box-${index}`, ['gate-handle'], { pieces: [{ item: 'gate-handle', price: 500, isDone: false }] }))
    openPage({ kind: 'bedtime' }, { save: RICH })
    const day = screen.getByRole('list', { name: 'Today’s money' }).textContent
    cleanup()

    // 2. Do one thing: open the orders
    openPage({ kind: 'notebook' }, { save: { boxes } })
    fireEvent.click(screen.getByRole('radio', { name: 'Orders' }))

    // 3. Check: a comma in both
    expect(day).toBe('34 parcels posted+£1,052')
    expect(screen.getByText(/^They wait as long as it takes\./).textContent).toContain('£1,500 if')
  })
})
