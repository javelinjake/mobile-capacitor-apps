import type { Grower, Helper, Save } from '@ld/little-fixing-core'
import { bigDayWords, marrowGame as game, growers, joyceSays, lastYearWords, movedAlong, movedOver, saidWords, whereFitzCame } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { prizesFor } from '@/features/big-days/marrow-show/prizes'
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
  vi.useRealTimers()
})

const HERE = { room: 'allotments', at: { x: 25, y: 21 }, facing: 'up' } as const
const DAY = 34
const ID = 'marrow-show'
const words = bigDayWords[ID]!
const opened = (save: Partial<Save> = {}) => openPage({ kind: 'big-day', day: ID }, { save: { day: DAY, minute: 10 * 60 + 5, open: ['home', 'street', 'allotments'], ...save }, here: HERE })
type Page = ReturnType<typeof opened>

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const how = ({ shown }: Page) => shown().save.bigDays[ID]
const saying = () => screen.getByRole('status').textContent
const arrow = (page: Page, key: string) => fireEvent.keyDown(page.container.querySelector('[data-arrows]')!, { key })
const marrow = (who: string) => within(screen.getByRole('group', { name: 'Six marrows' })).getByRole('button', { name: new RegExp(`^${who}’s`) })
const numbers = () => ['Length', 'Middle', 'Stalk end'].map(name => screen.getByRole('button', { name: new RegExp(`^${name}`) }).textContent!.slice(name.length))

/** Along the table, with every number for every one of them, and a question mark by these. */
function measureThemAll(marked: readonly number[] = []) {
  for (let at = 0; at < game.OF_THEM; at++) {
    press('Measure it')
    if (marked.includes(at))
      press(/ Question mark by /)
    if (at < game.OF_THEM - 1)
      press('Next one')
  }
  // By now that is what the big button says as well.
  fireEvent.click(screen.getAllByRole('button', { name: 'The rosettes' }).at(-1)!)
}
/** To the end of the prizes, and what was said on the way. */
function andThen(): string[] {
  const heard = [saying()!]
  while (screen.queryByRole('button', { name: 'And then?' })) {
    press('And then?')
    heard.push(saying()!)
  }
  press('Show’s over')
  return heard
}

