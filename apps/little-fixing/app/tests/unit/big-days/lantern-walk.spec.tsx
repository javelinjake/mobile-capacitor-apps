import type { Save } from '@ld/little-fixing-core'
import { bigDayWords, lanternGame as game } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { changePane } from '@/features/big-days/lantern-walk/use-pane'
import { LOOK_FIRST, mainButton } from '@/features/buttons/main-button'
import { updatePrefs } from '@/lib/prefs'
import { planBench, squareAt } from '@/world/art/big-days/lantern-walk/bench'
import { standInCanvas } from '../canvas'
import { openPage } from '../page'

beforeEach(standInCanvas)
afterEach(() => {
  cleanup()
  updatePrefs({ isSteady: false })
  vi.restoreAllMocks()
})

const PAGE = { kind: 'big-day', day: 'lantern-walk', thing: 'bench' } as const
const HERE = { room: 'allotments', at: { x: 25, y: 20 }, facing: 'up' } as const
const save: Partial<Save> = { day: 41, minute: 17 * 60 + 30, open: ['home', 'street', 'allotments', 'harbour'], hasTicket: true }
const opened = (changes: Partial<Save> = {}) => openPage(PAGE, { save: { ...save, ...changes }, here: HERE })
type Page = ReturnType<typeof opened>

const words = bigDayWords['lantern-walk']!
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const picture = () => screen.getByTestId('big-day-picture').getAttribute('aria-label')
const a = ({ container }: Page) => fireEvent.click(mainButton(container, LOOK_FIRST)!)
const key = (which: string) => fireEvent.keyDown(document.activeElement === document.body ? screen.getByRole('dialog') : document.activeElement!, { key: which })
/** All the way down to the harbour, however many stops there are. */
function walkDown() {
  press('Off we go')
  while (screen.queryByRole('button', { name: 'On we go' }))
    press('On we go')
}

