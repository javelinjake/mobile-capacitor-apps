import type { eggGame, Save } from '@ld/little-fixing-core'
import { eggGame as game, hardWords, hidingWords, seekerWords, village, whoIsIn } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { homeOf } from '@/features/big-days/egg-hunt/street'
import { LOOK_FIRST, mainButton } from '@/features/buttons/main-button'
import { SPOTS } from '@/world/art/big-days/egg-hunt/where'
import { places } from '@/world/places'
import { eggsIn, hiddenWell } from '../../../../core/tests/hide-well'
import { standInCanvas } from '../canvas'
import { openPage } from '../page'

/** The Saturday, at five past ten. */
const ID = 'egg-hunt'
const onTheSaturday = (more: Partial<Save> = {}): Partial<Save> => ({ day: 83, minute: 605, open: ['home', 'street'], ...more })

beforeEach(standInCanvas)
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const opened = (more: Partial<Save> = {}) => openPage({ kind: 'big-day', day: ID }, { save: onTheSaturday(more) })
type Page = ReturnType<typeof opened>

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const main = () => screen.getByRole('dialog').querySelector<HTMLButtonElement>('.lf-foot .btn-primary')!
const says = () => screen.getByRole('status').textContent
const NAMES: Record<eggGame.EggKind, RegExp> = { bright: /^Bright/, clear: /^Clear/, bouncy: /^Bouncy/, silk: /^Shiny/, wood: /^Wooden/, glow: /^Glowing/ }

/** Marta, and then each of the three. */
function hearThemOut() {
  for (let word = 0; word < 4; word++)
    fireEvent.click(main())
}
/** Goes along to a place, whichever way round, with that egg in your hand. */
function hideAt({ place, kind }: eggGame.HiddenEgg) {
  const name = hidingWords[place]!.name
  for (let step = 0; step < 30 && !screen.getByTestId('big-day-picture').getAttribute('aria-label')!.includes(`close to: ${name}.`); step++)
    press('The next place')
  press(NAMES[kind])
  press('Hide one here')
}
/** Presses on through the looking, and keeps everything that was said on the way. */
function watch(): string[] {
  const heard: string[] = []
  for (let step = 0; step < 60 && screen.queryByRole('button', { name: 'Go on' }); step++) {
    heard.push(says()!)
    press('Go on')
  }
  return heard
}
const hideAll = ({ shown }: Page, hidden = hiddenWell(shown().save, null)) => hidden.forEach(hideAt)

