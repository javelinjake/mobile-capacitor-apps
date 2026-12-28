import type { AppPage } from '@/game/pages'
import { bestWay, find, plateSize, village } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { newGame } from '@/game/store'
import { standInCanvas } from '../canvas'
import { FingerEvent } from '../finger'
import { openPage } from '../page'

const SPACERS = 'hive-spacers'
const FULL = { PLA: 9, PETG: 9, TPU: 9, ASA: 9, Nylon: 9 }
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const pieces = () => screen.getAllByRole('button', { name: /^Piece \d\./ })
const takes = () => screen.getByTestId('takes').textContent

/** At the plate for something in pieces. The hive spacers are four, with nothing settled about them but how much room they need. */
function atThePlate(part = SPACERS) {
  const page: AppPage = { kind: 'bench', part, skill: 'plate', at: { printer: 'printer-1' } }
  return openPage(page, { save: { spools: FULL, asked: [part], measured: [part], settled: { [part]: { fit: 'neat' } } } })
}

/** Each of them where it goes when they are all lying down, with the keys. */
function layThemWell(part = SPACERS) {
  const blocks = find(village, part).plate!
  const best = bestWay(plateSize(village, newGame(1).save, 'small'), blocks)!
  const words = best.map(({ block: [across, along, up] }) => `${across} across, ${along} deep and ${up} high`)
  // The biggest are first, and each goes on at the nearest corner there is room in, so the way round is all that matters here.
  for (const [index, way] of words.entries()) {
    for (let tap = 0; tap < 6 && !pieces()[index]!.getAttribute('aria-label')!.includes(way); tap++)
      fireEvent.keyDown(pieces()[index]!, { key: 'z' })
    goTo(index, best[index]!)
  }
}

/** To this square with the arrows: on at the back left, and then along. */
function goTo(index: number, { x, y }: { x: number, y: number }) {
  const at = () => /(\d) from the left and (\d) from the back/.exec(pieces()[index]!.getAttribute('aria-label')!)
  fireEvent.keyDown(pieces()[index]!, { key: 'ArrowUp' })
  for (let step = 0; step < 20; step++) {
    const [, left, back] = at()!.map(Number)
    const key = left! < x + 1 ? 'ArrowRight' : left! > x + 1 ? 'ArrowLeft' : back! < y + 1 ? 'ArrowDown' : back! > y + 1 ? 'ArrowUp' : null
    if (!key)
      return
    fireEvent.keyDown(pieces()[index]!, { key })
  }
}

beforeEach(() => {
  vi.stubGlobal('PointerEvent', FingerEvent)
  standInCanvas()
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('a repair in several pieces', () => {
  it('is what the printer’s page sends you to the bench for, and comes back to it to choose a plastic', () => {
    // 1. Set up: the printer’s page, with the hive spacers measured, for somebody who has been told how it goes
    openPage({ kind: 'printer', printer: 'printer-1', item: SPACERS }, { save: { spools: FULL, asked: [SPACERS], measured: [SPACERS], settled: { [SPACERS]: { fit: 'neat' } }, seen: ['taught-plate'] } })
    const before = screen.queryAllByRole('radio').length

    // 2. Do one thing: go to the bench, have the plate filled, and say that will do
    press('To the bench')
    press('Fill it for me')
    press('That’ll do')

    // 3. Check: there was no plastic to choose before that, and now there is
    expect(before).toBe(0)
    expect(screen.getAllByRole('radio').length).toBeGreaterThanOrEqual(4)
  })

  it('cannot be finished until every piece is on', () => {
    // 1. Set up: nothing on yet
    atThePlate()
    const before = [pieces().length, takes(), screen.getByRole('button', { name: 'All of them, first' }).hasAttribute('disabled')]

    // 2. Do one thing: have it filled
    press('Fill it for me')

    // 3. Check: four pieces with nowhere to be, and then they are on, and it can be handed in
    expect(before).toEqual([4, 'Empty', true])
    expect(pieces().every(piece => /On the plate/.test(piece.getAttribute('aria-label')!))).toBe(true)
    expect(screen.getByRole('button', { name: 'That’ll do' }).hasAttribute('disabled')).toBe(false)
  })

  it('remembers how tall it stands, because that is how long it will take to print', () => {
    // 1. Set up: filled the lazy way
    const { shown } = atThePlate()
    press('Fill it for me')

    // 2. Do one thing: hand it in
    press('That’ll do')

    // 3. Check: it will do, and it is more than one square high
    const settled = shown().save.settled[SPACERS]!
    expect(settled.plate).toBe('fine')
    expect(settled.tall).toBeGreaterThan(1)
  })

  it('is neat with every one of them lying down, however you get there', () => {
    // 1. Set up: turned and put on one at a time, with only the keys
    const { shown } = atThePlate()
    layThemWell()

    // 2. Do one thing: hand it in
    press('That’ll do')

    // 3. Check: neat, and one square high
    expect(shown().save.settled[SPACERS]).toMatchObject({ plate: 'neat', tall: 1 })
  })

  it.each([
    ['Ida’s postcard rack, for a side quest', 'postcard-rack'],
    ['the grips for the steps, for a side quest', 'step-grips'],
    ['the pads for the viaduct at Much Rattling', 'viaduct-pads'],
  ])('is the same for %s', (_, part) => {
    // 1. Set up: at the plate for it, with every piece turned and put on by hand
    const { shown } = atThePlate(part)
    const count = pieces().length
    layThemWell(part)

    // 2. Do one thing: hand it in
    press('That’ll do')

    // 3. Check: every piece it comes in was there, and it is neat and one square high
    expect(count).toBe(find(village, part).plate!.length)
    expect(shown().save.settled[part]).toMatchObject({ plate: 'neat', tall: 1 })
  })
})
