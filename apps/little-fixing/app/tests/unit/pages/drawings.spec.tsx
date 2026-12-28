import { givePresent, presentWords, takeAsPresent, village } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { standInCanvas } from '../canvas'
import { openPage } from '../page'

beforeEach(() => standInCanvas())
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const names = (list: string) => within(screen.getByRole('list', { name: list })).getAllByRole('button').map(button => button.textContent)

describe('the page of drawings', () => {
  it('has only the ones you have, and says where each of them has got to', () => {
    // 1. Set up: three drawings, with two bees made and one of them in silk
    openPage({ kind: 'drawings' }, { save: { designs: ['toast-rack', 'bee', 'rubber-chicken'], stock: { 'bee': 1, 'bee in silk': 1 } } })

    // 2. Do one thing: read the list
    const list = names('Drawings')

    // 3. Check: three, with no gaps for the ones you have not found, and what there is one of comes first
    expect(list).toEqual(['Bee2 in the box', 'Toast rackNot made yet', 'Rubber chickenNot made yet'])
  })

  it('puts what somebody has had from you at the bottom, so the top is always what there is to do', () => {
    // 1. Set up: three drawings, the first of them given to Arthur already and the last in the box
    openPage({ kind: 'drawings' }, { save: { designs: ['toast-rack', 'bee', 'rubber-chicken'], presents: { Arthur: 5 }, stock: { 'rubber-chicken': 1 } } })

    // 2. Do one thing: read the list
    const list = names('Drawings')

    // 3. Check: the one to give, the one to make, and the one that is done
    expect(list).toEqual(['Rubber chicken1 in the box', 'BeeNot made yet', 'Toast rackArthur has one'])
  })

  it('puts the one you choose under your arm, and takes it back again', () => {
    // 1. Set up: a plain bee and a silk one, on the page about bees
    const { shown } = openPage({ kind: 'drawings' }, { save: { designs: ['bee'], stock: { 'bee': 1, 'bee in silk': 1 } } })
    press(/^Bee/)
    press('Silk, 1')

    // 2. Do one thing: take it, and then put it back
    press('Take one to give')
    const taken = shown().save
    const said = screen.getByRole('region', { name: 'Under your arm' }).textContent
    press('Put it back')

    // 3. Check: the silk one and not the plain one, and nothing is lost by changing your mind
    expect([taken.giving.underArm, taken.stock]).toEqual(['bee in silk', { bee: 1 }])
    expect(said).toMatch(/^Bee in silk/)
    expect(shown().save.stock).toEqual({ 'bee': 1, 'bee in silk': 1 })
    expect(screen.queryByRole('region', { name: 'Under your arm' })).toBeNull()
  })

  it('shows the look you have chosen as chosen, and only that one', () => {
    // 1. Set up: a plain bee and a silk one, on the page about bees, where the plain one is chosen to begin with
    openPage({ kind: 'drawings' }, { save: { designs: ['bee'], stock: { 'bee': 1, 'bee in silk': 1 } } })
    press(/^Bee/)
    const chosen = () => within(screen.getByRole('list', { name: 'Which one to take' })).getAllByRole('button', { pressed: true }).map(button => button.textContent)
    const before = chosen()

    // 2. Do one thing: choose the silk one
    press('Silk, 1')

    // 3. Check: one was chosen, and then the other instead of it
    expect(before).toHaveLength(1)
    expect(before).not.toEqual(['Silk, 1'])
    expect(chosen()).toEqual(['Silk, 1'])
  })

  it('offers nothing to take when there is none made', () => {
    // 1. Set up: a drawing and an empty box
    openPage({ kind: 'drawings' }, { save: { designs: ['bee'] } })

    // 2. Do one thing: look at it
    press(/^Bee/)

    // 3. Check: only the way back, and where to make one
    expect(screen.queryByRole('button', { name: 'Take one to give' })).toBeNull()
    screen.getByText(/None in the box/)
  })

  it('keeps what people let slip until they have it, and then where it went', () => {
    // 1. Set up: Joyce and Len have both let something slip
    const heard = { designs: ['bee', 'tiny-tram'], stock: { 'bee in silk': 1 }, giving: { underArm: null, heard: ['Joyce', 'Len'], tried: {} } }
    const { session } = openPage({ kind: 'drawings' }, { save: heard as never })
    const before = [presentWords.Joyce!, presentWords.Len!].map(({ hint }) => screen.queryByText(`“${hint}”`) !== null)

    // 2. Do one thing: give Joyce a bee in silk
    act(() => session.act(save => ({ save: givePresent(village, takeAsPresent(village, save, 'bee in silk'), 'Joyce'), says: [] }), true))

    // 3. Check: hers has gone, his has not, and there is a line that says where the bee is
    expect(before).toEqual([true, true])
    expect(screen.queryByText(`“${presentWords.Joyce!.hint}”`)).toBeNull()
    screen.getByText(`“${presentWords.Len!.hint}”`)
    screen.getByText(/^The bee in silk\. /)
  })
})
