import type { Pond, Save } from '@ld/little-fixing-core'
import type { MockInstance } from 'vitest'
import { beginPond, DUCKS, find, fromTheHook, HOOK_A_DUCK, moveWater, nearestDuck, NUMBERS, village, yourDucks } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { COMES_UP } from '@/features/pier-games/duck/paint-pond'
import { onTheWater, planPond } from '@/features/pier-games/duck/plan'
import { LONGEST_POND, pondSaying, prizeIs } from '@/features/pier-games/words'
import { haptics } from '@/lib/feedback'
import { DEFAULTS, updatePrefs } from '@/lib/prefs'
import { sound } from '@/lib/sound'
import { FingerEvent } from '../finger'
import { openPage } from '../page'

let tick: MockInstance<typeof haptics.tick>
let play: MockInstance<typeof sound.play>
beforeEach(() => {
  vi.stubGlobal('PointerEvent', FingerEvent)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  tick = vi.spyOn(haptics, 'tick').mockImplementation(() => {})
  play = vi.spyOn(sound, 'play').mockImplementation(() => {})
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  updatePrefs(DEFAULTS)
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const RINGS = 'hook-a-duck-rings'
const mended = (part: string) => ({ [part]: { day: 1, plastic: find(village, part).plastic, pieces: 1 } })
const MENDED: Partial<Save> = { day: 20, minute: 12 * 60, fitted: { ...mended(RINGS), ...mended('stall-pegs') } }
/** At the pond, with today's go still to be had. */
const atThePond = (patch: Partial<Save> = {}) => openPage({ kind: 'pond' }, { save: { ...MENDED, ...patch } })

const said = () => screen.getByRole('status').textContent
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const water = () => screen.getByTestId('pond')
const heard = (name: string) => play.mock.calls.filter(([what]) => what === name).length
/** A frame at a time, so the page is drawn again as things happen. */
function wait(ms: number) {
  for (let gone = 0; gone < ms; gone += 50)
    act(() => vi.advanceTimersByTime(50))
}
/** Milliseconds from now until this happens on the water, going by the rules and nothing on the page. */
function untilIt(pond: Pond, isSo: (pond: Pond) => boolean): number {
  let now = pond
  for (let ms = 0; ms < HOOK_A_DUCK.roundTakes; ms += 50) {
    if (isSo(now))
      return ms
    now = moveWater(now, 50)
  }
  throw new Error('It never happens')
}
/** A ring just coming to the hook, and a hook over open water half way between two. */
const nearlyUnder = (pond: Pond) => fromTheHook(pond, nearestDuck(pond)) > -0.028 && fromTheHook(pond, nearestDuck(pond)) < -0.018
const overNothing = (pond: Pond) => Math.abs(fromTheHook(pond, nearestDuck(pond))) > 0.058
const pondOf = (save: Save) => beginPond(village, save)

describe('hook a duck', () => {
  it('gives you the duck whose ring is under the hook when you lower it, and what is underneath is kept at once', () => {
    // 1. Set up: at the pond, just as a ring comes to the hook
    const { shown } = atThePond()
    wait(untilIt(pondOf(shown().save), nearlyUnder))

    // 2. Do one thing: come down on the button with a thumb, and let the hook get there
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Lower the hook' }), { pointerId: 1 })
    wait(400)

    // 3. Check: that go is over on the save before anybody has seen what it is, and then a number and what it wins
    const [kept, coming] = [shown().save.goes['hook-a-duck'], said()]
    const isMarked = () => screen.getAllByRole('listitem').some(item => item.getAttribute('aria-current'))
    expect(kept).toMatchObject({ day: 20, tries: 1 })
    expect(kept!.won).not.toBe('nothing')
    expect([coming, isMarked()]).toEqual(['Got one! Up it comes.', false])
    wait(COMES_UP)
    expect(said()).toMatch(/^Number [1-4]! /)
    expect(isMarked()).toBe(true)
  })

  it('has three tries, and says each time whether it was too soon or too late', () => {
    // 1. Set up: at the pond, with a way to lower the hook on to open water
    const { shown } = atThePond()
    let pond = pondOf(shown().save)
    const words: (string | null)[] = []

    // 2. Do one thing: miss, three times
    for (let miss = 0; miss < 3; miss++) {
      const ms = untilIt(pond, overNothing)
      wait(ms)
      press('Lower the hook')
      wait(1000)
      pond = moveWater(pond, ms + 1000)
      words.push(said())
    }

    // 3. Check: how many are left, and then a kind word and tomorrow
    expect(words[0]).toMatch(/^Too (soon|late)\. .* Two tries left\.$/)
    expect(words[1]).toMatch(/^Too (soon|late)\. .* One try left\.$/)
    expect(words[2]).toMatch(/That was the last try\. They’ll be back tomorrow\.$/)
    expect(shown().save.goes['hook-a-duck']).toEqual({ day: 20, tries: 3, won: 'nothing' })
  })

  it('stops the water when you ask, and then nothing goes by a clock', () => {
    // 1. Set up: at the pond, with the water held
    const { shown } = atThePond()
    wait(1300)
    press('Hold the water')
    const [before, save] = [said(), shown().save]

    // 2. Do one thing: go away and make some tea
    wait(60_000)

    // 3. Check: the same duck under the hook, the same tries left, and the hook takes it as soon as you say
    expect(said()).toBe(before)
    expect(shown().save).toBe(save)
    press('Lower the hook')
    expect(shown().save.goes['hook-a-duck']!.won).toBeDefined()
    wait(COMES_UP + 50)
    expect(said()).toMatch(/^Number [1-4]! /)
  })

  it('says which duck the hook is over and where that is, and the arrow keys go from one to the next', () => {
    // 1. Set up: at the pond, with the water held
    atThePond()
    press('Hold the water')
    const dialog = screen.getByRole('dialog', { name: 'Hook a duck' })
    const first = said()

    // 2. Do one thing: press the right arrow eight times
    const words = Array.from({ length: 8 }, () => {
      fireEvent.keyDown(dialog, { key: 'ArrowRight' })
      return said()
    })

    // 3. Check: every duck has had its turn, each somewhere else, and it is back where it began
    expect(first).toMatch(/^The hook’s over duck 1 of 8, right at the front\./)
    expect(words.map(line => line!.match(/duck (\d) of 8/)![1])).toEqual(['2', '3', '4', '5', '6', '7', '8', '1'])
    expect(new Set(words).size).toBe(8)
    expect(words.at(-1)).toBe(first)
  })

  it('goes to whichever duck you tap, once the water is held', () => {
    // 1. Set up: the water held, and where the fourth duck is in the picture
    const { shown } = atThePond()
    press('Hold the water')
    const plan = planPond(187, 210)
    const at = onTheWater(plan, fromTheHook(pondOf(shown().save), 3))

    // 2. Do one thing: tap it
    fireEvent.pointerDown(water(), { pointerId: 1, clientX: at.x * 2, clientY: (at.y - 7) * 2 })

    // 3. Check: the hook is over that one, and it has not been lowered
    expect(said()).toMatch(/^The hook’s over duck 4 of 8/)
    expect(shown().save.goes).toEqual({})
  })

  it('begins with the water held for anybody who has asked for steady lights, and nothing moves', () => {
    // 1. Set up: Steady lights, and a way to see whether the page asks for another frame
    updatePrefs({ isSteady: true })
    const frames = vi.spyOn(window, 'requestAnimationFrame')

    // 2. Do one thing: open the page, and leave it
    atThePond()
    frames.mockClear()
    wait(3000)

    // 3. Check: held already, a duck to choose, and not one frame
    screen.getByRole('button', { name: 'Let it run' })
    expect(said()).toMatch(/^The hook’s over duck 1 of 8/)
    expect(frames).not.toHaveBeenCalled()
  })

  it('ticks the phone when you press, and never for the water, the hook or a prize', () => {
    // 1. Set up: at the pond as a ring comes to the hook, having felt nothing so far
    const { shown } = atThePond()
    wait(untilIt(pondOf(shown().save), nearlyUnder))
    const soFar = tick.mock.calls.length

    // 2. Do one thing: tap the water, and watch it all happen
    fireEvent.pointerDown(water(), { pointerId: 1 })
    wait(2500)

    // 3. Check: nothing while the ducks went by, one for the tap, and the prize was only heard
    expect(soFar).toBe(0)
    expect(tick).toHaveBeenCalledTimes(1)
    expect([heard('hook-dip'), heard('duck-squeak'), heard('winner')]).toEqual([1, 1, 1])
  })

  it('can be played by ear: there is a small sound as each duck comes to the hook', () => {
    // 1. Set up: at the pond
    atThePond()

    // 2. Do one thing: listen for once round
    wait(HOOK_A_DUCK.roundTakes)

    // 3. Check: one for each of the eight
    expect(heard('duck-by')).toBe(8)
  })

  it('gives you time to see what you have won before the same button puts it away', () => {
    // 1. Set up: a duck on the hook this moment
    const { shown } = atThePond()
    press('Hold the water')
    press('Lower the hook')

    // 2. Do one thing: press again straight away and as soon as it has come up, and again a second later
    press('Lower the hook')
    wait(COMES_UP + 400)
    press('Lower the hook')
    const isStillThere = shown().page !== null
    wait(1000)
    press('Back to the pier')

    // 3. Check: the first two were too soon to count, and the last put it away and said something
    expect(isStillThere).toBe(true)
    expect(shown().page).toBeNull()
    expect(shown().line?.words.length).toBeGreaterThan(10)
  })

  it('does not leave a keyboard nowhere when the buttons for the water go', () => {
    // 1. Set up: the water held, and the keyboard on the next duck
    atThePond()
    press('Hold the water')
    screen.getByRole('button', { name: 'The next duck' }).focus()

    // 2. Do one thing: lower the hook with the A button, which leaves the keyboard where it was
    press('Lower the hook')

    // 3. Check: it is on the button that is still there
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Lower the hook' }))
  })

  it('keeps the tries you had left when you close it half way, and gives you no new ones', () => {
    // 1. Set up: two tries gone already today
    const { shown } = atThePond({ goes: { 'hook-a-duck': { day: 20, tries: 2 } } })
    const before = said()

    // 2. Do one thing: press Not now
    press('Not now')

    // 3. Check: it knew, it closed without a word, and nothing changed
    expect(before).toMatch(/One try left\.$/)
    expect([shown().page, shown().line]).toEqual([null, null])
    expect(shown().save.goes['hook-a-duck']).toEqual({ day: 20, tries: 2 })
  })

  it('only lists the numbers that are on the water, and marks the one you won', () => {
    // 1. Set up: a bath with all nine ducks, so there are none left to win, and a notice board with no room on it
    const finds = Object.fromEntries(DUCKS.map(({ id }) => [id, 1]))
    const cards = Array.from({ length: village.rules.board.holds }, (_, index) => ({ id: `card-${index}`, who: 'Olwen' as const, item: 'plant-pots', count: 2, day: 20, pays: 9, note: 0 }))
    const { shown } = atThePond({ finds, cards })
    const list = within(screen.getByRole('list', { name: 'What the numbers win' }))
    const before = list.getAllByRole('listitem').map(({ textContent }) => textContent)

    // 2. Do one thing: win something
    press('Hold the water')
    press('Lower the hook')
    wait(COMES_UP + 50)

    // 3. Check: an egg and a spool, under the numbers they always have, and the right one marked
    expect(before).toEqual(['2An egg', '3A spool'])
    const [marked] = list.getAllByRole('listitem').filter(item => item.getAttribute('aria-current'))
    expect(marked!.textContent).toContain(String(NUMBERS.indexOf(shown().save.goes['hook-a-duck']!.won as 'egg') + 1))
    expect(yourDucks(shown().save)).toHaveLength(9)
  })

  it('never says more than there is room for, whatever is under a duck and wherever that duck is', () => {
    // 1. Set up: a pond, and everything there is to win
    const pond = beginPond(village, openPage({ kind: 'pond' }, { save: MENDED }).shown().save)
    const prizes = [
      ...DUCKS.map(({ id }) => ({ kind: 'duck' as const, duck: id })),
      ...village.finishes.map(({ id }) => ({ kind: 'finish' as const, finish: id })),
      { kind: 'egg' as const },
    ]

    // 2. Do one thing: say all of it
    const won = prizes.map(prize => pondSaying({ ...pond, ducks: [{ number: 3, prize }], caught: 0 }, 0, true))
    const held = pond.ducks.map((_, over) => pondSaying({ ...pond, isHeld: true, over }, 3, false))
    const missed = (['early', 'late'] as const).flatMap(how => [0, 1, 2].map(left => pondSaying({ ...pond, missed: how }, left, false)))

    // 3. Check: nothing is longer than the room that is kept, and each prize is called something
    expect([...won, ...held, ...missed].filter(words => words.length > LONGEST_POND.length)).toEqual([])
    expect(new Set(prizes.map(prizeIs)).size).toBe(prizes.length)
  })
})