describe('the Lantern Walk', () => {
  it('is a picture you drew, lit, and carried to the harbour, and it is in the save from then on', () => {
    // 1. Set up: the page, with a picture out of the folder on the pane
    const page = opened()
    press('The one after')
    const [first] = game.picturesFor(page.shown().save)

    // 2. Do one thing: light it, walk down, and hang it up
    press('Light it')
    walkDown()
    press('Hang it on the rail')
    act(() => page.session.tick(0.05))

    // 3. Check: the page has gone, everybody saw it, it is yours for good, and an hour and a half went by
    expect(page.shown().page).toBeNull()
    expect(page.shown().save.bigDays['lantern-walk']).toEqual({ year: 1, went: 'glowed' })
    expect(page.shown().save.lantern).toBe(game.pictureOf(first!))
    expect(page.shown().save.minute).toBe(save.minute! + 90)
  })

  it('leaves you on the quay, in the dark, with the words waiting until you get there', () => {
    // 1. Set up: the end of the walk
    const page = opened()
    press('Light it')
    walkDown()

    // 2. Do one thing: hang it up, and let the screen go dark and come back
    press('Hang it on the rail')
    const straightAway = page.shown()
    for (let frame = 0; frame < 30; frame++)
      act(() => page.session.tick(0.05))

    // 3. Check: nobody spoke at the allotments, and at the harbour they do
    expect(straightAway.line).toBeNull()
    expect(page.shown().room).toBe('harbour')
    expect(page.shown().line?.words).toBe(words.ends.bright!.says[0]!.words)
  })

  it('can be drawn, lit and walked with nothing but A and the arrows', () => {
    // 1. Set up: the page, and the light square in the middle of an empty pane
    const page = opened()

    // 2. Do one thing: lay two squares, choose another thickness off the bottom of the pane, and go down to the lamp
    a(page)
    key('ArrowRight')
    a(page)
    for (let row = 0; row < 5; row++)
      key('ArrowDown')
    key('ArrowLeft')
    a(page)
    const chosen = screen.getByRole('button', { name: 'Thicker' }).getAttribute('aria-pressed')
    key('ArrowDown')
    key('ArrowDown')
    a(page)

    // 3. Check: two thick squares side by side, the other thickness in your hand, and it is lit
    expect(chosen).toBe('true')
    expect(page.shown().save.lantern).toBe(`${'0'.repeat(55)}33${'0'.repeat(43)}`)
    expect(picture()).toContain('Your lantern, lit')
    expect(mainButton(page.container, LOOK_FIRST)!.textContent).toBe('Off we go')
  })

  it('takes a square back to thin when you lay the same thickness on it twice', () => {
    // 1. Set up: one thick square
    const page = opened()
    a(page)
    const label = screen.getByRole('button', { name: /^Lay/ }).textContent

    // 2. Do one thing: press it again
    a(page)
    press('Light it')

    // 3. Check: the button said so first, and there is nothing on the pane
    expect(label).toBe('Lay thin here. Row 6, square 6: thick now')
    expect(page.shown().save.lantern).toBe(game.EMPTY_PANE)
  })

  it('never loses anything you drew, however much you leaf through the folder afterwards', () => {
    // 1. Set up: something of your own, and then something out of the folder with a square added to it
    const moon = game.pictureOf('moon')
    const begin = { lantern: game.EMPTY_PANE, sheet: 'empty', drawn: [] }
    const yours = changePane(begin, { lay: 3, on: 11 })

    // 2. Do one thing: turn to the moon, and draw on that
    const turned = changePane(yours, { turnTo: 'moon', lantern: moon })
    const both = changePane(turned, { lay: 3, on: 0 })

    // 3. Check: the first is still there, the second is yours as well, and the moon in the folder is as she drew it
    expect(turned.drawn).toEqual([yours.lantern])
    expect(both).toEqual({ lantern: game.lay(moon, 0, 3), sheet: 'yours-1', drawn: [yours.lantern, game.lay(moon, 0, 3)] })
    expect(changePane(both, { lay: 3, on: 0 })).toBe(both)
  })

  it('has last year’s in the folder, and picks up where you were if the game was shut half way', () => {
    // 1. Set up: somebody back for a second year, and somebody whose phone went flat
    const moon = game.pictureOf('moon')
    opened({ day: 41 + 84, lantern: moon, bigDays: { 'lantern-walk': { year: 1, went: 'glowed' } } })
    press('The one after')
    const lastYears = screen.getByText('Last year’s')
    const second = picture()
    cleanup()

    // 2. Do one thing: the other one opens the page again
    opened({ lantern: moon, bigDays: { 'lantern-walk': { year: 1, went: 'left', isGoing: true } } })

    // 3. Check: one has the moon to start from, and the other has it in front of them as their own
    expect(lastYears).toBeTruthy()
    expect(second).toContain('with the moon on it')
    expect(screen.getByText('Yours')).toBeTruthy()
    expect(picture()).toContain('with the moon on it')
  })

  it('costs nothing to leaf through the folder, and last year’s is still yours if that is all you did', () => {
    // 1. Set up: a second year, with last year’s by the front door
    const [star, been] = [game.pictureOf('star'), { year: 1, went: 'glowed' }]
    const page = opened({ day: 41 + 84, lantern: star, bigDays: { 'lantern-walk': been } })

    // 2. Do one thing: turn over five pages, and go
    for (let turn = 0; turn < 5; turn++)
      press('The one after')
    press('Wander off')

    // 3. Check: the walk is still there to be gone on, and nothing of yours has changed
    expect(page.shown().page).toBeNull()
    expect(page.shown().save.bigDays['lantern-walk']).toEqual(been)
    expect(page.shown().save.lantern).toBe(star)
  })

  it('still has last year’s in the folder if the game was shut half way through this year’s', () => {
    // 1. Set up: a second year, one square laid on an empty pane, and lit, and then the battery goes
    const star = game.pictureOf('star')
    const page = opened({ day: 41 + 84, lantern: star, bigDays: { 'lantern-walk': { year: 1, went: 'glowed' } } })
    a(page)
    press('Light it')
    const { lantern, bigDays } = page.shown().save
    cleanup()

    // 2. Do one thing: open the game again, and turn past the one you were in the middle of
    opened({ day: 41 + 84, lantern, bigDays })
    const yours = screen.queryByText('Yours') !== null
    press('The one after')

    // 3. Check: this year’s was in front of you, and last year’s is next, as you drew it
    expect(yours).toBe(true)
    expect(screen.getByText('Last year’s')).toBeTruthy()
    expect(picture()).toContain('with a star on it')
  })

  it('goes round the marrow twice when no light gets out, and has moths when nothing keeps it in', () => {
    // 1. Set up: how many stops there are for an ordinary one
    const stops = (start: Partial<Save>) => {
      opened(start)
      press('Light it')
      press('Off we go')
      const seen = [picture()]
      while (screen.queryByRole('button', { name: 'On we go' })) {
        press('On we go')
        seen.push(picture())
      }
      cleanup()
      return seen
    }
    const half = (lantern: string) => ({ lantern, bigDays: { 'lantern-walk': { year: 1, went: 'left', isGoing: true as const } } })

    // 2. Do one thing: walk down with a picture, with one that is thick all over, and with an empty one
    const [picturesWay, darkWay, brightWay] = [half(game.pictureOf('moon')), half('3'.repeat(100)), half(game.EMPTY_PANE)].map(stops)

    // 3. Check: an ordinary walk is four stops, and each of the others is one more
    expect([picturesWay, darkWay, brightWay].map(way => way!.length)).toEqual([4, 5, 5])
    expect(darkWay![1]).toContain('round the marrow, and then round it again')
  })

  it('counts as having been once you have drawn on it, and Wren holds yours', () => {
    // 1. Set up: one square laid
    const page = opened()
    a(page)

    // 2. Do one thing: wander off
    press('Wander off')

    // 3. Check: you were there, what you drew is kept, and it ends kindly
    expect(page.shown().save.bigDays['lantern-walk']).toEqual({ year: 1, went: 'left' })
    expect(game.isLantern(page.shown().save.lantern)).toBe(true)
    expect(page.shown().line?.words).toBe(words.left[0]!.words)
  })
})

