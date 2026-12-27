import type { Cog, Save } from '@ld/little-fixing-core'
import type { AppPage } from '@/game/pages'
import { boards, newSave, solve, tooCloseAloud } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ENDS } from '@/features/bench/gears/motion'
import { haptics } from '@/lib/feedback'
import { DEFAULTS, updatePrefs } from '@/lib/prefs'
import { sound } from '@/lib/sound'
import { FingerEvent } from '../finger'
import { openPage } from '../page'

/** A finger carries a gear this many points above itself, so that it can be seen. */
const CARRIED = 20

beforeEach(() => {
  vi.stubGlobal('PointerEvent', FingerEvent)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] })
})
afterEach(() => {
  cleanup()
  updatePrefs(DEFAULTS)
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const ROLLER = 'belt-roller'
const BELT = boards[ROLLER]!
const PLASTIC = { PLA: 9, PETG: 9, TPU: 9, ASA: 9, Nylon: 9 }

/** At the page for joining up gears, with this many neat ones behind you. */
function joining(neatSoFar: number | null, patch: Partial<Save> = {}, page: AppPage = { kind: 'bench', part: ROLLER, skill: 'gears' }) {
  return openPage(page, { save: { asked: [ROLLER], measured: [ROLLER], spools: PLASTIC, skills: neatSoFar === null ? {} : { gears: neatSoFar }, ...patch } })
}

const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name })
const press = (name: string) => fireEvent.click(button(name))
const said = () => screen.getByRole('status').textContent
const readOut = () => screen.getByTestId('gears').querySelector('[aria-live="polite"]')!.textContent
const within = (label: string) => [...screen.getByRole('group', { name: label }).querySelectorAll('button')]
const names = (label: string) => within(label).map(one => one.getAttribute('aria-label')!)
const tray = (slot: number) => within('The tray')[slot]!
const peg = (index: number) => within('The board')[index]!
/** The places in the tray and on the board for a row of gears. The two big ones are in the last two places. */
const pegOf = ({ across, down }: Pick<Cog, 'across' | 'down'>) => peg(BELT.pegs.findIndex(one => one.across === across && one.down === down))
const slotOf = (size: number) => tray(BELT.tray.indexOf(size))
const middle = (one: HTMLElement) => ({ clientX: Number.parseFloat(one.style.left) + Number.parseFloat(one.style.width) / 2, clientY: Number.parseFloat(one.style.top) + Number.parseFloat(one.style.height) / 2 })

const frame = (ms: number) => act(() => vi.advanceTimersByTime(ms))
const hand = () => screen.getByTestId('gears').querySelector<HTMLElement>('.lf-gear-pegs')!
function drag(from: HTMLElement, to: HTMLElement | { clientX: number, clientY: number }) {
  const [start, end] = [middle(from), to instanceof HTMLElement ? middle(to) : to]
  fireEvent.pointerDown(hand(), { pointerId: 1, ...start })
  fireEvent.pointerMove(hand(), { pointerId: 1, clientX: end.clientX, clientY: end.clientY + CARRIED })
  fireEvent.pointerUp(hand(), { pointerId: 1, clientX: end.clientX, clientY: end.clientY + CARRIED })
  // The browser presses whatever was under the finger too, and then some time goes by.
  if (to instanceof HTMLElement)
    fireEvent.click(to)
  frame(600)
}
/** Every gear of a row, tapped in the tray and then on its peg, as the keyboard and a screen reader do. */
function putOn(row: readonly Cog[]) {
  for (const gear of row) {
    fireEvent.click(slotOf(gear.size))
    fireEvent.click(pegOf(gear))
  }
}

