import type { CustomerView, Held, StallView } from '@ld/flea-market-core'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { pointAt } from '@/features/stall/guide'
import { HaggleSheet } from '@/features/stall/HaggleSheet'
import { aboutThing, whatNext } from '@/features/stall/words'

const PAT: CustomerView = {
  id: 4,
  who: 'pat',
  wants: { line: 2, step: 3 },
  usual: 20,
  offer: 9,
  cameUp: 0,
  says: 'I’m only in here because it’s raining.',
  isCross: false,
  goesLeft: 7,
  readyAt: 2,
  slider: { least: 10, most: 48, start: 24, step: 1 },
}

function stallWith(board: ([number, number] | null)[], here: (CustomerView | null)[] = [null, null, null]): StallView {
  const held = board.map((thing, at): Held | null => thing && { id: at + 1, line: thing[0], step: thing[1] })
  return { number: 1, takings: 0, van: 30, board: [...held, ...Array.from({ length: 21 - held.length }, () => null)], boxes: 4, here, sold: 0, walked: 0, isUntouched: false }
}

afterEach(cleanup)

describe('haggling', () => {
  const draw = (customer: CustomerView, isKnown = false, hasButtons = false) => {
    const [onAsk, onTake, onLeave] = [vi.fn(), vi.fn(), vi.fn()]
    render(<HaggleSheet customer={customer} isKnown={isKnown} hasButtons={hasButtons} onAsk={onAsk} onTake={onTake} onLeave={onLeave} />)
    return { onAsk, onTake, onLeave }
  }

  // The rules give every screen a `CustomerView`, which has no top price in it (core/tests/secrets.spec.ts). This is the
  // other half: even handed one by mistake, there is nothing here that would show it.
  it('draws two people the same when all that differs is the most they would pay', () => {
    draw({ ...PAT, top: 12, patience: 1 } as CustomerView)
    const mean = document.body.innerHTML
    cleanup()
    draw({ ...PAT, top: 48, patience: 9 } as CustomerView)
    const generous = document.body.innerHTML
    const withoutIds = (html: string) => html.replace(/_r_\w+_/g, '')
    expect(withoutIds(mean)).toBe(withoutIds(generous))
  })

  it('asks for what the slider says, and takes what is offered', () => {
    const { onAsk, onTake } = draw(PAT)
    fireEvent.change(screen.getByRole('slider', { name: 'Your price' }), { target: { value: '31' } })
    fireEvent.click(screen.getByRole('button', { name: 'Ask for £31' }))
    expect(onAsk).toHaveBeenCalledExactlyOnceWith(31)
    fireEvent.click(screen.getByRole('button', { name: 'Take £9' }))
    expect(onTake).toHaveBeenCalledOnce()
  })

  it('goes up and down a pound at a time with buttons, and no further than the slider would', () => {
    draw({ ...PAT, slider: { least: 10, most: 25, start: 24, step: 1 } }, false, true)
    fireEvent.click(screen.getByRole('button', { name: 'A pound more' }))
    expect(screen.getByRole('button', { name: 'Ask for £25' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'A pound more' }).hasAttribute('disabled')).toBe(true)
  })

  it('says what they’re like only once you’ve sold to them', () => {
    draw(PAT)
    expect(screen.queryByText(/Pays well in the end/)).toBeNull()
    cleanup()
    draw(PAT, true)
    expect(screen.getByText(/Pays well in the end/)).toBeTruthy()
  })
})

describe('the first day', () => {
  const [new_, made, sold] = [{ hasMade: false, hasSold: false }, { hasMade: true, hasSold: false }, { hasMade: true, hasSold: true }]
  const jas: CustomerView = { ...PAT, who: 'jas', wants: { line: 0, step: 1 }, readyAt: null }

  it('points at the van, then a pair, then whoever wants it, and then at nothing', () => {
    expect(pointAt(stallWith([]), new_)).toEqual({ kind: 'van' })
    expect(pointAt(stallWith([[0, 0], [1, 0], [0, 0]]), new_)).toEqual({ kind: 'pair', from: 0, to: 2 })
    expect(pointAt(stallWith([[0, 1]], [null, { ...jas, readyAt: 0 }, null]), made)).toEqual({ kind: 'customer', place: 1 })
    expect(pointAt(stallWith([[0, 1]], [null, { ...jas, readyAt: 0 }, null]), sold)).toBeNull()
  })

  it('picks the pair somebody is waiting for, and says so', () => {
    const view = stallWith([[1, 0], [1, 0], [0, 0], [0, 0]], [jas, null, null])
    expect(pointAt(view, new_)).toEqual({ kind: 'pair', from: 2, to: 3 })
    expect(whatNext(view, new_)).toBe('Two teaspoons make a teacup. Jas wants one.')
  })

  it('says what a thing is worth and what two of them make', () => {
    expect(aboutThing({ line: 0, step: 1 })).toBe('Teacup. Usually £3. Two make a milk jug.')
    expect(aboutThing({ line: 0, step: 5 })).toBe('Silver service. Usually £125.')
  })
})
