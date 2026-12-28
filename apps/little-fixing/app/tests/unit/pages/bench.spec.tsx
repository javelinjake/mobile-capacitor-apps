import type { Save } from '@ld/little-fixing-core'
import type { AppPage } from '@/game/pages'
import { everyPart, find, FIT, FIT_STOPS, partWords, rightStop, SKILLS, village } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isFitDrawn } from '@/features/bench/fit/shapes'
import { LONGEST, sayingFor } from '@/features/bench/fit/words'
import { openBench } from '@/features/bench/open'
import { SKILL_PAGES } from '@/features/bench/skill-pages'
import { haptics } from '@/lib/feedback'
import { DEFAULTS, updatePrefs } from '@/lib/prefs'
import { openPage } from '../page'

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  updatePrefs(DEFAULTS)
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const CATCH = 'hatch-catch'
const RIGHT = rightStop(find(village, CATCH).fit!)
const HOW_MUCH_ROOM: AppPage = { kind: 'bench', part: CATCH, skill: 'fit' }
const PLASTIC = { PLA: 4, PETG: 4, TPU: 4, ASA: 4, Nylon: 4 }

/** At the page for how much room, with this many neat ones behind you. */
function withRoomFor(neatSoFar: number | null, patch: Partial<Save> = {}, page: AppPage = HOW_MUCH_ROOM) {
  return openPage(page, { save: { asked: [CATCH], spools: PLASTIC, skills: neatSoFar === null ? {} : { fit: neatSoFar }, ...patch } })
}

const stops = () => screen.getAllByRole<HTMLInputElement>('radio')
const chosen = () => stops().findIndex(stop => stop.checked)
const lit = () => stops().flatMap((stop, index) => stop.closest('label')!.textContent!.includes(', lit') ? [index] : [])
const crossed = () => stops().flatMap((stop, index) => stop.disabled && stop.closest('label')!.textContent!.includes(', crossed off') ? [index] : [])
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const said = () => screen.getByRole('status').textContent

