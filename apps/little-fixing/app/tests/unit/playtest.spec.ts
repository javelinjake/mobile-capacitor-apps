import type { MomentId } from '@/features/playtest/moments'
import type { Shown } from '@/game/shown'
import { atTheParty, bigDayOn, bigDays, EVERYTHING, findQuest, firstMade, hasCablePost, isOver, isStandingStill, isThere, kerb, letterRead, monthOf, MONTHS, PARTY, press, rooms, smallThingAhead, smallThingToday, smallWords, unread, village, waitingAtHome } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { goToTomorrow, POUNDS, putMoneyIn } from '@/features/playtest/helpers'
import { MOMENTS } from '@/features/playtest/moments'
import { byMonth } from '@/features/playtest/months'
import { openStored, STORED } from '@/features/playtest/villages'
import { createSession } from '@/game/session'
import { GATE, INSIDE_THE_FRONT_DOOR, playerOf, STAIRS_DOWN } from './play'
import { PROMISES } from './playtest/promises'

/** What to do about any of these going red, once the rules, the maps or a save have moved on. */
const STALE = 'A stored village for the Playtest page has gone stale. Play them again: pnpm --filter @ld/app-little-fixing playtest:villages'
const ids = Object.keys(MOMENTS) as MomentId[]
const storedAs = (id: MomentId) => STORED.find(one => one.id === id)!
/** Skipped to, as the page does it. */
const skippedTo = (id: MomentId) => playerOf(createSession(openStored(storedAs(id))!, { village, roll: () => 0.5, onFit: () => {} }))

/** One step in some direction, once whoever is talking has finished. */
function walksAway(id: MomentId): boolean {
  return (['up', 'down', 'left', 'right'] as const).some((direction) => {
    const { session, pass, listen, shown } = skippedTo(id)
    for (let talk = 0; talk < 5; talk++) {
      listen()
      pass(1)
    }
    const { room, at } = shown()
    session.hold('test', direction)
    pass(1)
    return shown().room !== room || shown().at.x !== at.x || shown().at.y !== at.y
  })
}