describe('the Marrow Show', () => {
  it('goes as well as it can for somebody who measures them all and does the sum, and says so', () => {
    // 1. Set up: every number written down, and a question mark by the two that do not add up
    const page = opened()
    const show = game.showFor(page.shown().save)
    measureThemAll(game.helpedIn(show))

    // 2. Do one thing: give the three rosettes to the right three, and tell everybody
    for (const at of game.rightOrder(show))
      fireEvent.click(marrow(show[at]!.who))
    press('That’s it')
    press('Say so')
    const heard = andThen()

    // 3. Check: Fitz is second, both of them have something to say for themselves, and it is written down
    expect(heard[0]).toContain(whereFitzCame.second.words)
    expect(heard.slice(1)).toEqual(game.helpedIn(show).map(at => `${show[at]!.who}: ${saidWords[show[at]!.who as Helper].words}`))
    expect(how(page)).toMatchObject({ went: 'said', place: 3 })
    expect(page.shown().line?.words).toBe(words.ends.said!.says[0]!.words)
  })

  it('goes just as well for somebody who says nothing, and is thanked for it round the back', () => {
    // 1. Set up: the same table, and the same two
    const page = opened()
    const show = game.showFor(page.shown().save)
    measureThemAll(game.helpedIn(show))
    for (const at of game.rightOrder(show))
      fireEvent.click(marrow(show[at]!.who))
    press('That’s it')

    // 2. Do one thing: say nothing
    press('Say nothing')
    const heard = andThen()

    // 3. Check: the two of them are the last to speak, and nobody else knows
    expect(heard.slice(-2).map(line => line.split(':')[0])).toEqual(game.helpedIn(show).map(at => show[at]!.who))
    expect(how(page)?.went).toBe('quiet')
  })

  it('has a rosette come off with a piece, for somebody who only looks at which is biggest', () => {
    // 1. Set up: the three biggest, whatever they are made of, without measuring anything
    const page = opened()
    const show = game.showFor(page.shown().save)
    const biggest = show.map((_, at) => at).toSorted((one, other) => game.inAll(show[other]!.sizes) - game.inAll(show[one]!.sizes))
    press('The rosettes')
    for (const at of biggest.slice(0, 3))
      fireEvent.click(marrow(show[at]!.who))

    // 2. Do one thing: say that is the order, with nothing marked, so nobody is asked anything
    press('That’s it')
    const heard = andThen()

    // 3. Check: something came off, and it still ended well
    expect(heard[0]).toMatch(/^You pin a rosette on/)
    expect(how(page)?.went).toBe('popped')
    expect(page.shown().line?.words).toBe(words.ends.popped!.says[0]!.words)
  })

  it('writes down each number as you measure it, and Joyce does the sum but never the last bit', () => {
    // 1. Set up: a marrow with nothing written down about it
    const page = opened()
    const [first] = game.showFor(page.shown().save)
    const before = numbers()

    // 2. Do one thing: measure one side of it, and then the rest
    press(/^Middle/)
    const one = [numbers(), saying()]
    press('Measure it')

    // 3. Check: that number, then all of them, and three of this is that
    expect(before).toEqual(['...', '...', '...'])
    expect(one).toEqual([['...', String(first!.sizes.middle), '...'], `${first!.sizes.middle}, across the middle.`])
    expect(numbers()).toEqual(game.MEASURES.map(measure => String(first!.sizes[measure])))
    expect(saying()).toBe(`Joyce: ${joyceSays.sums(game.oughtToBe(first!.sizes)).words}`)
  })

  it('has Joyce do the real sum from the numbers you wrote down, so that one that was helped does not add up', () => {
    // 1. Set up: this year’s six, and what she says about each
    const page = opened()
    const heard: { has: number[], says: number[] }[] = []

    // 2. Do one thing: measure them all, and listen
    for (let at = 0; at < game.OF_THEM; at++) {
      press('Measure it')
      heard.push({ has: numbers().map(Number), says: saying()!.match(/\d+/g)!.map(Number) })
      if (at < game.OF_THEM - 1)
        press('Next one')
    }

    // 3. Check: three times the middle and twice the stalk end, each time, and a long way off for exactly the two that were helped
    expect(heard.map(({ says }) => says)).toEqual(heard.map(({ has: [, middle, stalk] }) => [middle! * 3, stalk! * 2]))
    expect(heard.flatMap(({ has, says }, at) => Math.abs(has[0]! - says[0]!) > 9 || Math.abs(has[1]! - says[1]!) > 5 ? [at] : [])).toEqual(game.helpedIn(game.showFor(page.shown().save)))
  })

  it('takes the callipers a moment when things may move, and says nothing until they have shut', () => {
    // 1. Set up: the lights as they come, and a clock to wind on
    updatePrefs({ isSteady: false })
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] })
    opened()
    press('Measure it')
    const written = [numbers()]

    // 2. Do one thing: watch, for two seconds
    for (let frame = 0; frame < 120; frame++) {
      act(() => vi.advanceTimersByTime(16))
      if (numbers().join() !== written.at(-1)!.join())
        written.push(numbers())
    }

    // 3. Check: the three of them one after another, and not all at once
    expect(written.map(row => row.filter(number => number !== '...').length)).toEqual([0, 1, 2, 3])
  })

  it('costs nothing to look along, and leaves the rest to Joyce and some string once you have begun', () => {
    // 1. Set up: somebody who only looked, and somebody who measured one of them
    const looked = opened()
    press('The one after')
    act(() => looked.session.pressB())
    const before = how(looked)
    cleanup()
    const page = opened()
    press('Measure it')

    // 2. Do one thing: wander off
    act(() => page.session.pressB())

    // 3. Check: the first has not been, and the second has
    expect(before).toBeUndefined()
    expect(how(page)?.went).toBe('left')
  })

  it('can be judged with nothing but A and the arrows, and A is only ever one button', () => {
    // 1. Set up: what A would press, at every step
    const page = opened()
    const show = game.showFor(page.shown().save)
    const pressA = () => {
      const button = mainButton(page.container, LOOK_FIRST)
      const says = button?.textContent
      if (button)
        fireEvent.click(button)
      return says
    }

    // 2. Do one thing: measure two, put a question mark by the second, and give the rosettes to the first three
    const pressed = [pressA(), pressA(), pressA()]
    arrow(page, 'ArrowDown')
    arrow(page, 'ArrowDown')
    pressed.push(pressA())
    arrow(page, 'ArrowRight')
    arrow(page, 'ArrowRight')
    pressed.push(pressA())
    for (const key of ['ArrowRight', 'ArrowRight', 'ArrowRight']) {
      arrow(page, key)
      pressA()
    }
    arrow(page, 'ArrowDown')
    arrow(page, 'ArrowDown')
    arrow(page, 'ArrowRight')
    pressed.push(pressA())
    const asked = saying()
    pressed.push(pressA())
    arrow(page, 'ArrowRight')
    arrow(page, 'ArrowRight')
    pressed.push(pressA())

    // 3. Check: it did all of that, and there was nothing for A to press until one of the two had been picked
    expect(pressed).toEqual(['Measure it', 'Next one', 'Measure it', '?Mark it', 'The rosettes', 'That’s it', undefined, 'Say so'])
    expect(asked).toContain(`by ${show[1]!.who}’s`)
    expect(how(page)?.went).toMatch(/near|popped/)
  })

  it('walks along the table with the arrows, and everybody at it swears that it is all marrow', () => {
    // 1. Set up: the first of them
    const page = opened()
    const show = game.showFor(page.shown().save)

    // 2. Do one thing: go right to the end, and try to go off it
    const heard = Array.from({ length: game.OF_THEM }, () => {
      arrow(page, 'ArrowRight')
      return saying()
    })

    // 3. Check: each of them in turn, and then the last one again
    const says = show.map(({ who }) => `${who}: ${growers[who as Grower].says.words}`)
    expect(heard).toEqual([...says.slice(1), says.at(-1)])
  })

  it('has only three rosettes, and you can have one of them back', () => {
    // 1. Set up: all three given out
    const page = opened()
    const names = game.showFor(page.shown().save).map(({ who }) => who)
    press('The rosettes')
    for (const who of names.slice(0, 3))
      fireEvent.click(marrow(who))
    fireEvent.click(marrow(names[3]!))
    const full = [saying(), marrow(names[3]!).getAttribute('aria-pressed')]

    // 2. Do one thing: take the first one back
    fireEvent.click(marrow(names[0]!))

    // 3. Check: a fourth was refused kindly, and the other two have moved up
    expect(full[0]).toContain('There’s only the three')
    expect(full[1]).toBe('false')
    expect(names.slice(0, 3).map(who => marrow(who).textContent!.slice(0, 1))).toEqual([names[0]!.slice(0, 1), '1', '2'])
    expect(screen.getByRole('button', { name: 'That’s it' }).getAttribute('aria-disabled')).toBe('true')
  })

  it('starts with what one of last year’s two has to say about it', () => {
    // 1. Set up: a year after you found Dov and Wren, for each of the things you could have done about it
    const helped = game.showFor({ seed: 1, day: DAY })
    const answer = game.helpedIn(helped).map(at => helped[at]!.who)

    // 2. Do one thing: come to the next one
    const heard = ['said', 'quiet'].map((went) => {
      opened({ seed: 1, day: DAY + 84, bigDays: { [ID]: { year: 1, went, answer: answer.join(', ') } } })
      const first = saying()
      cleanup()
      return first
    })

    // 3. Check: the same person, and not the same thing
    const table = game.showFor({ seed: 1, day: DAY + 84 }).map(({ who }) => who)
    const back = answer.find(who => table.includes(who))!
    const { said, quiet } = lastYearWords[back as Helper]
    expect(heard).toEqual([said, quiet].map(({ words: line }) => `${back}: ${line}`))
  })

  it.each([['three honest ones', 'quiet'], ['one that has been helped', 'popped']])('takes walking off from the last question as saying nothing, with rosettes on %s', (_, went) => {
    // 1. Set up: everything measured, the right two marked, and three rosettes given out
    const page = opened()
    const show = game.showFor(page.shown().save)
    const helped = game.helpedIn(show)
    measureThemAll(helped)
    const right = game.rightOrder(show)
    for (const at of went === 'quiet' ? right : [helped[0]!, right[1]!, right[2]!])
      fireEvent.click(marrow(show[at]!.who))
    press('That’s it')
    const ifShutNow = how(page)?.went

    // 2. Do one thing: wander off without an answer
    press('Wander off')

    // 3. Check: it is how you judged it, not Joyce with some string, and shutting the app there comes to the same
    expect([ifShutNow, how(page)?.went, how(page)?.isGoing]).toEqual([went, went, undefined])
    expect(page.shown().line?.words).toMatch(went === 'quiet' ? words.ends.quiet!.says[0]!.words : /^You pin a rosette on/)
  })

  it('does not say so for somebody who presses Enter once too often', () => {
    // 1. Set up: three rosettes out, one marked, and the keyboard on the button that says so
    const page = opened()
    const show = game.showFor(page.shown().save)
    press(/ Question mark by /)
    press('The rosettes')
    for (const at of game.rightOrder(show))
      fireEvent.click(marrow(show[at]!.who))
    const button = screen.getByRole('button', { name: 'That’s it' })
    button.focus()

    // 2. Do one thing: press it
    fireEvent.click(button)

    // 3. Check: the question is up, and the keyboard is on neither of the answers
    expect(screen.getByRole('button', { name: 'Say so' })).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByRole('dialog'))
  })

  it('puts the first and the third right without a word, if that was all there was wrong', () => {
    // 1. Set up: the right three, with the red where the yellow should be
    const show = game.showFor({ seed: 4, day: DAY })
    const right = game.rightOrder(show)
    const judging = { rosettes: right.toReversed(), marked: [], isSaid: false }

    // 2. Do one thing: give out the prizes
    const prizes = prizesFor(show, judging)

    // 3. Check: Fitz first, then Joyce in her bee gloves, and then something falls off two of the others
    expect(prizes[1]!.line).toBe(movedAlong)
    expect(prizes.at(-1)!.rosettes).toEqual(right)
    expect(prizes.slice(2).map(({ going }) => going)).toEqual(game.helpedIn(show))
  })

  it('sees that the right three go home with the rosettes, when one went to a smaller one', () => {
    // 1. Set up: Fitz second, and the red one on an honest marrow that is not one of the three biggest
    const show = game.showFor({ seed: 4, day: DAY })
    const right = game.rightOrder(show)
    const small = show.findIndex(({ helped }, at) => !helped && !right.includes(at))
    const judging = { rosettes: [small, right[1]!, right[0]!], marked: game.helpedIn(show), isSaid: false }

    // 2. Do one thing: give out the prizes
    const prizes = prizesFor(show, judging)

    // 3. Check: Joyce moves one, and says so, before the two of them thank you for having all three in the right places
    expect(prizes[1]!.line).toBe(movedOver)
    expect(prizes.slice(1).every(({ rosettes }) => rosettes.join() === right.join())).toBe(true)
  })

  it('has Joyce do the sum again for one you have measured, whenever you come back to it', () => {
    // 1. Set up: the first of them measured, and the one after it looked at
    const page = opened()
    const [first] = game.showFor(page.shown().save)
    press('Measure it')
    press('Ask Joyce')
    const straightAfter = saying()
    press('The one after')
    press('Ask Joyce')
    const notMeasured = saying()

    // 2. Do one thing: go back, and ask her
    press('The one before')
    press('Ask Joyce')

    // 3. Check: that one’s sum, which she had only just said the first time, and does not have for one with no numbers
    expect(saying()).toBe(`Joyce: ${joyceSays.sums(game.oughtToBe(first!.sizes)).words}`)
    expect([straightAfter, notMeasured]).toEqual([`Joyce: ${joyceSays.rule.words}`, `Joyce: ${joyceSays.rule.words}`])
  })
})
