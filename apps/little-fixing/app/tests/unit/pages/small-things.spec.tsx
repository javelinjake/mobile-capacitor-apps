import type { Save } from '@ld/little-fixing-core'
import { createDice, EVENING_FROM, find, oneLine, smallThing, smallWords, thinkingOf, village } from '@ld/little-fixing-core'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { PatchPicture } from '@/features/small-things/PatchPicture'
import { winterSave } from '../after-the-light'
import { standInCanvas } from '../canvas'
import { openPage } from '../page'

beforeEach(() => standInCanvas())
afterEach(cleanup)

const DAY = 71
const withOne = (id: string, patch: Partial<Save> = {}) => winterSave([], { day: DAY, small: { id, day: DAY, got: [], since: 0, came: { [id]: DAY }, done: {} }, ...patch })
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))

describe('the page with a patch on it', () => {
  const STREET = 'line-street'
  const open = () => {
    const page = openPage({ kind: 'one-line', thing: STREET }, { save: withOne(STREET) })
    const thing = smallThing(STREET)!
    if (thing.kind !== 'line')
      throw new Error('Not a patch')
    return { ...page, patch: oneLine.makePatch(createDice(page.shown().save, STREET), thing.size, thing.cells) }
  }
  const square = ({ x, y }: oneLine.Square) => screen.getByRole('button', { name: new RegExp(`^Row ${y + 1}, square ${x + 1},`) })

  it('is covered by pressing one square after another, and then it is done', () => {
    // 1. Set up: the high street, all ice but where you are standing
    const { shown, patch } = open()
    expect(screen.getAllByRole('button', { name: /, ice$/ })).toHaveLength(patch.way.length - 1)

    // 2. Do one thing: press every square, in an order that does it
    for (const next of patch.way.slice(1))
      fireEvent.click(square(next))

    // 3. Check: it says so, and only counts once you say you are done
    expect(screen.getByRole('status').textContent).toBe(smallWords.lineWords.covered)
    expect(shown().save.small.done).toEqual({})
    press('That’s it done')
    expect(shown().save.small.done).toEqual({ [STREET]: DAY })
  })

  it('can be done with the arrow keys, and an arrow only goes back the way you came', () => {
    // 1. Set up: the same patch, and which arrow goes from each square to the next
    const { patch } = open()
    const arrow = (from: oneLine.Square, to: oneLine.Square) => to.x > from.x ? 'ArrowRight' : to.x < from.x ? 'ArrowLeft' : to.y > from.y ? 'ArrowDown' : 'ArrowUp'
    const page = screen.getByRole('dialog')

    // 2. Do one thing: on two squares, back one, on one, and then all the rest
    const [one, two, three] = patch.way as [oneLine.Square, oneLine.Square, oneLine.Square]
    for (const key of [arrow(one, two), arrow(two, three), arrow(three, two), arrow(two, three)])
      fireEvent.keyDown(page, { key })
    const half = screen.getByRole('status').textContent
    patch.way.slice(3).forEach((next, index) => fireEvent.keyDown(page, { key: arrow(patch.way[index + 2]!, next) }))

    // 3. Check: three squares done after the first few, and then all of it
    expect(half).toBe(smallWords.lineWords.left(patch.way.length - 3))
    expect(screen.getByRole('status').textContent).toBe(smallWords.lineWords.covered)
  })

  it('is in the middle of the picture, whichever way it goes', () => {
    // 1. Set up: a patch that leaves out the last column and the first two rows of its square, on a page with 40 points for each
    const way = [2, 3, 4].flatMap(y => [0, 1, 2, 3].map(x => ({ x, y })))

    // 2. Do one thing: draw it
    render(<PatchPicture patch={{ size: 5, way }} line={way.slice(0, 1)} look={STREET} names={{ before: 'ice', after: 'gritted' }} box={{ width: 224, height: 224 }} ref={{ current: null }} onPress={() => {}} />)

    // 3. Check: it is moved over by half of the empty column, and up by both halves of the empty rows
    expect(screen.getByRole('group').style.translate).toBe('20px -40px')
  })

  it('can be done by somebody who only ever asks to be shown', () => {
    // 1. Set up: the patch
    const { patch } = open()

    // 2. Do one thing: ask, until there is nothing left to show
    for (let asked = 1; asked < patch.way.length; asked++)
      press(smallWords.lineWords.help)

    // 3. Check: all covered
    expect(screen.getByRole('status').textContent).toBe(smallWords.lineWords.covered)
  })
})

describe('the page for an evening', () => {
  const LEN = 'evening-len'
  const open = () => {
    const page = openPage({ kind: 'evening', thing: LEN }, { save: withOne(LEN, { minute: EVENING_FROM }) })
    return { ...page, rounds: thinkingOf.thinkOf(village, page.shown().save, createDice(page.shown().save, LEN)) }
  }
  const choice = (id: string) => screen.getByRole('button', { name: new RegExp(`^${find(village, id).name}(?: ?, not that one)?$`) })

  it('says one more thing after a wrong guess, and crosses it off', () => {
    // 1. Set up: the first of the evening, with one clue heard
    const { rounds: [first] } = open()
    const wrong = first!.options.find(id => id !== first!.answer)!
    const clue = (index: number) => smallWords.clueWords[first!.clues[index]!](thinkingOf.FACTS[first!.clues[index]!](village, first!.answer))
    screen.getByText(clue(0))
    expect(screen.queryByText(clue(1))).toBeNull()

    // 2. Do one thing: guess wrong
    fireEvent.click(choice(wrong))

    // 3. Check: nobody minds, there is a second clue, and it cannot be guessed again
    screen.getByText(smallWords.eveningWords.no)
    screen.getByText(clue(1))
    expect(choice(wrong).getAttribute('aria-disabled')).toBe('true')
  })

  it('goes round three times, and counts once it is time to go', () => {
    // 1. Set up: an evening, and what is being thought of
    const { shown, rounds } = open()

    // 2. Do one thing: get all three right
    for (const [index, { answer }] of rounds.entries()) {
      fireEvent.click(choice(answer))
      expect(shown().save.small.done).toEqual({})
      press(index === rounds.length - 1 ? smallWords.eveningWords.last : smallWords.eveningWords.next)
    }

    // 3. Check: an evening spent, and Len has the last word
    expect(rounds).toHaveLength(3)
    expect(shown().save.small.done).toEqual({ [LEN]: DAY })
    expect(shown().line?.words).toBe(smallWords.evenings[LEN]!.bye)
  })
})