describe('the villages the Playtest page skips to', () => {
  it('are one for every line on the page, and no more', () => {
    // 1. Set up: the lines on the page, and what the robots wrote down
    const lines = [...ids].sort()

    // 2. Do one thing: put the page in order
    const onThePage = byMonth()

    // 3. Check: each line has its village, once, and the months come in the order of the year
    expect(onThePage.flatMap(({ stored }) => stored.map(({ id }) => id)).sort(), STALE).toEqual(lines)
    expect(onThePage.map(({ month }) => month)).toEqual(MONTHS)
  })

  it.each(ids)('“%s” opens with today’s rules, standing where it was left', (id) => {
    // 1. Set up: what was written down
    const stored = storedAs(id)

    // 2. Do one thing: open it as the page does
    const kept = openStored(stored)

    // 3. Check: it opens, and nobody has been moved to their bed because something is built there now
    expect(kept, STALE).not.toBeNull()
    expect(kept!.here, STALE).toEqual(stored.here)
    expect(kept!.save.day).toBe(stored.save.day)
  })

  it.each(ids)('“%s” is what its line says it is', (id) => {
    // 1. Set up: what the line promises, as the rules see it
    const isKept = PROMISES[id]

    // 2. Do one thing: skip to it
    const { shown } = skippedTo(id)

    // 3. Check: it is really there to do
    expect(isKept(shown()), `${id}. ${STALE}`).toBe(true)
  })

  it.each(ids)('“%s” leaves you somewhere you can walk away from', (id) => {
    // 1. Set up: skip to it, and hear anybody out

    // 2. Do one thing: try each direction
    const canWalk = walksAway(id)

    // 3. Check: one of them takes you off the spot
    expect(canWalk, `${id}. ${STALE}`).toBe(true)
  })

  it.each<[MomentId, NonNullable<Shown['page']>['kind']]>([
    ['last-free-evening', 'ticket'],
    ['box', 'printer'],
    ['pier-evening', 'pond'],
    ['parcel', 'parcel'],
    ['belt', 'sorting'],
    ['which-way-up', 'printer'],
    ['no-hole', 'printer'],
    ['things-that-move', 'printer'],
    ['railcar', 'railcar'],
    ['other-light', 'light'],
    ...bigDays.map(({ id }): [MomentId, 'big-day'] => [id as MomentId, 'big-day']),
    ['workbench', 'apart'],
    ['pats-map', 'far-map'],
    ['one-line', 'one-line'],
    ['an-evening', 'evening'],
    ['bonfire-put-off', 'big-day'],
  ])('“%s” does what it says when you press A', (id, page) => {
    // 1. Set up: skip to it
    const { session, listen, shown } = skippedTo(id)

    // 2. Do one thing: press A, and hear anybody out
    session.pressA()
    listen()

    // 3. Check: the page it is about is open
    expect(shown().page?.kind, `${id}. ${STALE}`).toBe(page)
  })

  it('have one for every big day there is, each on its own day while it is on', () => {
    // 1. Set up: the big days in the calendar
    const days = bigDays.map(({ id }) => id)

    // 2. Do one thing: see which big day it is in the village stored for each, and whether it has opened and not closed
    const found = days.map((id) => {
      const { day, minute } = storedAs(id as MomentId).save
      const today = bigDayOn(day)
      return today && minute >= today.opens && minute < today.closes ? today.id : null
    })

    // 3. Check: its own, every time
    expect(found, STALE).toEqual(days)
  })

  it('have something broken at home to look into with one press, and to measure with the next', () => {
    // 1. Set up: at home, facing what has gone wrong, and look into it
    const { session, listen, shown } = skippedTo('home-job')
    const part = waitingAtHome(village, shown().save)
    session.pressA()
    listen()
    const { asked } = shown().save

    // 2. Do one thing: press A again
    session.pressA()
    listen()

    // 3. Check: the first press put it in the notebook, and the second has the callipers out for it
    expect(asked, STALE).toContain(part)
    expect(shown().page).toEqual({ kind: 'measure', part })
  })

  it('put what is on the kerb under your arm when you press A', () => {
    // 1. Set up: on kerb day, beside what somebody has left out
    const { session, listen, shown } = skippedTo('kerb')
    const thing = kerb.onTheKerb(shown().save)

    // 2. Do one thing: press A, and hear it out
    session.pressA()
    listen()

    // 3. Check: you are carrying that very thing, and there is nothing on the kerb
    expect(kerb.underYourArm(shown().save), STALE).toEqual([thing])
    expect(kerb.onTheKerb(shown().save)).toBeNull()
  })

  it('have somebody to say hello to at the housewarming, and everybody else down in the kitchen', () => {
    // 1. Set up: upstairs, on the evening of it
    const { session, listen, goTo, shown } = skippedTo('housewarming')
    listen()
    session.pressA()
    const said = listen()

    // 2. Do one thing: go down to the kitchen
    goTo(STAIRS_DOWN)

    // 3. Check: the first of them said the one thing they had to say, and Bex shows you who has come
    expect(Object.values(atTheParty), STALE).toContain(said[0])
    expect(shown().room).toBe('kitchen')
    expect(shown().save.seen).toContain(PARTY)
  })

  it('have everybody at the gate the morning after all of it, and Pat opens the book', () => {
    // 1. Set up: in bed, with nothing left in the book, and then down in the kitchen
    const { listen, goTo, shown } = skippedTo('all-of-it')
    listen()
    goTo(STAIRS_DOWN)
    listen()

    // 2. Do one thing: go out of the front door and down the path, and hear Pat out
    goTo(INSIDE_THE_FRONT_DOOR)
    const atTheDoor = listen()
    goTo(GATE)
    const said = listen()

    // 3. Check: nobody shouts it at the door, Pat says so by the gate, the page is open, and it will not be said again tomorrow
    expect(atTheDoor).toEqual([])
    expect(said, STALE).toContain('That’s everything.')
    expect(shown().page?.kind).toBe('book')
    expect(shown().save.seen).toContain(EVERYTHING)
  })

  it('have a letter on the mat from whoever has your printer', () => {
    // 1. Set up: first thing in the morning, upstairs
    const { session, listen, shown } = skippedTo('they-wrote')
    listen()
    const letter = unread(shown().save).find(({ id }) => id.startsWith('print:'))!
    const [, place] = letter.id.split(':')

    // 2. Do one thing: read everything on the mat
    for (const { id } of unread(shown().save))
      session.act(before => letterRead(before, id))

    // 3. Check: it is from where you sent one, and the map says what they made
    expect(shown().save.sent.map(one => one.place), STALE).toContain(place)
    expect(firstMade(shown().save, place!)).not.toBeNull()
  })

  it('have a rattle to find at Pat’s, and every wrong thing says which way to go', () => {
    // 1. Set up: just inside the door, on the January morning
    const { session, listen, shown } = skippedTo('a-rattle')
    listen()
    const heard: string[] = []

    // 2. Do one thing: put your ear to one thing after another, going by what you hear
    for (let goes = 0; goes < 6 && smallThingToday(shown().save); goes++) {
      const next = smallThingAhead(shown().save)!.to as { room: 'post-office', thing: string }
      const thing = rooms['post-office'].things.find(({ id }) => id === next.thing)!
      session.act(before => press(village, before, { thing }, 0))
      heard.push(...listen())
    }

    // 3. Check: found, and nothing was said on the way but how loud and from where
    expect(smallThingToday(shown().save), STALE).toBeNull()
    expect(heard.slice(0, -2).every(words => smallWords.everySound().includes(words))).toBe(true)
  })

  it('have the cutter in your bag and Sunita’s trolley in front of you, and one press puts it in', () => {
    // 1. Set up: in the café, in February
    const { session, listen, shown } = skippedTo('biscuits')

    // 2. Do one thing: press A, and hear it out
    session.pressA()
    listen()

    // 3. Check: it is in, and the side quest is over
    expect(shown().save.fitted['biscuit-cutter'], STALE).toBeDefined()
    expect(isOver(shown().save, findQuest(village, 'biscuit-cutter')!)).toBe(true)
  })

  it('bring the light back when the last piece goes in', () => {
    // 1. Set up: at the top of the lighthouse, with the last piece in your pocket
    const { goTo, listen, shown } = skippedTo('last-piece')
    listen()

    // 2. Do one thing: go up to the lens
    goTo({ x: 4, y: 5 })

    // 3. Check: all eight pieces are in
    expect(shown().save.fitted['lens-gear']?.pieces, STALE).toBe(8)
  })
})