describe('how much room to leave', () => {
  it('lights the right one, and is already on it, the first time ever', () => {
    // 1. Set up: somebody who has never left room for anything
    withRoomFor(null)

    // 2. Do one thing: look at the five stops
    const [on, bright] = [chosen(), lit()]

    // 3. Check: one is lit, it is the right one, it is chosen, and the page says why
    expect(bright).toEqual([RIGHT])
    expect(on).toBe(RIGHT)
    expect(said()).toMatch(/lit is right/)
  })

  it('lights nothing the second time, and starts from no room at all', () => {
    // 1. Set up: one neat one behind you
    withRoomFor(1)

    // 2. Do one thing: look at the five stops
    const [on, bright] = [chosen(), lit()]

    // 3. Check: it is up to you
    expect([on, bright]).toEqual([0, []])
  })

  it('says how it is used, in the words of whoever wants it, and never which stop that means', () => {
    // 1. Set up: a page with nothing lit
    withRoomFor(1)
    const { fitClue, who } = find(village, CATCH)

    // 2. Do one thing: read it
    const clue = screen.getByText(`“${fitClue}” ${who}`)

    // 3. Check: the clue has no numbers in it
    expect(clue.textContent).not.toMatch(/\d/)
  })

  it('says the rule of thumb again when nothing is lit, and never which of the three this one is', () => {
    // 1. Set up: somebody who heard it from Dov, for one kind of part, days ago
    withRoomFor(1)

    // 2. Do one thing: read what the page says before you touch it
    const words = said()

    // 3. Check: all three, and no number. It takes no more room than anything else the page says, or a small phone on its
    // side would lose the button for a test ring off the bottom
    expect(words).toBe('A bit to stay, more to come off, more again to turn.')
    expect(words!.length).toBeLessThan(LONGEST.length)
  })

  it('says what a stop is like when you choose it, with one tick of the phone', () => {
    // 1. Set up: the page, and a phone that counts
    const tick = vi.spyOn(haptics, 'tick').mockImplementation(() => {})
    withRoomFor(1)

    // 2. Do one thing: choose the widest
    fireEvent.click(stops()[4]!)

    // 3. Check: it is chosen, the words and the picture say how wide, and the phone ticked once
    expect(chosen()).toBe(4)
    expect(said()).toMatch(/^0\.4 mm all round/)
    expect(screen.getByTestId('fit').getAttribute('aria-label')).toMatch(/a gap of 0\.4 mm/)
    expect(tick).toHaveBeenCalledTimes(1)
  })

  it('wiggles the part to show how loose it is, and not with "Steady lights" on', () => {
    // 1. Set up: the page, and nothing about to happen on it
    withRoomFor(1)
    const before = vi.getTimerCount()

    // 2. Do one thing: choose a stop, with things moving and then with them still
    fireEvent.click(stops()[3]!)
    const whenMoving = vi.getTimerCount() - before
    cleanup()
    updatePrefs({ isSteady: true })
    withRoomFor(1)
    const beforeCalm = vi.getTimerCount()
    fireEvent.click(stops()[3]!)

    // 3. Check: one has something still to come, and the other has not
    expect(whenMoving).toBe(1)
    expect(vi.getTimerCount()).toBe(beforeCalm)
  })

  it('hands in the stop you are on, and goes back to the printer it came from', () => {
    // 1. Set up: the printer’s page, which says there is something to settle first, and then the bench
    const { shown } = withRoomFor(1, { measured: [CATCH], seen: ['taught-fit'] }, { kind: 'printer', printer: 'printer-1', item: CATCH })
    screen.getByText(/^Before it prints, there’s/)
    press('To the bench')
    fireEvent.click(stops()[RIGHT]!)

    // 2. Do one thing: say that will do
    press('That’ll do')

    // 3. Check: it is settled, and neat, and the printer’s page is there again, asking what to print it in
    expect(shown().save.settled[CATCH]).toEqual({ fit: 'neat' })
    expect(shown().page?.kind).toBe('printer')
    screen.getByRole('button', { name: /^Pick a plastic/ })
  })
})

describe('a test ring', () => {
  it('costs one print of whatever you have most of, and a quarter of an hour, and crosses off what is a long way out', () => {
    // 1. Set up: four prints of each plastic, and nothing crossed off
    const { shown } = withRoomFor(1)
    const { minute } = shown().save

    // 2. Do one thing: print one
    press('Test ring')

    // 3. Check: what it cost, and only the stops more than one out have gone
    const prints = Object.values(shown().save.spools).reduce((sum, left) => sum + left, 0)
    expect(prints).toBe(5 * 4 - FIT.ringPrints)
    expect(shown().save.minute).toBe(minute + FIT.ringMinutes)
    expect(crossed()).toEqual(FIT_STOPS.flatMap((_, index) => Math.abs(index - RIGHT) > FIT.fineWithin ? [index] : []))
    expect(crossed()).not.toContain(chosen())
  })

  it('is never printed twice for the same thing, and the page says why', () => {
    // 1. Set up: one printed already
    const { shown } = withRoomFor(1)
    press('Test ring')
    const { spools } = shown().save

    // 2. Do one thing: press it again
    press('Test ring')

    // 3. Check: nothing more has gone
    expect(shown().save.spools).toEqual(spools)
    screen.getByText(/You’ve tried one of those/)
  })

  it('says so when there is no plastic to print one in', () => {
    // 1. Set up: every spool empty
    withRoomFor(1, { spools: { PLA: 0, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 } })

    // 2. Do one thing: look at the button
    const ring = screen.getByRole<HTMLButtonElement>('button', { name: 'Test ring' })

    // 3. Check: it cannot be pressed, and there is a reason beside it
    expect(ring.disabled).toBe(true)
    expect(ring.nextElementSibling!.textContent).not.toBe('')
  })
})

