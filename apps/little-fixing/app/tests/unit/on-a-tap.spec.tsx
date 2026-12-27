import type { Save } from '@ld/little-fixing-core'
import type { AppPage } from '@/game/pages'
import { village } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { haptics } from '@/lib/feedback'
import { standInCanvas } from './canvas'
import { heldFrames } from './frames'
import { openPage } from './page'

/** The phone may tick when you press something. It never does by itself, whatever is happening on the page. */

let felt = 0
let frames: ReturnType<typeof heldFrames>
beforeEach(() => {
  felt = 0
  standInCanvas()
  frames = heldFrames()
  vi.spyOn(haptics, 'tick').mockImplementation(() => void felt++)
  vi.spyOn(haptics, 'buzz').mockImplementation(() => void felt++)
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const press = (...names: (string | RegExp)[]) => names.forEach(name => fireEvent.click(screen.getByRole('button', { name })))
const at = (day: number, hour: number): Partial<Save> => ({ day, minute: hour * 60 + 5, open: village.areas.map(({ id }) => id), hasTicket: true })
const bigDay = (day: string, thing?: string) => ({ kind: 'big-day', day, thing }) as AppPage

const PAGES: { name: string, page: AppPage, save: Partial<Save>, begin: () => void, isDone?: () => boolean }[] = [
  { name: 'a hand that sways at the hoopla', page: bigDay('fete', 'hoopla'), save: at(20, 13), begin: () => {} },
  { name: 'a ring in the air', page: bigDay('fete', 'hoopla'), save: at(20, 13), begin: () => press('Throw'), isDone: () => !screen.getByRole<HTMLButtonElement>('button', { name: 'Throw' }).disabled },
  { name: 'the tape along the cushion', page: bigDay('fete', 'length'), save: at(20, 13), begin: () => press('That’s my guess'), isDone: () => !screen.getByRole<HTMLButtonElement>('button', { name: 'On to the hoopla' }).disabled },
  { name: 'a heat of the regatta', page: bigDay('regatta'), save: at(27, 11), begin: () => press('Ready!', 'Let go!'), isDone: () => screen.queryByRole('button', { name: 'Next heat' }) !== null },
  { name: 'pancakes coming down on a walk', page: bigDay('pancake-race'), save: at(65, 11), begin() {
    press('Walk it')
    frames.pass(20, () => screen.queryByRole('button', { name: 'Flip it low' }) !== null)
    press('Flip it low')
  }, isDone: () => screen.queryByRole('button', { name: 'On you go' }) !== null },
]

describe('the phone', () => {
  it.each(PAGES)('does not tick by itself for $name', ({ page, save, begin, isDone }) => {
    // 1. Set up: the page, with whatever has to be pressed to begin it
    openPage(page, { save })
    begin()
    const before = felt

    // 2. Do one thing: press nothing, and let it all happen
    frames.pass(25, isDone)

    // 3. Check: whatever ticked, ticked under a thumb
    expect(isDone?.() ?? true).toBe(true)
    expect(felt).toBe(before)
  })
})