describe('things that move', () => {
  it('lights one gear and the peg it goes on the first time ever, and the lights are a neat one', () => {
    // 1. Set up: somebody who has never been asked before
    const { shown } = joining(null)
    expect(said()).toMatch(/^Drag the gear that’s lit to the peg that’s lit/)
    const lit = () => [names('The tray').findIndex(name => name.endsWith(', lit')), names('The board').findIndex(name => name.endsWith(' Lit.'))] as const

    // 2. Do one thing: follow the lights until there are none, turn it, and agree to it
    for (let [slot, on] = lit(); slot >= 0; [slot, on] = lit())
      drag(tray(slot), peg(on))
    const joined = said()
    press('Turn it')
    press('That’ll do')

    // 3. Check: both are on, and it was neat
    expect(joined).toBe('That’s the motor joined up to the roller. Turn it and see.')
    expect(shown().save.settled[ROLLER]?.gears).toBe('neat')
  })

  it('lights nothing the second time, and waits for you to turn it before it can be agreed to', () => {
    // 1. Set up: one neat one behind you
    joining(1)
    const lit = [...names('The tray'), ...names('The board')].filter(name => /lit/i.test(name))

    // 2. Do one thing: put the right ones on, and turn them
    putOn(BELT.answer)
    const before = button('That’ll do').disabled
    press('Turn it')

    // 3. Check: no lights, and it is up to you once it has gone round
    expect(lit).toEqual([])
    expect([before, button('That’ll do').disabled]).toEqual([true, false])
    expect(said()).toBe('Round they go. The roller goes the right way.')
  })

  it('says whether the teeth meet as each one goes on', () => {
    // 1. Set up: an empty board
    joining(1)
    const [first, second] = BELT.answer

    // 2. Do one thing: put the far one on, take it off again, and put on the near one
    putOn([second!])
    const alone = said()
    fireEvent.click(pegOf(second!))
    fireEvent.keyDown(pegOf(second!), { key: 'Escape' })
    const bare = pegOf(second!).getAttribute('aria-label')
    putOn([first!])

    // 3. Check: one that nothing turns yet, a bare peg, and one that will go round
    expect(alone).toBe('The teeth meet, but nothing turns that one yet.')
    expect(bare).toMatch(/: empty\.$/)
    expect(said()).toBe('The teeth meet, so that one will go round.')
  })

  it('will not put one on where there is no room, and says which is in the way', () => {
    // 1. Set up: a big gear, and a peg close to the motor
    joining(1)
    const close = BELT.pegs.find(({ across, down }) => Math.hypot(across - BELT.turns.across, down - BELT.turns.down) < BELT.turns.size + 2)!
    const before = names('The board')

    // 2. Do one thing: drag it there
    drag(slotOf(3), pegOf(close))

    // 3. Check: it is back in the tray, and the words say what it bumps into
    expect(said()).toBe('It won’t go on there. It bumps into the one that’s ringed.')
    expect(readOut()).toBe(tooCloseAloud(BELT.turns))
    expect(names('The board')).toEqual(before)
    expect(names('The tray').filter(name => name.endsWith('in the tray'))).toHaveLength(BELT.tray.length)
  })

  it('goes round backwards with one too few, says so, and remembers it if you leave it like that', () => {
    // 1. Set up: the big one straight from the motor to the belt
    const { shown } = joining(1)
    putOn(solve(BELT).backwards[0]!)

    // 2. Do one thing: turn it, and leave it
    press('Turn it')
    const words = said()
    press('That’ll do')

    // 3. Check: what is wrong and how to put it right, and it is remembered
    expect(words).toBe('The roller goes round backwards. One gear more, or one fewer, turns it round.')
    expect(shown().save.settled[ROLLER]?.gears).toBe('backwards')
  })

  it('cannot be agreed to while nothing reaches the last one', () => {
    // 1. Set up: an empty board
    const { shown } = joining(1)

    // 2. Do one thing: turn it
    press('Turn it')

    // 3. Check: only the motor goes round, and there is no way to print that
    expect(said()).toBe('The motor goes round, and the roller doesn’t. Nothing reaches it.')
    expect(button('That’ll do').disabled).toBe(true)
    expect(shown().save.settled[ROLLER]).toBeUndefined()
  })

  it('can always be got through by asking to be shown, and that is never a neat one', () => {
    // 1. Set up: a gear in a place where it is no use
    const { shown } = joining(1)
    putOn([{ ...BELT.answer[1]!, size: 1 }])

    // 2. Do one thing: ask until it is joined up, and once more, then turn it and agree
    for (const _ of [...BELT.answer, 'once more'])
      press('Show me one')
    press('Turn it')
    press('That’ll do')

    // 3. Check: it works, and it is fine
    expect(shown().save.settled[ROLLER]?.gears).toBe('fine')
  })

  it('gives you a gear and a peg to press, one after the other, and tells you when you start with the peg', () => {
    // 1. Set up: an empty board
    joining(1)
    const { answer: [first] } = BELT

    // 2. Do one thing: press a peg, then a gear, then the peg
    fireEvent.click(pegOf(first!))
    const early = said()
    fireEvent.click(slotOf(first!.size))
    const holding = [said(), slotOf(first!.size).getAttribute('aria-pressed'), slotOf(first!.size).getAttribute('aria-label')]
    fireEvent.click(pegOf(first!))

    // 3. Check: what to do first, what to do next, and there it is
    expect(early).toBe('Pick up a gear first, and then a peg.')
    expect(holding).toEqual(['Now put it on a peg. Its teeth have to just touch the next one’s.', 'true', `Gear of size ${first!.size}, in your hand`])
    expect(pegOf(first!).getAttribute('aria-label')).toMatch(new RegExp(`gear of size ${first!.size}`, 'i'))
  })

  it('puts a gear back with Escape, and only closes the page the next time', () => {
    // 1. Set up: a gear in your hand
    const { shown } = joining(1)
    fireEvent.click(tray(0))

    // 2. Do one thing: press Escape, and again
    fireEvent.keyDown(tray(0), { key: 'Escape' })
    const after = { page: shown().page?.kind, name: tray(0).getAttribute('aria-label') }
    fireEvent.keyDown(tray(0), { key: 'Escape' })

    // 3. Check: it was in the tray and the page was still there, and then it was not
    expect(after).toEqual({ page: 'bench', name: `Gear of size ${BELT.tray[0]}, in the tray` })
    expect(shown().page?.kind).not.toBe('bench')
  })

  it('hears Escape from anywhere on the page while a gear is in your hand', () => {
    // 1. Set up: one on its peg, another in your hand, and then Tab as far as the buttons
    const { shown } = joining(1)
    putOn([BELT.answer[0]!])
    fireEvent.click(tray(0))
    const turnIt = screen.getByRole('button', { name: 'Turn it' })
    turnIt.focus()

    // 2. Do one thing: press Escape there
    fireEvent.keyDown(turnIt, { key: 'Escape' })

    // 3. Check: the one in your hand is back in the tray, and the board is still there with the other on it
    expect(shown().page?.kind).toBe('bench')
    expect(tray(0).getAttribute('aria-label')).toBe(`Gear of size ${BELT.tray[0]}, in the tray`)
    expect(pegOf(BELT.answer[0]!).getAttribute('aria-label')).toMatch(/gear of size/i)
  })

  it('moves one from peg to peg under a finger, above it where it can be seen, and puts it back if you let go over nothing', () => {
    // 1. Set up: one on its peg
    joining(1)
    const [first] = BELT.answer
    const other = BELT.pegs.find(({ across }) => across > first!.across + 3)!
    putOn([{ ...first!, size: 1 }])

    // 2. Do one thing: drag it, so that the finger lifts below the peg it is for, and then off the board
    drag(pegOf(first!), pegOf(other))
    const moved = [pegOf(first!), pegOf(other)].map(one => one.getAttribute('aria-label'))
    drag(pegOf(other), { clientX: 2, clientY: 2 })

    // 3. Check: it went from one to the other, and then to the tray
    expect(moved).toEqual([expect.stringMatching(/: empty\.$/), expect.stringMatching(/gear of size 1/i)])
    expect(pegOf(other).getAttribute('aria-label')).toMatch(/: empty\.$/)
    expect(names('The tray').filter(name => name.endsWith('in the tray'))).toHaveLength(BELT.tray.length)
  })

  it('is over your thumb, and right under a mouse, which hides nothing', () => {
    // 1. Set up: two pegs, one straight above the other, and a place that is a little nearer the lower one
    joining(1)
    const [upper, lower] = [{ across: 7, down: 3 }, { across: 7, down: 5 }]
    const [{ clientX, clientY: top }, { clientY: bottom }] = [middle(pegOf(upper)), middle(pegOf(lower))]
    const here = { clientX, clientY: (top + bottom) / 2 + 5 }
    const letGo = (pointerType: string) => {
      const from = { pointerId: 1, pointerType, ...middle(slotOf(1)) }
      fireEvent.pointerDown(hand(), from)
      fireEvent.pointerMove(hand(), { ...from, ...here })
      fireEvent.pointerUp(hand(), { ...from, ...here })
      frame(600)
      const on = [upper, lower].map(one => /gear of size 1/.test(pegOf(one).getAttribute('aria-label')!))
      press('Not now')
      return on
    }

    // 2. Do one thing: let go of a small gear just there with a thumb, and then with a mouse
    const thumb = letGo('touch')
    cleanup()
    joining(1)
    const mouse = letGo('mouse')

    // 3. Check: the one above the thumb, and the one under the mouse
    expect([thumb, mouse]).toEqual([[true, false], [false, true]])
  })

  it('goes back in the tray when the phone takes your finger away', () => {
    // 1. Set up: a gear off the tray, half way to a peg
    joining(1)
    fireEvent.pointerDown(hand(), { pointerId: 1, ...middle(tray(0)) })
    fireEvent.pointerMove(hand(), { pointerId: 1, ...middle(pegOf(BELT.answer[0]!)) })
    const inHand = tray(0).getAttribute('aria-label')

    // 2. Do one thing: a call comes in
    fireEvent.pointerCancel(hand(), { pointerId: 1, ...middle(pegOf(BELT.answer[0]!)) })

    // 3. Check: it was in your hand, and now it is in the tray and not on the peg
    expect(inHand).toMatch(/in your hand$/)
    expect(tray(0).getAttribute('aria-label')).toMatch(/in the tray$/)
    expect(names('The board').every(name => /: empty\.$/.test(name))).toBe(true)
  })

  it('lights every peg you need and no gear once you have a feel for it, and has the usual way once you know it', () => {
    // 1. Set up: four neat ones behind you
    const { unmount } = joining(4)
    const words = said()
    const lit = [names('The board'), names('The tray')].map(all => all.filter(name => /lit/i.test(name)).length)
    unmount()

    // 2. Do one thing: come back with eight behind you, and press the usual way
    const { shown } = joining(8)
    const known = said()
    press('The usual way')

    // 3. Check: both pegs and nothing about which gear, and then one press and it is neat
    expect(words).toBe('You’ve a feel for this now. The pegs that are lit get the motor to the roller.')
    expect(lit).toEqual([BELT.answer.length, 0])
    expect(known).toMatch(/^You know how this goes/)
    expect(shown().save.settled[ROLLER]?.gears).toBe('neat')
  })

  it('reads out the board, every peg on it, and what happened when it turned', () => {
    // 1. Set up: the right ones on
    joining(1)
    const board = screen.getByTestId('gears').textContent!
    putOn(BELT.answer)
    const put = readOut()

    // 2. Do one thing: turn it
    press('Turn it')

    // 3. Check: where the motor is, what the last one touches, and which way each goes round
    expect(board).toMatch(/motor/)
    expect(put).toMatch(/touch/i)
    expect(readOut()).toMatch(/clockwise/)
    expect(names('The board').every(name => /across/.test(name))).toBe(true)
  })

  it('sounds like what it did, and ticks only when a gear moves', () => {
    // 1. Set up: something to listen with
    const heard = vi.spyOn(sound, 'play').mockImplementation(() => {})
    const felt = vi.spyOn(haptics, 'tick').mockResolvedValue()
    joining(1)
    heard.mockClear()

    // 2. Do one thing: join them up and turn them
    putOn(BELT.answer)
    press('Turn it')

    // 3. Check: up and on, twice, and then they turn
    expect(heard.mock.calls.map(([name]) => name)).toEqual(['gear-up', 'gear-on', 'gear-up', 'gear-on', 'gear-tock'])
    expect(felt).toHaveBeenCalledTimes(4)
  })

  it('ticks as the teeth go by, for as long as they do: not once one is off, and never twice as much for two presses', () => {
    // 1. Set up: something to listen with, and the right ones on
    const heard = vi.spyOn(sound, 'play').mockImplementation(() => {})
    joining(1)
    putOn(BELT.answer)
    const ticksIn = (ms: number) => {
      heard.mockClear()
      frame(ms)
      return heard.mock.calls.filter(([name]) => name === 'gear-tick' || name === 'gear-tock').length
    }

    // 2. Do one thing: turn it. Then press three times over, and then take a gear off while it goes
    press('Turn it')
    const [once, after] = [ticksIn(ENDS), ticksIn(2000)]
    for (let time = 0; time < 3; time++)
      press('Turn it')
    const thrice = ticksIn(ENDS)
    press('Turn it')
    frame(500)
    fireEvent.click(pegOf(BELT.answer[0]!))
    const off = ticksIn(2000)

    // 3. Check: a good many, and the same however often it is pressed. None once it has stopped, or cannot go
    expect(once).toBeGreaterThan(20)
    expect(thrice).toBe(once)
    expect([after, off]).toEqual([0, 0])
  })

  it('goes round again from the beginning as often as you ask', () => {
    // 1. Set up: gears that have been round and stopped
    joining(1)
    putOn(BELT.answer)
    press('Turn it')
    frame(ENDS + 200)
    const stopped = vi.getTimerCount()

    // 2. Do one thing: turn them again
    press('Turn it')

    // 3. Check: they are going again
    expect(vi.getTimerCount()).toBe(stopped + 1)
  })

  it('stops by itself, and leaves nothing running when it is shut half way', () => {
    // 1. Set up: gears going round
    const { unmount } = joining(1)
    putOn(BELT.answer)
    frame(1000)
    const quiet = vi.getTimerCount()
    press('Turn it')
    const going = vi.getTimerCount()

    // 2. Do one thing: wait for them to stop, turn them again, and shut the page
    frame(ENDS + 200)
    const stopped = vi.getTimerCount()
    press('Turn it')
    frame(300)
    unmount()

    // 3. Check: one thing running while they go, and nothing after
    expect([going - quiet, stopped - quiet]).toEqual([1, 0])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('moves nothing with "Steady lights" on, and says how it ended just the same', () => {
    // 1. Set up: somebody who would like things to be still
    updatePrefs({ isSteady: true })
    joining(1)
    putOn(BELT.answer)
    frame(1000)
    const quiet = vi.getTimerCount()

    // 2. Do one thing: turn it
    press('Turn it')

    // 3. Check: nothing is running, and it says so
    expect(vi.getTimerCount()).toBe(quiet)
    expect(said()).toBe('Round they go. The roller goes the right way.')
  })

  it('goes back to the printer it was going to be printed on', () => {
    // 1. Set up: the bench, from the printer
    const { shown } = joining(1, { seen: ['taught-gears'], printers: [{ ...newSave(0).printers[0]!, id: 'printer-1', kind: 'large' }] }, { kind: 'printer', printer: 'printer-1', item: ROLLER })
    press('To the bench')
    putOn(BELT.answer)
    press('Turn it')

    // 2. Do one thing: agree to it
    press('That’ll do')

    // 3. Check: the printer’s page, and it is neat
    expect(shown().page?.kind).toBe('printer')
    expect(shown().save.settled[ROLLER]?.gears).toBe('neat')
  })
})
