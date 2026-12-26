import type { mendingGame } from '@ld/little-fixing-core'
import { bigDayWords, breakCalled, mendingGame as game, mendingRemarks, mendingThings, village } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LONGEST_ASKED } from '@/features/big-days/mending-morning/words'
import { LOOK_FIRST, mainButton } from '@/features/buttons/main-button'
import { standInCanvas } from '../canvas'
import { openPage } from '../page'

beforeEach(standInCanvas)
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const PAGE = { kind: 'big-day', day: 'mending-morning' } as const
const HERE = { room: 'street', at: { x: 16, y: 13 }, facing: 'up' } as const
const save = { day: 6, minute: 9 * 60 + 5 }
const opened = () => openPage(PAGE, { save, here: HERE })
type Page = ReturnType<typeof opened>

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const picture = () => screen.getByTestId('big-day-picture').getAttribute('aria-label')
const queueIn = ({ shown }: Page) => game.mendingMorningFor(shown().save)

/** Opens the bag, says how it broke and what the next one is to be made of. */
function read({ broke, plastic }: mendingGame.Reading) {
  press('Open the bag')
  press(breakCalled(broke).name)
  press(new RegExp(`^${plastic}`))
}

describe('mending Morning', () => {
  it('is eight bags, and everything in them mended when you read every one of them right', () => {
    // 1. Set up: the page, and what is in the bags
    const page = opened()
    const queue = queueIn(page)

    // 2. Do one thing: say the right thing about every one, and send them all home
    for (const thing of queue) {
      read(thing)
      press(/Next, please|That’s all of them/)
    }

    // 3. Check: the page has gone, it went the best way it can, Sunita says so, and a village hour went by
    expect(page.shown().page).toBeNull()
    expect(page.shown().save.bigDays['mending-morning']).toEqual({ year: 1, went: 'all', place: 8 })
    expect(page.shown().line?.words).toBe(bigDayWords['mending-morning']!.ends.all!.says[0]!.words)
    expect(page.shown().save.minute).toBe(save.minute + 60)
  })

  it('has Len tape up the ones you did not, and says what the answer was', () => {
    // 1. Set up: the first bag
    const page = opened()
    const [thing] = queueIn(page)
    const wrong = village.plastics.find(({ id }) => id !== thing!.plastic)!.id

    // 2. Do one thing: read the break right, and the plastic wrong
    read({ broke: thing!.broke, plastic: wrong })

    // 3. Check: there is tape on it, they have something kind to say, and you know for next time
    expect(picture()).toContain(`${mendingThings[thing!.id].name}, with a lot of tape round it`)
    expect(screen.getByText(new RegExp(`${mendingThings[thing!.id].taped}$`))).toBeTruthy()
    expect(screen.getByText(`It wanted ${thing!.plastic}, not ${wrong}.`)).toBeTruthy()
    expect(screen.getByText('0 mended, 1 taped, 7 to go')).toBeTruthy()
  })

  it('has them tell you where it lives when you turn it over, and never says what broke it until you have', () => {
    // 1. Set up: a bag, open
    const page = opened()
    const [thing] = queueIn(page)
    press('Open the bag')
    const before = picture()

    // 2. Do one thing: turn it over
    press('Turn it over')

    // 3. Check: there is the clue, and the picture is of the back of it, and neither view gives the break away
    expect(screen.getByText(`${thing!.who}: ${mendingThings[thing!.id].clue}`)).toBeTruthy()
    expect([before, picture()].map(words => words?.includes(', broken'))).toEqual([true, false])
    expect(picture()).toContain('turned over, with a label tied to the back')
  })

  it('can be played with nothing but A and the arrows', () => {
    // 1. Set up: the page, and only what A and the arrows of the handheld do
    const page = opened()
    const [thing] = queueIn(page)
    const a = () => fireEvent.click(mainButton(page.container, LOOK_FIRST)!)
    const arrow = (key: string) => fireEvent.keyDown(page.container.querySelector('[data-arrows]')!, { key })

    // 2. Do one thing: open the bag, go to the first of the breaks and press it, and then to the first of the plastics
    a()
    arrow('ArrowUp')
    arrow('ArrowUp')
    a()
    arrow('ArrowUp')
    arrow('ArrowUp')
    arrow('ArrowUp')
    a()

    // 3. Check: that was an answer, whether or not it was the right one, and A goes on to the next
    expect(page.shown().save.bigDays['mending-morning']).toMatchObject({ isGoing: true })
    expect(mainButton(page.container, LOOK_FIRST)!.textContent).toBe('Next, please')
    expect(queueIn(page)[0]).toEqual(thing)
  })

  it('has the keyboard on the very button the arrows have come to, for the breaks and for the plastics', () => {
    // 1. Set up: a bag open, with only a keyboard
    const page = opened()
    const box = page.container.querySelector('[data-arrows]')!
    const to = (key: string, times: number) => Array.from({ length: times }).forEach(() => fireEvent.keyDown(box, { key }))
    press('Open the bag')

    // 2. Do one thing: go up to the first of the breaks, press it, and go up to the first of the plastics
    const buttonsHaveIt = () => screen.getAllByRole('button').includes(document.activeElement as HTMLElement)
    to('ArrowUp', 2)
    const onABreak = [buttonsHaveIt(), document.activeElement!.textContent]
    fireEvent.click(document.activeElement!)
    to('ArrowUp', 2)
    const isOnAPlastic = buttonsHaveIt()

    // 3. Check: each is one you can press and hear read out, and no two things on the page answer to one name
    const ids = [...page.container.querySelectorAll('[id]')].map(({ id }) => id)
    expect(onABreak).toEqual([true, 'Worn'])
    expect(isOnAPlastic).toBe(true)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('has Enter go on to the next bag as soon as one is settled, with nothing to hunt for', () => {
    // 1. Set up: the first bag, open, and the keyboard on whatever was pressed last
    const page = opened()
    const [thing] = queueIn(page)
    const pressed = (name: string | RegExp) => {
      screen.getByRole('button', { name }).focus()
      press(name)
    }
    pressed('Open the bag')
    pressed(breakCalled(thing!.broke).name)

    // 2. Do one thing: say what to make the next one of
    pressed(new RegExp(`^${thing!.plastic}`))

    // 3. Check: the keyboard has come along, to the only thing there is to do next
    expect(document.activeElement!.textContent).toBe('Next, please')
  })

  it('carries on with the next bag when the app was shut half way, and what was settled stays settled', () => {
    // 1. Set up: the first right and the second wrong, and the app shut
    const before = opened()
    const [first, second, third] = queueIn(before)
    read(first!)
    press('Next, please')
    read({ broke: second!.broke, plastic: village.plastics.find(({ id }) => id !== second!.plastic)!.id })
    const { save: left } = before.shown()
    cleanup()

    // 2. Do one thing: open it again that morning, and see to one more
    const page = openPage(PAGE, { save: left, here: HERE })
    read(third!)

    // 3. Check: it was the third bag, and two out of three
    expect(screen.getByText('2 mended, 1 taped, 5 to go')).toBeTruthy()
    expect(page.shown().save.bigDays['mending-morning']).toMatchObject({ went: 'some', place: 2, isGoing: true })
  })

  it('ends as it went when B shuts the page after the last bag', () => {
    // 1. Set up: every one of them right, and "That’s all of them" not pressed
    const page = opened()
    const queue = queueIn(page)
    queue.forEach((thing, index) => {
      read(thing)
      if (index < queue.length - 1)
        press('Next, please')
    })

    // 2. Do one thing: press B
    act(() => page.session.pressB())

    // 3. Check: Len says what he says for eight, a whole hour went by, and nobody thinks you wandered off
    expect(page.shown().save.bigDays['mending-morning']).toEqual({ year: 1, went: 'all', place: 8 })
    expect(page.shown().line?.words).toBe(bigDayWords['mending-morning']!.ends.all!.says[0]!.words)
    expect(page.shown().save.minute).toBe(save.minute + 60)
  })

  it('has somebody say something as each one is settled, something else the next year, and nobody over the last', () => {
    // 1. Set up: the same morning this year and the next
    const said = (day: number) => {
      const page = openPage(PAGE, { save: { ...save, day }, here: HERE })
      const queue = queueIn(page)
      const remarks = queue.map((thing, index) => {
        read(index === 1 ? { ...thing, broke: thing.broke === 'worn' ? 'snapped' : 'worn' } : thing)
        const { textContent } = page.container.querySelector('.lf-asked [role="status"]')!
        if (index < queue.length - 1)
          press('Next, please')
        return textContent
      })
      cleanup()
      return remarks
    }

    // 2. Do one thing: play both, with the second bag read wrong
    const [now, next] = [said(6), said(6 + 84)]

    // 3. Check: the words for the first right, the first taped and the second right, and other people’s the next year
    const inOrder = ({ right, taped }: typeof mendingRemarks[number]) => [right[0], taped[0], ...right.slice(1, 6)].map(line => `${line!.who}: ${line!.words}`)
    expect(now).toEqual([...inOrder(mendingRemarks[0]), ''])
    expect(next).toEqual([...inOrder(mendingRemarks[1]), ''])
  })

  it('never has more to say on the side than the longest question, so nothing on the page is pushed down for it', () => {
    // 1. Set up: everything anybody might say on the side
    const said = mendingRemarks.flatMap(({ right, taped }) => [...right, ...taped]).map(({ who, words }) => `${who}: ${words}`)

    // 2. Do one thing: find any that is longer than the room that is kept for it
    const tooLong = said.filter(words => words.length > LONGEST_ASKED.length)

    // 3. Check: none, so the room is only what the question wants
    expect(tooLong).toEqual([])
    expect(LONGEST_ASKED).toMatch(/\?$/)
  })

  it('costs nothing to look at and go away again, and counts as having been once you have seen to somebody', () => {
    // 1. Set up: somebody who only looks in the bag, and somebody who sees to one of them
    const looker = opened()
    press('Open the bag')
    act(() => looker.session.pressB())
    const lookedAt = looker.shown().save
    cleanup()
    const helper = opened()
    read(queueIn(helper)[0]!)

    // 2. Do one thing: the second wanders off
    act(() => helper.session.pressB())

    // 3. Check: the first can come back, and the second was there, with a kind word and half the time gone
    expect(lookedAt.bigDays['mending-morning']).toBeUndefined()
    expect(lookedAt.minute).toBe(save.minute)
    expect(helper.shown().save.bigDays['mending-morning']).toEqual({ year: 1, went: 'few', place: 1 })
    expect(helper.shown().line?.words).toBe(bigDayWords['mending-morning']!.left[0]!.words)
    expect(helper.shown().save.minute).toBe(save.minute + 30)
  })
})
