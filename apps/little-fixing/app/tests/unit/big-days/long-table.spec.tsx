import { bigDayWords, longTableGame as game } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LOOK_FIRST, mainButton } from '@/features/buttons/main-button'
import { updatePrefs } from '@/lib/prefs'
import { standInCanvas } from '../canvas'
import { openPage } from '../page'

beforeEach(() => {
  standInCanvas()
  updatePrefs({ isSteady: true })
})
afterEach(() => {
  cleanup()
  updatePrefs({ isSteady: false })
  vi.restoreAllMocks()
})

const PAGE = { kind: 'big-day', day: 'long-table' } as const
const HERE = { room: 'harbour', at: { x: 32, y: 21 }, facing: 'up' } as const
const save = { day: 13, minute: 18 * 60 + 5, open: ['home', 'street', 'harbour'] as const }
const opened = () => openPage(PAGE, { save: { ...save, open: [...save.open] }, here: HERE })
type Page = ReturnType<typeof opened>

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const words = bigDayWords['long-table']!
const how = ({ shown }: Page) => shown().save.bigDays['long-table']

/** Puts what each table needs under it, from left to right, as somebody would who had read the row. */
function levelIt(page: Page, needs = game.longTableFor(page.shown().save).needs) {
  needs.forEach((need, index) => {
    if (index > 0)
      press('The table to the right')
    for (let ring = 0; ring < need; ring++)
      press('Put a ring under')
  })
}

