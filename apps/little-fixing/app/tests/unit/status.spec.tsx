import type { Save } from '@ld/little-fixing-core'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { StatusLine } from '@/features/handheld/Status'
import { gameWith } from './page'

afterEach(cleanup)

function printer(patch: Partial<Save>, isNarrow: boolean) {
  render(<StatusLine save={gameWith(patch).getShown().save} isNarrow={isNarrow} />)
  const words = screen.getByTestId('printer').textContent
  cleanup()
  return words
}

describe('the line along the top of the handheld', () => {
  it('says less about an idle printer on the narrowest phones, where there is no room', () => {
    // 1. Set up: nothing printing
    // 2. Do one thing: read it on an ordinary phone, and on a narrow one
    const words = [false, true].map(isNarrow => printer({}, isNarrow))

    // 3. Check
    expect(words).toEqual(['Printer idle', 'Idle'])
  })

  it('squeezes the printer’s words and never the clock or your money', () => {
    // 1. Set up: a good deal of money
    // 2. Do one thing: draw it
    render(<StatusLine save={gameWith({ cash: 12480 }).getShown().save} isNarrow />)

    // 3. Check: the first and the last keep their size, and the one in the middle may be cut short
    const isKept = (name: string) => screen.getByTestId(name).classList.contains('shrink-0')
    expect([isKept('clock'), isKept('money')]).toEqual([true, true])
    expect(screen.getByTestId('printer').classList.contains('truncate')).toBe(true)
  })
})
