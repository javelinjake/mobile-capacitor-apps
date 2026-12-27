import type { AppPage } from '@/game/pages'
import type { Moment } from '@/world/places/types'
import { bigDays, bigDayWords, broughtTo, firstDayOf, rooms, scenes, setUps, village } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LOOK_FIRST, mainButton } from '@/features/buttons/main-button'
import { dayWords } from '@/features/notebook/day-words'
import { places } from '@/world/places'
import { standInCanvas } from '../canvas'
import { gameWith, openPage } from '../page'

/** What has to be true of every big day there is, in what you can see and press. A new one is in here as soon as it is in the lists. */

const TILE = 16
const everywhere = village.areas.map(({ id }) => id)
/** Nobody has anything to tell you as you walk in. */
const seen = scenes.map(({ id }) => id)
/** Every gate, lever and crossing on the way there. */
const mended = Object.fromEntries(village.parts.map(({ id, plastic, pieces = 1 }) => [id, { day: 1, plastic, pieces }]))
const built = bigDays.filter(({ id }) => setUps[id]).map(big => ({ ...big, big, setUp: setUps[big.id]!, words: bigDayWords[big.id]!, day: firstDayOf(big) }))

beforeEach(standInCanvas)
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe.each(built)('$name, to look at', ({ id, name, opens, setUp, words, day }) => {
  const on = (patch: object = {}) => ({ day, minute: opens + 5, open: everywhere, hasTicket: true, fitted: mended, seen, ...patch })
  const momentOf = (patch: object): Moment => ({ save: gameWith(on(patch)).getShown().save, now: 0, isCalm: true, lamps: 0, you: { x: 0, y: 0 } })

  it('has a picture for everything it puts out, standing on its own tiles, that day and no other', () => {
    // 1. Set up: the three days round it, and how it went once you have been
    const been = { [id]: { year: 1, went: Object.keys(setUp.ends)[0]! } }
    const moments = [momentOf({ day: day - 1 }), momentOf({}), momentOf({ bigDays: been }), momentOf({ day: day + 1 })]

    // 2. Do one thing: ask each picture what it shows, and paint it
    const shown = setUp.things.map(({ id: thing, room, at: [x, y, wide, tall] }) => {
      const sprite = places[room].sprites.find(one => one.name === `big-${id}-${thing}`)!
      const looks = moments.map(moment => sprite.now!(moment))
      const [before, after] = looks.slice(1, 3).map(look => typeof sprite.looks === 'function' ? sprite.looks(look!) : sprite.looks[look!]!())
      const isOnItsTiles = sprite.feet === (y + tall) * TILE && sprite.x <= x * TILE && sprite.x + before!.width >= (x + wide) * TILE
      return { looks: looks.map(look => look !== null), isOnItsTiles, isPainted: before!.width > 0 && after!.width > 0 }
    })

    // 3. Check: there on the day, before and after, and gone again
    expect(shown).toEqual(setUp.things.map(() => ({ looks: [false, true, true, false], isOnItsTiles: true, isPainted: true })))
  })

  it('puts nothing at all out on any other day, not even a flag', () => {
    // 1. Set up: every picture of its own, and the day after
    const own = Object.values(rooms).flatMap(room => places[room.id].sprites.filter(sprite => sprite.name.startsWith(`big-${id}-`)))

    // 2. Do one thing: ask what they show
    const later = own.map(sprite => sprite.now!(momentOf({ day: day + 1 })))

    // 3. Check: there are some, and none of them is out
    expect(own.length).toBeGreaterThan(0)
    expect(later.filter(look => look !== null)).toEqual([])
  })

  it('has what you print for it on the printer the day before, and A prints it', () => {
    // 1. Set up: the printer at home, the day before, with nothing else wanted, not even for another big day
    const others = Object.fromEntries(built.filter(big => big.id !== id).map(big => [big.id, { year: 1, went: Object.keys(big.setUp.ends)[0]! }]))
    const spools = { PLA: 4, PETG: 4, TPU: 4, ASA: 4, Nylon: 4 }
    const page = openPage({ kind: 'printer', printer: 'printer-1' }, { save: { day: day - 1, minute: 9 * 60, open: everywhere, hasTicket: true, spools, bigDays: others } })
    const { about } = words.prints[setUp.prints[0]!.id]!
    const isSaid = page.container.textContent.includes(about)

    // 2. Do one thing: press A
    fireEvent.click(mainButton(page.container, LOOK_FIRST)!)
    page.session.tick(0.05)

    // 3. Check: the page says what it is for, it is on the printer, and nobody has it yet
    expect(isSaid).toBe(true)
    expect(page.shown().save.printers[0]!.job).toMatchObject({ part: setUp.prints[0]!.id, for: 'big-day' })
    expect(broughtTo(page.shown().save, id)).toBeNull()
  })

  it('is on the calendar, with what to print for it, and with how it went once you have been', () => {
    // 1. Set up: the day before, the same having printed it, and the day itself once it is over
    const { save: before } = momentOf({ day: day - 1, minute: 9 * 60 })
    const { save: made } = momentOf({ day: day - 1, minute: 9 * 60, bigDays: { [id]: { year: 0, made: { year: 1, item: setUp.prints[0]!.id } } } })
    const [went] = Object.keys(setUp.ends)
    const { save: after } = momentOf({ bigDays: { [id]: { year: 1, went: went! } } })

    // 2. Do one thing: read the day in each
    const [first, second, third] = [before, made, after].map(save => dayWords(save, day).lines.join(' '))

    // 3. Check: its name every time, and what there is to know about it
    const { carry } = words.prints[setUp.prints[0]!.id]!
    expect(first).toContain(`${name}. `)
    expect(first).toContain(`You could print ${carry} for it.`)
    expect(second).toContain(`You’ve printed ${carry} for it.`)
    expect(third).toContain(`You went. ${words.ends[went!]!.inShort}`)
  })

  it.skipIf(setUp.hasNoPage)('has a page that says what is in its picture, with one button for A, and lets you go for nothing', () => {
    // 1. Set up: its page, as it opens
    const starts = setUp.things.find(thing => thing.starts)!
    const page = openPage({ kind: 'big-day', day: id, thing: starts.id } as AppPage, { save: on(), here: { room: starts.room, at: { x: starts.at[0], y: starts.at[1] + starts.at[3] }, facing: 'up' } })
    const picture = screen.getByRole('img', { name: /./ }).getAttribute('aria-label')
    const main = mainButton(page.container, LOOK_FIRST)
    const { save } = page.shown()

    // 2. Do one thing: go away again, without having touched anything
    fireEvent.click(screen.getByRole('button', { name: 'Wander off' }))

    // 3. Check: there was a picture with words for it, something for A to press, and nothing has changed but the page
    expect(picture!.length).toBeGreaterThan(40)
    expect(main).not.toBeNull()
    expect(page.shown().page).toBeNull()
    expect(page.shown().save).toEqual(save)
  })
})