describe('the Long Table', () => {
  it('gets the gravy from one end to the other when every table is level', () => {
    // 1. Set up: the row, levelled
    const page = opened()
    levelIt(page)

    // 2. Do one thing: pour, and sit down
    press('Pour the gravy')
    press('Sit down and eat')

    // 3. Check: it went the best way it can, Mags shouts about it, and it is most of an hour later
    expect(page.shown().page).toBeNull()
    expect(how(page)).toEqual({ year: 1, went: 'gravy' })
    expect(page.shown().line?.words).toBe(words.ends.gravy!.says[0]!.words)
    expect(page.shown().save.minute).toBe(save.minute + 40)
  })

  it('has the marble say which way is down, and stay where it is once nothing is', () => {
    // 1. Set up: the row as it comes, and the marble let go at the first table that has a lower one after it
    const page = opened()
    const row = game.longTableFor(page.shown().save)
    const tops = game.topsOf(row, game.NO_RINGS)
    const from = tops.findIndex((top, index) => index < tops.length - 1 && tops[index + 1]! < top)
    for (let table = 0; table < from; table++)
      press('The table to the right')
    press('Let the marble go')
    const first = screen.getByText(/The marble|It ran|It rocks|It doesn’t/).textContent
    cleanup()

    // 2. Do one thing: level it all, and let it go again
    levelIt(opened())
    press('Let the marble go')

    // 3. Check: it ran off to the right, and then it did not
    expect(first).toMatch(/^It ran right and stopped by table \d/)
    expect(screen.getByText('It doesn’t move. It sits there, being a marble. That’s every table level.')).toBeTruthy()
  })

  it('stops the gravy in front of somebody when it is not level, and settles Kit’s bet', () => {
    // 1. Set up: nothing under any of them
    const page = opened()
    const row = game.longTableFor(page.shown().save)
    const { at, isOver } = game.pour(game.topsOf(row, game.NO_RINGS))

    // 2. Do one thing: pour it anyway
    press('Pour the gravy')
    press('Sit down and eat')

    // 3. Check: it is written down where, and whether Kit said so, and Kit has something to say about it either way
    const isKits = at === row.bet && !isOver
    expect(how(page)).toEqual({ year: 1, went: 'spilt', place: at + 1, answer: isKits ? 'kit' : 'nobody' })
    expect(page.shown().line?.words).toBe(words.answers![isKits ? 'kit' : 'nobody']![0]!.words)
  })

  it('always has "Close enough", and then it is a beer mat’s job', () => {
    // 1. Set up: the row, with nothing done to it
    const page = opened()

    // 2. Do one thing: decide that it will do
    press('Close enough')

    // 3. Check: that is a way for it to go as well, and nobody minds
    expect(how(page)).toEqual({ year: 1, went: 'mats' })
    expect(page.shown().line?.words).toBe(words.ends.mats!.says[0]!.words)
  })

  it('can be played with nothing but A and the arrows, and has one button for A', () => {
    // 1. Set up: the page, and what the arrows do
    const page = opened()
    const arrow = (key: string) => fireEvent.keyDown(page.container.querySelector('[data-arrows]')!, { key })

    // 2. Do one thing: go one to the right, put two rings under it, take one out, and press A
    arrow('ArrowRight')
    arrow('ArrowUp')
    arrow('ArrowUp')
    arrow('ArrowDown')
    const main = mainButton(page.container, LOOK_FIRST)

    // 3. Check: there is one ring under the second table, eleven left, and A is the marble
    expect(screen.getByRole('group', { name: 'Table 2' }).textContent).toContain('1 ring11 left')
    expect(main?.textContent).toBe('Let the marble go')
  })

  it('has A sit you down once it is poured, and nothing else for A to be in two minds about', () => {
    // 1. Set up: the row as it comes, poured
    const page = opened()
    press('Pour the gravy')

    // 2. Do one thing: press A
    const main = mainButton(page.container, LOOK_FIRST)
    fireEvent.click(main ?? page.container)

    // 3. Check: that was the way to the table, and the page has gone
    expect(main?.textContent).toBe('Sit down and eat')
    expect(page.shown().page).toBeNull()
  })

  it('has Enter sit you down once the jug has stopped, and not before', () => {
    // 1. Set up: a jug that takes its time, and the keyboard on "Pour the gravy"
    updatePrefs({ isSteady: false })
    const frames: FrameRequestCallback[] = []
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(frame => frames.push(frame))
    const page = opened()
    screen.getByRole('button', { name: 'Pour the gravy' }).focus()
    press('Pour the gravy')
    const whileItGoes = document.activeElement

    // 2. Do one thing: watch it all the way
    for (let frame = 0; frame < 900; frame++)
      act(() => frames.splice(0).forEach(run => run(frame * 16)))

    // 3. Check: the keyboard was on the page while it went, and is on the button now that there is one
    expect(whileItGoes).toBe(page.container.querySelector('[role="dialog"]'))
    expect(document.activeElement!.textContent).toBe('Sit down and eat')
  })

  it('only has twelve rings, and Noor stops you at four', () => {
    // 1. Set up: four rings under each of the first three
    opened()
    for (let table = 0; table < 3; table++) {
      if (table > 0)
        press('The table to the right')
      for (let ring = 0; ring < 5; ring++)
        press('Put a ring under')
    }
    const atFour = screen.getByText(/Noor|twelve/).textContent
    press('The table to the right')

    // 2. Do one thing: ask for a thirteenth
    press('Put a ring under')

    // 3. Check: both times you are told why, and nothing goes under it
    expect(atFour).toMatch(/twelve out|Noor/)
    expect(screen.getByRole('group', { name: 'Table 4' }).textContent).toContain('0 rings0 left')
    expect(screen.getByText(/That’s all twelve out/)).toBeTruthy()
  })

  it('ends as it went when B shuts the page after the gravy is poured, and settles Kit’s bet as well', () => {
    // 1. Set up: two of the same evening, both of them poured as it came
    const byTheButton = opened()
    press('Pour the gravy')
    press('Sit down and eat')
    const expected = [how(byTheButton), byTheButton.shown().line?.words, byTheButton.shown().save.minute]
    cleanup()
    const byB = opened()
    press('Pour the gravy')

    // 2. Do one thing: press B
    act(() => byB.session.pressB())

    // 3. Check: no difference at all
    expect([how(byB), byB.shown().line?.words, byB.shown().save.minute]).toEqual(expected)
    expect(expected[0]).toMatchObject({ went: 'spilt' })
  })

  it('has the rings where you left them when the app was shut half way', () => {
    // 1. Set up: one ring under the first table and two under the second, and the app shut
    const before = opened()
    press('Put a ring under')
    press('The table to the right')
    press('Put a ring under')
    press('Put a ring under')
    const left = before.shown().save
    cleanup()

    // 2. Do one thing: open it again that evening
    openPage(PAGE, { save: left, here: HERE })
    press('Let the marble go')

    // 3. Check: nine left, one under the first table, and two under the second
    expect(screen.getByRole('group', { name: 'Table 1' }).textContent).toContain('1 ring9 left')
    press('The table to the right')
    expect(screen.getByRole('group', { name: 'Table 2' }).textContent).toContain('2 rings9 left')
  })

  it('counts as having been when you wander off with a ring under something, and does not when you have only looked', () => {
    // 1. Set up: somebody who looks, and somebody who puts a ring under the first table
    const looker = opened()
    press('The table to the right')
    act(() => looker.session.pressB())
    const looked = how(looker)
    cleanup()
    const helper = opened()
    press('Put a ring under')

    // 2. Do one thing: the second wanders off
    act(() => helper.session.pressB())

    // 3. Check: one can still come back, and the other was there, and is sent off with a plate
    expect(looked).toBeUndefined()
    expect(how(helper)).toEqual({ year: 1, went: 'left' })
    expect(helper.shown().line?.words).toBe(words.left[0]!.words)
  })
})