describe('with Steady lights on', () => {
  it('has nobody moving by themselves, and all the same pictures', () => {
    // 1. Set up: things calm, and every frame anything asks for counted
    updatePrefs({ isSteady: true })
    opened()
    const frames = vi.spyOn(globalThis, 'requestAnimationFrame')

    // 2. Do one thing: light it, and walk to the quay
    press('Light it')
    walkDown()

    // 3. Check: nothing asked to be drawn again by itself, and you are looking at all of them in the water
    expect(frames).not.toHaveBeenCalled()
    expect(picture()).toContain('water')
  })
})

describe('the pane on the bench', () => {
  it('fits every phone, with squares big enough for a finger, and a finger on the edge counts', () => {
    // 1. Set up: the picture on the smallest phone each way up, an ordinary one, and a tablet
    const sizes = [[160, 118], [142, 160], [195, 230], [211, 195], [250, 300]] as const

    // 2. Do one thing: put the lantern in each
    const plans = sizes.map(([width, height]) => planBench(width, height))

    // 3. Check: all of it is in the picture, and touching a corner of the pane is touching that square
    for (const plan of plans) {
      const wide = game.ACROSS * plan.size
      expect(plan.size).toBeGreaterThanOrEqual(8)
      expect(plan.x).toBeGreaterThan(0)
      expect(plan.y + wide).toBeLessThan(plan.height)
      expect([squareAt(plan, { x: plan.x - 2, y: plan.y + 1 }), squareAt(plan, { x: plan.x + wide - 1, y: plan.y + wide - 1 }), squareAt(plan, { x: 0, y: 0 })]).toEqual([0, 99, plan.x > plan.size || plan.y > plan.size ? null : 0])
    }
  })
})
