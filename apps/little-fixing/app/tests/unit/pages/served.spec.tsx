import type { Save } from '@ld/little-fixing-core'
import { village } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mainButton } from '@/features/buttons/main-button'
import { openPage } from '../page'

beforeEach(() => void vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null))
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

/** The second day, with the gate mended, when Pat’s letterbox flap has gone. */
const GATE = { 'gate-handle': { day: 1, plastic: 'ASA' as const, pieces: 1 } }
const atPats = (save: Partial<Save> = {}) => openPage({ kind: 'served', seller: 'Pat' }, { save: { day: 2, cash: 40, open: ['home', 'street'], fitted: GATE, ...save } })
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const main = () => mainButton(screen.getByRole('dialog'), 1000)?.textContent

describe('the choice at a counter', () => {
  it('goes to the shop on a second A, when nobody has anything to tell you', () => {
    // 1. Set up: at Pat’s, when you have already heard about the van, and everything Pat has to mend
    const { shown } = atPats({ seen: ['pats-van'], asked: village.parts.filter(({ who }) => who === 'Pat').map(({ id }) => id) })
    const button = main()

    // 2. Do one thing: press what A presses
    press('See what’s for sale')

    // 3. Check: that is what is for sale
    expect(button).toBe('See what’s for sale')
    expect(shown().page).toEqual({ kind: 'counter', seller: 'Pat' })
  })

  it('is a word with them on a second A, when they have something to tell you', () => {
    // 1. Set up: at Pat’s, and you have not heard about the flap yet
    const { shown } = atPats()
    const button = main()

    // 2. Do one thing: press what A presses
    press('Talk to Pat')

    // 3. Check: the page has gone and Pat is talking
    expect(button).toBe('Talk to Pat')
    expect(shown().page).toBeNull()
    expect(shown().line?.who).toBe('Pat')
  })
})