describe('nether Creak on the Playtest page', () => {
  it('has Osk with a job for you the first time, and takes you once round the pond with the oar as it is', () => {
    // 1. Set up: skip to the first time there, and to the landing stage
    const [first, ferry] = [skippedTo('nether-creak'), skippedTo('ferry')]

    // 2. Do one thing: talk to Osk, and in the other press A and hear Osk out
    first.pass(8)
    first.goTo(first.session.actors.find(({ who }) => who === 'Osk')!.at)
    first.listen()
    ferry.session.pressA()
    ferry.listen()
    let round = 0
    for (let step = 0; step < 80; step++) {
      ferry.pass(0.1)
      round = Math.max(round, ferry.session.crossing.afloat?.round ?? 0)
    }

    // 3. Check: there is something in the notebook, and the ferry went round before it got there
    expect(first.shown().save.asked, STALE).toContain('ferry-bell-bracket')
    expect([round, ferry.shown().at], STALE).toEqual([1, { x: 27, y: 11 }])
  })

  it('brings Osk over when you press A with the clips for the flag', () => {
    // 1. Set up: skip to the flag
    const { session, pass, listen, shown } = skippedTo('flag')

    // 2. Do one thing: press A, and stand there
    session.pressA()
    pass(2)
    listen()
    pass(8)
    const heard = listen()

    // 3. Check: the two of them spoke
    expect(heard, STALE).toContain('Sorry!')
    expect(shown().save.seen).toContain('the-other-bank')
  })

  it('sets the wheel turning when the last thing goes in and you go out to it', () => {
    // 1. Set up: skip to the last job
    const { session, pass, listen, goTo, shown } = skippedTo('mill-wheel')

    // 2. Do one thing: press A, and go out of the door
    session.pressA()
    pass(2)
    listen()
    goTo({ x: 8, y: 10 })
    goTo({ x: 32, y: 8 })
    for (let step = 0; step < 30 && !shown().page; step++) {
      listen()
      pass(1)
    }

    // 3. Check: the page with the last scene on is open
    expect(shown().page, STALE).toEqual({ kind: 'finale', village: 'nether-creak' })
  })
})

