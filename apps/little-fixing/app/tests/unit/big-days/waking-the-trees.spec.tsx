import type { wakingGame } from '@ld/little-fixing-core'
import { bigDayWords, wakingGame as game, NOISES, treeWords, village } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { inKnocks } from '@/features/big-days/waking-the-trees/words'
import { LOOK_FIRST, mainButton } from '@/features/buttons/main-button'
import { sound } from '@/lib/sound'
import { standInCanvas } from '../canvas'
import { openPage } from '../page'

/** Frames and the clock only go on when the test says so. */
let now = 0
const frames = new Map<number, FrameRequestCallback>()

beforeEach(() => {
  standInCanvas()
  now = 1000
  frames.clear()
  let asked = 0
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((next) => {
    frames.set(++asked, next)
    return asked
  })
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(id => void frames.delete(id))
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const PAGE = { kind: 'big-day', day: 'waking-the-trees' } as const
const HERE = { room: 'allotments', at: { x: 31, y: 12 }, facing: 'up' } as const
const save = { day: 62, minute: 17 * 60 + 5, open: village.areas.map(({ id }) => id), hasTicket: true }
const opened = () => openPage(PAGE, { save, here: HERE })
type Page = ReturnType<typeof opened>

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const picture = () => screen.getByTestId('big-day-picture').getAttribute('aria-label')
const treesIn = ({ shown }: Page) => game.treesFor(shown().save)
const beaten = (tree: wakingGame.Tree) => tree.choices.find(choice => choice !== tree.beat)!

/** So many seconds of frames, sixty of them each. */
function wait(seconds: number) {
  for (let gone = 0; gone < seconds; gone += 1 / 60) {
    now += 1000 / 60
    const due = [...frames.values()]
    frames.clear()
    act(() => due.forEach(frame => frame(now)))
  }
}

/** Knocks a beat back, twice as slowly as Fitz. */
function knock(beat: wakingGame.Beat) {
  let before = 0
  for (const at of game.knocksAt(beat)) {
    now += (at - before) * 2000
    before = at
    press('Knock')
  }
}

describe('waking the Trees', () => {
  it('is woken by knocking back what you heard, all three, and then everybody makes a noise', () => {
    // 1. Set up: the page, and the three beats
    const page = opened()

    // 2. Do one thing: hear each and knock it back, and then make every noise there is
    for (const tree of treesIn(page)) {
      press('Hear the beat')
      knock(tree.beat)
      press(/On to the next one|That’s all three/)
    }
    for (let noise = 0; noise < 4; noise++)
      press('Make a noise')
    press('Listen')
    press('Have some toast')

    // 3. Check: the page has gone, it went the best way it can, and somebody says so
    expect(page.shown().page).toBeNull()
    expect(page.shown().save.bigDays['waking-the-trees']).toEqual({ year: 1, went: 'all', place: 3 })
    expect(page.shown().line?.words).toBe(bigDayWords['waking-the-trees']!.ends.all!.says[0]!.words)
  })

  it('is played just as well by somebody who never taps: the picture says the beat, and it is one of three buttons', () => {
    // 1. Set up: the first tree, having heard it
    const page = opened()
    const [tree] = treesIn(page)
    press('Hear the beat')
    const heard = picture()!.match(/Fitz has tapped (.*)\.$/)![1]!

    // 2. Do one thing: press the one that says the same
    press(heard)

    // 3. Check: that was the beat, and the tree is awake, and says how
    expect(heard).toBe(inKnocks(tree!.beat))
    expect(screen.getByText(treeWords[tree!.id].wakes)).toBeTruthy()
    expect(screen.getByText('1 awake, 2 to go')).toBeTruthy()
  })

  it('taps the beat out in time, once for every knock, and only then is it your turn', () => {
    // 1. Set up: the first tree, and something counting the taps
    const page = opened()
    const [tree] = treesIn(page)
    const play = vi.spyOn(sound, 'play').mockImplementation(() => {})
    const taps = () => play.mock.calls.filter(([name]) => name === 'wake-pan').length

    // 2. Do one thing: ask to hear it, and wait
    press('Hear the beat')
    const atOnce = [taps(), screen.queryByText('Sh. Listen.') !== null]
    wait(game.knocksAt(tree!.beat).at(-1)! + 0.4)
    const byTheEnd = taps()
    wait(1)

    // 3. Check: nothing until he starts, four in all, and then he says it is yours
    expect(atOnce).toEqual([0, true])
    expect(byTheEnd).toBe(4)
    expect(screen.queryByText('Sh. Listen.')).toBeNull()
    expect(screen.getByText(/Now you knock it back/)).toBeTruthy()
  })

  it('lets a tree have a lie-in after two wrong ones, crosses the first off, and minds neither', () => {
    // 1. Set up: the first tree, and a beat that is not its own
    const page = opened()
    const [tree] = treesIn(page)
    press('Hear the beat')
    const wrong = inKnocks(beaten(tree!))

    // 2. Do one thing: say it was that one, and then the other wrong one
    press(wrong)
    const isCrossedOff = screen.getByRole<HTMLButtonElement>('button', { name: wrong }).disabled
    press(inKnocks(tree!.choices.find(choice => choice !== tree!.beat && choice !== beaten(tree!))!))

    // 3. Check: whoever’s it is has something kind to say, and you go on to the next
    expect(isCrossedOff).toBe(true)
    expect(screen.getByText(`${tree!.who}: ${treeWords[tree!.id].liesIn}`)).toBeTruthy()
    expect(page.shown().save.bigDays['waking-the-trees']).toMatchObject({ went: 'none', place: 0, isGoing: true })
    expect(screen.getByRole('button', { name: 'On to the next one' })).toBeTruthy()
  })

  it('never counts a noise that nobody could make head or tail of, or a stop half way through', () => {
    // 1. Set up: the first tree
    const page = opened()
    const [tree] = treesIn(page)
    press('Hear the beat')

    // 2. Do one thing: bang away with no waits in it, then knock twice and stop for a while, and then do it properly
    for (let banged = 0; banged < 4; banged++) {
      now += 200
      press('Knock')
    }
    const isUnsure = screen.queryByText(/couldn’t tell you which it was/) !== null
    press('Knock')
    now += 300
    press('Knock')
    now += 5000
    knock(tree!.beat)

    // 3. Check: he only asked for it again, and then it woke
    expect(isUnsure).toBe(true)
    expect(screen.getByText(treeWords[tree!.id].wakes)).toBeTruthy()
  })

  it('can be played with nothing but A and the arrows', () => {
    // 1. Set up: the page, and only what A and the arrows of the handheld do
    const page = opened()
    const [tree] = treesIn(page)
    const a = () => fireEvent.click(mainButton(page.container, LOOK_FIRST)!)
    const arrow = (key: string) => fireEvent.keyDown(page.container.querySelector('[data-arrows]')!, { key })

    // 2. Do one thing: hear it, go up to the three, along to the right one, and press A
    a()
    arrow('ArrowUp')
    arrow('ArrowLeft')
    for (let along = 0; along < tree!.choices.indexOf(tree!.beat); along++)
      arrow('ArrowRight')
    a()

    // 3. Check: it is awake, and A goes on to the next
    expect(screen.getByText(treeWords[tree!.id].wakes)).toBeTruthy()
    expect(mainButton(page.container, LOOK_FIRST)!.textContent).toBe('On to the next one')
  })

  it('leaves the keyboard on Knock when the beat it was on is crossed off', () => {
    // 1. Set up: the first tree, heard, and the keyboard on a beat that is not its own
    const page = opened()
    const [tree] = treesIn(page)
    press('Hear the beat')
    const wrong = screen.getByRole('button', { name: inKnocks(beaten(tree!)) })
    wrong.focus()

    // 2. Do one thing: press it
    fireEvent.click(wrong)

    // 3. Check: that one is crossed off, and the keyboard is somewhere that can still be pressed
    expect((wrong as HTMLButtonElement).disabled).toBe(true)
    expect(document.activeElement!.textContent).toBe('Knock')
  })

  it('hears the very first knock at the next tree from A, after a finger woke the one before', () => {
    // 1. Set up: a finger on Knock, whose last knock wakes the tree, so that there is no button left to lift it from
    const page = opened()
    const [first, second] = treesIn(page)
    press('Hear the beat')
    let before = 0
    for (const at of game.knocksAt(first!.beat)) {
      now += (at - before) * 1000
      before = at
      fireEvent.pointerDown(screen.getByRole('button', { name: 'Knock' }))
    }
    press('On to the next one')
    press('Hear the beat')

    // 2. Do one thing: knock the next beat with A
    knock(second!.beat)

    // 3. Check: not one of them was missed, and it is awake
    expect(screen.getByText(treeWords[second!.id].wakes)).toBeTruthy()
  })

  it('has everybody stop, and Fitz drop the pan, when none of them wake up', () => {
    // 1. Set up: the page
    const page = opened()

    // 2. Do one thing: get every one of them wrong twice
    for (const tree of treesIn(page)) {
      press('Hear the beat')
      for (const choice of tree.choices.filter(one => one !== tree.beat))
        press(inKnocks(choice))
      press(/On to the next one|That’s all three/)
    }

    // 3. Check: nobody is asked to shout, and it is over, the way that everybody will be talking about
    expect(page.shown().page).toBeNull()
    expect(page.shown().save.bigDays['waking-the-trees']).toEqual({ year: 1, went: 'none', place: 0 })
    expect(NOISES).not.toContain(page.shown().line?.words)
  })
})