describe('the Egg Hunt', () => {
  it('goes the best way it can for somebody who listens, and hides them where each of the three will look', () => {
    // 1. Set up: the page, and all three of them heard out
    const page = opened()
    hearThemOut()

    // 2. Do one thing: hide all twelve by the buttons, and watch
    hideAll(page)
    fireEvent.click(main())
    const heard = watch()
    press('Say nothing')

    // 3. Check: everybody found some, somebody walked past one, and the one that is left is written down for next year
    const { bigDays } = page.shown().save
    const { left } = game.hunt(page.shown().save, hiddenWell(page.shown().save, null))
    expect(bigDays[ID]).toMatchObject({ went: 'everybody', answer: `${left[0]!.place} ${left[0]!.kind}` })
    expect(bigDays[ID]!.isGoing).toBeUndefined()
    expect(heard.filter(words => words.includes('Wren')).length).toBeGreaterThan(2)
  })

  it('has each of them say what they think before you hide anything, and keeps it on the page while you do', () => {
    // 1. Set up: the page
    const { shown } = opened()
    const seekers = game.seekersFor(shown().save)

    // 2. Do one thing: hear them out
    const heard = Array.from({ length: 4 }, () => {
      fireEvent.click(main())
      return says()
    })

    // 3. Check: one line each, about where they are sure that eggs are, and then the first place there is
    expect(heard.slice(0, 3)).toEqual(seekers.map(({ who, where }) => `${who}: ${seekerWords[who]!.thinks[where]}`))
    expect(heard[3]).toContain('In the post office letterbox')
  })

  it('lets you think again about any of them after all twelve are hidden', () => {
    // 1. Set up: all twelve out, and you standing where the last of them went
    const page = opened()
    hearThemOut()
    hideAll(page)
    const [last] = hiddenWell(page.shown().save, null).slice(-1)

    // 2. Do one thing: take that one back
    press('Take it back')

    // 3. Check: it is in your hand again, there are eleven, and it can go somewhere else
    expect(screen.getByRole('button', { name: NAMES[last!.kind] }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('dialog').textContent).toContain('Eleven hidden')
    expect(main().textContent).toBe('Hide one here')
  })

  it('says how hard this one would be to see here as soon as you pick it up', () => {
    // 1. Set up: standing by the letterbox, which is dark, with a bright egg in your hand
    const { shown, container } = opened()
    hearThemOut()
    const small = () => container.querySelector('.lf-asked p:not([aria-hidden])')!.textContent!
    const [first] = game.PLACES
    const hardFor = (kind: eggGame.EggKind) => hardWords[game.howHard({ place: first!.id, kind })]

    // 2. Do one thing: pick up a wooden one, and then a glowing one
    const [wood, glow] = (['wood', 'glow'] as const).map((kind) => {
      press(NAMES[kind])
      return small()
    })

    // 3. Check: it is about that egg, in this place, and the two are not the same
    expect(wood).toContain(hardFor('wood'))
    expect(glow).toContain(hardFor('glow'))
    expect(wood).not.toBe(glow)
    expect(shown().save.bigDays[ID]).toBeUndefined()
  })

  it('lets you take one back, and puts it back in your hand', () => {
    // 1. Set up: one hidden on the post box
    const { shown } = opened()
    hearThemOut()
    hideAt({ place: 'post-box', kind: 'silk' })
    expect(shown().save.bigDays[ID]).toMatchObject({ isGoing: true })

    // 2. Do one thing: go away, come back, and take it out again
    press('The next place')
    press('The place before')
    press('Take it back')

    // 3. Check: there are two shiny ones in the box, one of them in your hand, and nothing on the post box
    expect(screen.getByRole('button', { name: 'Shiny, 2 left' }).getAttribute('aria-pressed')).toBe('true')
    expect(main().textContent).toBe('Hide one here')
  })

  it('has everybody look for however many there are, when you have hidden enough', () => {
    // 1. Set up: three hidden, all of them easy
    const page = opened()
    hearThemOut()
    for (const place of ['post-box', 'lamp', 'bus-stop'])
      hideAt({ place, kind: 'bright' })

    // 2. Do one thing: say that it will do, and skip to how it ends
    press('That’ll do')
    press('See how it ends')

    // 3. Check: Wren has two of them, and there is one that nobody saw
    const baskets = within(screen.getByRole('list')).getAllByRole('listitem').map(basket => basket.textContent)
    expect(baskets).toEqual(['2', '0', '0'])
    expect(says()).toContain('nobody’s found')
    press('Say nothing')
    expect(page.shown().save.bigDays[ID]).toMatchObject({ went: 'june', place: 2 })
  })

  it('has them look anyway for what there was, if you wander off half way', () => {
    // 1. Set up: four hidden, along the street
    const page = opened()
    hearThemOut()
    const four = eggsIn(null).slice(0, 4).map((kind, index) => ({ kind, place: game.PLACES[index]!.id }))
    hideAll(page, four)

    // 2. Do one thing: wander off
    press('Wander off')

    // 3. Check: you have been, it went as it would have, and Marta minds nothing
    expect(page.shown().save.bigDays[ID]).toMatchObject(game.howItWent(game.hunt(page.shown().save, four)))
    expect(page.shown().save.bigDays[ID]!.isGoing).toBeUndefined()
    expect(page.shown().line).not.toBeNull()
  })

  it('has last year’s where it was, and the last of the three to look falls over it', () => {
    // 1. Set up: a year on, with one still on the hut from last time
    opened({ day: 83 + 84, bigDays: { [ID]: { year: 1, went: 'two', place: 7, answer: 'hut-roof wood' } } })
    hearThemOut()

    // 2. Do one thing: hide one on the post box, see what is on the hut, and let them look
    hideAt({ place: 'post-box', kind: 'bright' })
    for (let step = 0; step < 30 && !says()!.includes('last year’s'); step++)
      press('The next place')
    const seen = says()
    press('That’ll do')
    const heard = watch()

    // 3. Check: there is no room for another there, and somebody finds it at the very end
    expect(seen).toContain('There’s an egg here already')
    const dusty = heard.findLastIndex(words => words.includes('It’s last year’s'))
    expect(heard[dusty]).toContain(`Kit stops. This one’s got moss on. It’s last year’s. It was ${hidingWords['hut-roof']!.name}`)
    expect(dusty).toBeGreaterThan(heard.length - 4)
  })

  it('can be played with the arrows and A, and nothing else', () => {
    // 1. Set up: the page, and a press of A for somebody who has had time to look at it
    const page = opened()
    const pressA = () => fireEvent.click(mainButton(screen.getByRole('dialog'), LOOK_FIRST)!)
    // The handheld's own arrows, which know nothing about eggs and look for whatever says that it wants them.
    const arrow = (key: string) => fireEvent.keyDown(page.container.querySelector('[data-arrows]')!, { key })
    for (let word = 0; word < 4; word++)
      pressA()

    // 2. Do one thing: change the egg, and then hide twelve of them, and press A until it is over
    arrow('ArrowDown')
    expect(screen.getByRole('button', { name: 'Shiny, 2 left' }).getAttribute('aria-pressed')).toBe('true')
    for (let egg = 0; egg < 12; egg++) {
      pressA()
      arrow('ArrowRight')
    }
    for (let step = 0; step < 60 && page.shown().page; step++)
      pressA()

    // 3. Check: it is over, and it is written down
    expect(page.shown().page).toBeNull()
    expect(page.shown().save.bigDays[ID]!.place).toBeGreaterThan(3)
  })

  it('has somewhere in the picture for every one of the thirty', () => {
    // 1. Set up: all of them
    // 2. Do one thing: see which are off the edge of the street, or the garden, or have nowhere at all
    const lost = game.PLACES.filter(({ id, room }) => {
      const { x, y, width, height } = places[room].picture
      const spot = SPOTS[id]
      return !spot || spot.x < x || spot.x > x + width || spot.feet < y || spot.feet > y + height
    })

    // 3. Check: none
    expect(lost).toEqual([])
  })

  it('has each of them come back to where they were standing, and not on top of anybody', () => {
    // 1. Set up: the Saturday, with everybody on the street
    const { save } = opened().shown()

    // 2. Do one thing: ask where each of the three goes back to, and where everybody else is standing
    const homes = game.seekersFor(save).map(({ who }) => ({ who, ...homeOf(save, who) }))
    const others = whoIsIn(village, save, 'street').map(({ who, at }) => ({ who, x: at.x * 16 + 8, feet: at.y * 16 + 13 }))

    // 3. Check: nobody else is in the same place
    expect(homes).toHaveLength(3)
    for (const home of homes)
      expect(others.filter(({ who, x, feet }) => who !== home.who && Math.abs(x - home.x) < 16 && Math.abs(feet - home.feet) < 16)).toEqual([])
  })

  it('has “That’ll do” and “Take it back” on the arrows as well, past the last of the eggs, and lets go of them again', () => {
    // 1. Set up: two hidden on one page, and all twelve on another
    const arrow = (page: Page, key: string) => fireEvent.keyDown(page.container.querySelector('[data-arrows]')!, { key })
    const pressA = () => fireEvent.click(mainButton(document, LOOK_FIRST)!)
    /** Down until A would press something of this name. */
    const downTo = (page: Page, name: string) => {
      for (let step = 0; step < 12 && mainButton(document, LOOK_FIRST)?.textContent !== name; step++)
        arrow(page, 'ArrowDown')
    }
    const early = opened()
    hearThemOut()
    hiddenWell(early.shown().save, null).slice(0, 2).forEach(hideAt)

    // 2. Do one thing: go down to the small button, along and back again to it on the first, and press A on both
    downTo(early, 'That’ll do')
    const isThere = [mainButton(document, LOOK_FIRST)!.textContent, document.activeElement!.textContent]
    arrow(early, 'ArrowRight')
    const isGone = [mainButton(document, LOOK_FIRST)!.textContent, document.activeElement!.textContent]
    downTo(early, 'That’ll do')
    pressA()
    const isWatching = screen.queryByRole('button', { name: 'Go on' }) !== null
    cleanup()
    const late = opened()
    hearThemOut()
    hideAll(late)
    downTo(late, 'Take it back')
    pressA()

    // 3. Check: the keyboard went with it both ways, they were let look at two, and one of the twelve is in your hand again
    expect(isThere).toEqual(['That’ll do', 'That’ll do'])
    expect(isGone[0]).toBe(isGone[1])
    expect(isGone[0]).not.toBe('That’ll do')
    expect(isWatching).toBe(true)
    expect(screen.getByRole('button', { name: 'Hide one here' })).toBeTruthy()
  })
})