describe('great Wobbling on the Playtest page', () => {
  it('has the bench at the other end once you have walked to the far end, the first time there', () => {
    // 1. Set up: skip to the first time there, with the bench wherever it is
    const { listen, goTo, shown } = skippedTo('great-wobbling')
    listen()
    const benchNow = () => rooms['great-wobbling'].things.filter(thing => thing.use.kind === 'bench' && isThere(shown().save, thing)).map(({ id }) => id)
    const before = benchNow()

    // 2. Do one thing: walk to the far end, over both of the bridges
    goTo({ x: 35, y: 10 })

    // 3. Check: the platform has gone down that end, and the bench has gone down after it
    expect(shown().save.leans, STALE).toBe('right')
    expect([before.length, benchNow().length]).toEqual([1, 1])
    expect(benchNow()).not.toEqual(before)
  })

  it('takes you up the mountain when you press up, with something to do about it on the way', () => {
    // 1. Set up: skip to the cable car, on a day when it blows
    const { session, pass, shown } = skippedTo('cable-car')

    // 2. Do one thing: press up, hear Morwenna out, and stand there
    session.hold('test', 'up')
    pass(0.5)
    session.hold('test', null)
    const goals = new Set<string>()
    for (let step = 0; step < 60 && shown().room !== 'top-station'; step++) {
      if (shown().line)
        session.pressA()
      goals.add(shown().goal)
      pass(0.5)
    }

    // 3. Check: the line at the bottom said what to do about it, and it got to the top
    expect(goals, STALE).toContain('Step to the high side')
    expect(shown().room).toBe('top-station')
  })

  it('stands still when the last job is done and you go to the café, and the post comes by cable car from then on', () => {
    // 1. Set up: skip to the last job, whichever of them it is
    const { session, pass, listen, goTo, shown } = skippedTo('wobbling-last')

    // 2. Do one thing: press A, and walk out to the café
    const isStillBefore = isStandingStill(shown().save)
    session.pressA()
    pass(2)
    listen()
    const wayOut = rooms[shown().room].doors.find(({ to }) => to.room === 'great-wobbling')
    if (wayOut)
      goTo(wayOut.at[0]!)
    goTo({ x: 22, y: 11 })
    for (let step = 0; step < 60 && !shown().page; step++) {
      listen()
      pass(1)
    }

    const { page } = shown()
    session.closePage()

    // 3. Check: the page with the last scene on opened, it leaned before that and not after, and the reward is yours
    expect(page, STALE).toEqual({ kind: 'finale', village: 'great-wobbling' })
    expect([isStillBefore, isStandingStill(shown().save)]).toEqual([false, true])
    expect(hasCablePost(shown().save)).toBe(true)
  })
})

describe('the two helpers on the Playtest page', () => {
  it.each<MomentId>(['much-rattling', 'last-free-evening', 'june'])('“Go to tomorrow” from “%s” wakes you up at home the next morning', (id) => {
    // 1. Set up: a village part of the way through a day, somewhere else or in bed
    const { session, pass, shown } = skippedTo(id)
    const { day } = shown().save

    // 2. Do one thing: go to tomorrow
    goToTomorrow(session)
    pass(4)

    // 3. Check: one night has gone by, and the month with it if it was the last
    expect(shown().save.day).toBe(day + 1)
    expect(shown().room).toBe('bedroom')
    expect(MONTHS).toContain(monthOf(shown().save.day))
  })

  it('“Put £50 in the tin” is money like any other, and in the day’s takings', () => {
    // 1. Set up: a village with some money in it
    const { session, shown } = skippedTo('june')
    const { cash } = shown().save

    // 2. Do one thing: put it in, twice
    putMoneyIn(session)
    putMoneyIn(session)

    // 3. Check: both are there, and the page you count up on at bedtime has them on one line
    expect(shown().save.cash).toBe(cash + 2 * POUNDS)
    expect(shown().save.today.filter(({ money }) => money === 2 * POUNDS)).toHaveLength(1)
  })
})