describe('"The usual way"', () => {
  it('is there once you have done enough of them neatly, and is one press and right', () => {
    // 1. Set up: more neat ones than it takes
    const { shown } = withRoomFor(20, { seen: ['taught-fit'] })

    // 2. Do one thing: press it
    press('The usual way')

    // 3. Check: settled, and neat
    expect(shown().save.settled[CATCH]).toEqual({ fit: 'neat' })
  })

  it('is not there before that, and gives way as soon as you choose for yourself', () => {
    // 1. Set up: a page for somebody with one behind them
    withRoomFor(1)
    const early = screen.queryByRole('button', { name: 'The usual way' })
    cleanup()
    withRoomFor(20)

    // 2. Do one thing: choose a stop
    fireEvent.click(stops()[3]!)

    // 3. Check: one main button at a time, and it is yours
    expect(early).toBeNull()
    expect(screen.queryByRole('button', { name: 'The usual way' })).toBeNull()
    screen.getByRole('button', { name: 'That’ll do' })
  })
})

describe('leaving it', () => {
  it('goes straight back to the village, since what you made of the thing was said before the page opened', () => {
    // 1. Set up: the callipers on the catch, for somebody who has met Dov, and then what they made of it heard out
    const { session, shown } = openPage({ kind: 'measure', part: CATCH }, { save: { asked: [CATCH], seen: ['taught-fit'], skills: { fit: 1 } } })
    act(() => openBench(session, { kind: 'bench', part: CATCH, skill: 'fit' }))
    const before = shown().line?.words
    act(() => {
      session.pressA()
    })
    const page = shown().page?.kind

    // 2. Do one thing: say that will do
    act(() => fireEvent.click(screen.getByRole('button', { name: 'That’ll do' })))

    // 3. Check: the remark came first, then the page, and nothing at all after it
    expect(before).toBe(partWords[CATCH]!.measured)
    expect(page).toBe('bench')
    expect([shown().line, shown().page]).toEqual([null, null])
    expect(shown().save.measured).toEqual([CATCH])
  })

  it('from measuring, keeps the measurement and settles nothing', () => {
    // 1. Set up: the page that measuring opens
    const { shown } = withRoomFor(1)

    // 2. Do one thing: not now
    press('Not now')

    // 3. Check: measured, nothing settled, and nothing in the way of going out
    expect(shown().save.measured).toEqual([CATCH])
    expect(shown().save.settled[CATCH]).toBeUndefined()
    expect(shown().page).toBeNull()
  })
})

describe('once you have a feel for it', () => {
  it('does not say the same thing on every page, and says the same each time you come back to one', () => {
    // 1. Set up: every part that needs room, for somebody who knows how
    const fits = everyPart(village).filter(({ fit }) => fit).map(({ id }) => id)

    // 2. Do one thing: read what each page opens with, twice
    const [first, again] = [0, 1].map(() => fits.map(id => sayingFor('before', 'usual', id, { stop: 0 })))

    // 3. Check: no two in a row the same, four or more different ones, and none of them has moved
    expect(first!.filter((words, index) => words === first![index + 1])).toEqual([])
    expect(new Set(first).size).toBeGreaterThanOrEqual(4)
    expect(again).toEqual(first)
  })
})

describe('every skill in the game', () => {
  it('has a page of its own', () => {
    // 1. Set up: the skills in the rules
    const skills = Object.keys(SKILLS)

    // 2. Do one thing: look for their pages
    const pages = Object.keys(SKILL_PAGES)

    // 3. Check: one each
    expect(pages.sort()).toEqual(skills.sort())
  })

  it('has a drawing of what goes with every part that needs room', () => {
    // 1. Set up: every part with a fit, for the sixty, the side quests and the villages
    const fits = everyPart(village).filter(({ fit }) => fit)

    // 2. Do one thing: leave out the ones that are drawn
    const plain = fits.filter(({ id }) => !isFitDrawn(id)).map(({ id }) => id)

    // 3. Check: none is left to the plain steel pin
    expect(plain).toEqual([])
    expect(fits.length).toBeGreaterThan(village.parts.filter(({ fit }) => fit).length)
  })
})
