import { pancakeGame as game, LANDS_ON, obstacleWords, raceWords, village } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { headFor, isInSight, keepingInSight, RACERS } from '@/features/big-days/pancake-race/course'
import { LOOK_FIRST, mainButton } from '@/features/buttons/main-button'
import { standInCanvas } from '../canvas'
import { openPage } from '../page'

/** Frames only go on when the test says so. */
let now = 0
const frames = new Map<number, FrameRequestCallback>()

beforeEach(() => {
  standInCanvas()
  now = 1000
  frames.clear()
  let asked = 0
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

const PAGE = { kind: 'big-day', day: 'pancake-race' } as const
const HERE = { room: 'street', at: { x: 6, y: 13 }, facing: 'up' } as const
const save = { day: 65, minute: 11 * 60 + 5, open: village.areas.map(({ id }) => id), hasTicket: true }
const opened = (more: object = {}) => openPage(PAGE, { save: { ...save, ...more }, here: HERE })
type Page = ReturnType<typeof opened>

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const courseIn = ({ shown }: Page) => game.courseFor(shown().save)
const went = ({ shown }: Page) => shown().save.bigDays['pancake-race']
/** Somewhere it can be read. The longest line is on the page twice, once to keep room for it. */
const isThere = (words: string | RegExp) => screen.queryAllByText(words).some(found => !found.closest('[aria-hidden="true"]'))

/** Thirty frames a second, until something is so, and never for longer than a minute. */
function waitUntil(isSo: () => boolean) {
  for (let frame = 0; frame < 1800 && !isSo(); frame++) {
    now += 1000 / 30
    const due = [...frames.values()]
    frames.clear()
    act(() => due.forEach(next => next(now)))
  }
  expect(isSo()).toBe(true)
}

/** Walks to the end of the street, high or low at each as `choose` says. */
function walkRound(page: Page, choose: (wants: 'low' | 'high', index: number) => 'low' | 'high') {
  press('Walk it')
  courseIn(page).forEach(({ wants }, index) => {
    press(`Flip it ${choose(wants, index)}`)
    press('Look out')
    press('On you go')
  })
  press('On you go')
}

describe('the Pancake Race', () => {
  it('is second for somebody who walks it and thinks, and then everybody drops one', () => {
    // 1. Set up: the page
    const page = opened()

    // 2. Do one thing: say the right height at every mark, and throw the last one up with the rest of them
    walkRound(page, wants => wants)
    const atTheLine = isThere(raceWords.second)
    press('All together, then')
    press('Catch it')
    const isOnSomebody = LANDS_ON.some(([, says]) => isThere(says))
    press('Have a pancake')

    // 3. Check: second, which is as good as it gets, and one of them is wearing a pancake
    expect(atTheLine).toBe(true)
    expect(isOnSomebody).toBe(true)
    expect(page.shown().page).toBeNull()
    expect(went(page)).toEqual({ year: 1, went: 'second', place: 2 })
  })

  it('is last for somebody who gets every one of them the wrong way up, and that is the one with the bowl', () => {
    // 1. Set up: the page
    const page = opened()

    // 2. Do one thing: say the wrong height at every mark
    walkRound(page, wants => wants === 'low' ? 'high' : 'low')

    // 3. Check: last, with the biggest cheer of the day
    expect(isThere(raceWords.last)).toBe(true)
    expect(went(page)).toMatchObject({ went: 'last', place: 6 })
  })

  it('is run by flipping at the chalk and catching it as it comes down', () => {
    // 1. Set up: off at a run, as far as the first chalk mark
    const page = opened()
    const [first] = courseIn(page)
    press('Run it')
    press('Flip it')
    const isTooKeen = isThere(`Sunita: ${raceWords.chalk}`)

    // 2. Do one thing: let it go up, and put the pan out as it comes down
    waitUntil(() => screen.queryByRole('button', { name: 'Catch it' }) !== null)
    const started = now
    waitUntil(() => now - started >= first!.seconds * 1000)
    press('Catch it')
    waitUntil(() => screen.queryByRole('button', { name: 'Flip it' }) !== null)

    // 3. Check: nothing came of being too keen, and it is in the pan
    expect(isTooKeen).toBe(true)
    expect(isThere(obstacleWords[first!.obstacle].well)).toBe(true)
  })

  it('has whoever your last one is on in the picture, on a narrow one, and leaves a wide one alone', () => {
    // 1. Set up: you in the middle at 100, with somebody at 170 to one side and at 30 to the other
    const [narrow, wide] = [90, 300]

    // 2. Do one thing: have each of them in the picture
    const middles = [170, 30].map(x => keepingInSight(100, narrow, x))
    const untouched = [170, 30].map(x => keepingInSight(100, wide, x))

    // 3. Check: both are inside the edges of the narrow one, and the wide one has not moved
    expect(Math.abs(170 - middles[0]!)).toBeLessThan(narrow / 2)
    expect(Math.abs(30 - middles[1]!)).toBeLessThan(narrow / 2)
    expect(untouched).toEqual([100, 100])
  })

  it('flips it for A the first time, after a finger that slid off the button before it lifted', () => {
    // 1. Set up: off at a run, and a finger put down on the button too soon, that never lifted there
    opened()
    press('Run it')
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Flip it' }))
    waitUntil(() => screen.queryByRole('button', { name: 'Catch it' }) !== null)

    // 2. Do one thing: press it with a key, long before it is down
    press('Catch it')

    // 3. Check: the one press was heard, and she says so
    expect(isThere(`Sunita: ${raceWords.tooSoon}`)).toBe(true)
  })

  it('has it come down on whatever is there when nobody catches it, and Bex’s grip only hangs on to the first', () => {
    // 1. Set up: off at a run
    const page = opened()
    const [, second] = courseIn(page)
    press('Run it')

    // 2. Do one thing: never put the pan out, for two of them
    waitUntil(() => isThere(raceWords.held))
    const isHeld = isThere('Flip 2 of 5.')
    waitUntil(() => isThere(obstacleWords[second!.obstacle].dropped))

    // 3. Check: the first hung on by its edge, and the second is on the floor, or on a duck
    expect(isHeld).toBe(true)
    expect(isThere('Flip 3 of 5. One dropped.')).toBe(true)
  })

  it('can be walked from half way by somebody who has had enough of running', () => {
    // 1. Set up: off at a run, and one flipped
    const page = opened()
    press('Run it')
    waitUntil(() => isThere('Flip 2 of 5.'))

    // 2. Do one thing: say that you will walk the rest
    press('Walk the rest')

    // 3. Check: it says what is there, and asks how high
    expect(isThere(obstacleWords[courseIn(page)[1]!.obstacle].ahead)).toBe(true)
    expect(screen.getByRole('button', { name: 'Flip it high' })).toBeTruthy()
  })

  it('catches the one in the air for somebody who says they will walk the rest', () => {
    // 1. Set up: off at a run, and the first one just gone up
    const page = opened()
    press('Run it')
    waitUntil(() => screen.queryByRole('button', { name: 'Catch it' }) !== null)

    // 2. Do one thing: say that you will walk the rest, with it still up there
    press('Walk the rest')
    waitUntil(() => screen.queryByRole('button', { name: 'On you go' }) !== null)

    // 3. Check: it came down in the pan, and that is what is said
    expect(isThere(obstacleWords[courseIn(page)[0]!.obstacle].well)).toBe(true)
    expect(isThere('Flip 2 of 5.')).toBe(true)
  })

  it('only has the way home to offer somebody who has run all five of them', () => {
    // 1. Set up: at a run, with the last of the five just down, and nothing caught
    opened()
    press('Run it')
    waitUntil(() => isThere(/^All five done/))
    const isAsked = screen.queryByRole('button', { name: /^(Flip it|Catch it|Walk the rest)$/ }) !== null

    // 2. Do one thing: go on
    press('On you go')

    // 3. Check: nobody asked for a sixth, and it is last, over the line, with the biggest cheer of the day
    expect(isAsked).toBe(false)
    expect(isThere(raceWords.last)).toBe(true)
  })

  it('tells somebody who walks it what is at the first mark before it asks how high', () => {
    // 1. Set up: the page
    const page = opened()

    // 2. Do one thing: say that you will walk it
    press('Walk it')

    // 3. Check: what is in the way is there to be read, and so is Marta
    expect(isThere(obstacleWords[courseIn(page)[0]!.obstacle].ahead)).toBe(true)
    expect(isThere(`Marta: ${raceWords.walk}`)).toBe(true)
  })

  it('keeps what is in the way home out of the picture until you have turned round', () => {
    // 1. Set up: the five marks
    const course = courseIn(opened())

    // 2. Do one thing: look at all of them from the line, and again from the far end of the street
    const [from, atTheEnd] = [0, game.COURSE.out].map(gone => course.map(mark => isInSight(mark, gone)))

    // 3. Check: only the three on the way up, and then all five
    expect(from).toEqual([true, true, true, false, false])
    expect(atTheEnd).toEqual([true, true, true, true, true])
  })

  it.each(LANDS_ON.map(([who]) => who))('has yours come down on %s in the picture when that is what it says, and nobody has two', (who) => {
    // 1. Set up: all six of you, with a pan each
    // 2. Do one thing: throw the lot of them up
    const heads = RACERS.map(racer => headFor(racer, who))

    // 3. Check: yours is on them, and there are six heads with one on
    expect(heads[0]).toBe(who)
    expect(new Set(heads).size).toBe(RACERS.length)
  })

  it('can be played with nothing but A and the arrows', () => {
    // 1. Set up: walking it, and only what A and the arrows of the handheld do
    const page = opened()
    const a = () => fireEvent.click(mainButton(page.container, LOOK_FIRST)!)
    const arrow = (key: string) => fireEvent.keyDown(page.container.querySelector('[data-arrows]')!, { key })
    press('Walk it')

    // 2. Do one thing: go up for high and down for low, five times
    for (const { wants } of courseIn(page)) {
      arrow(wants === 'high' ? 'ArrowUp' : 'ArrowDown')
      a()
      a()
      a()
    }
    a()

    // 3. Check: round, and second
    expect(isThere(raceWords.second)).toBe(true)
    expect(went(page)).toMatchObject({ went: 'second' })
  })
})
