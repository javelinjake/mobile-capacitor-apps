import { describe, expect, it } from 'vitest'
import { aPhone, DAY, HOUR, MINUTE, queueOf, setUp } from './a-phone'

/** Halfway along the bypass, with plenty of room to grow. */
const BYPASS = { place: 3, people: 10_000, money: 0, arrivals: 1, takings: 1 }

describe('closing the app', () => {
  it('comes back to the same queue', async () => {
    // 1. Set up: somebody has joined, tapped once and played for a minute
    const phone = aPhone()
    const game = await phone.open()
    game.join()
    game.tap()
    phone.play(game, MINUTE)
    const before = queueOf(game)
    // 2. Do one thing: close the app and open it straight away
    await game.pause()
    const again = await phone.open()
    // 3. Check: nobody has left, and it doesn't show Start again
    expect(again.getView().save.step).toBe('playing')
    expect(queueOf(again).people).toBeCloseTo(before.people, 6)
    expect(queueOf(again).money).toBeCloseTo(before.money, 6)
  })

  it('counts at a twentieth of the speed while it’s closed', async () => {
    // 1. Set up: one person a second, along the bypass
    const phone = aPhone()
    const game = await phone.open()
    setUp(game, BYPASS)
    await game.pause()
    // 2. Do one thing: close it for an hour
    phone.wait(HOUR)
    const again = await phone.open()
    // 3. Check: 3,600 people would have joined, so 180 did
    expect(queueOf(again).people).toBeCloseTo(10_180, 3)
  })

  it('says nothing about nine minutes away, and shows the card after ten', async () => {
    // 1. Set up: a queue, closed
    const phone = aPhone()
    const game = await phone.open()
    setUp(game, BYPASS)
    await game.pause()
    // 2. Do one thing: come back after nine minutes, then after ten more
    phone.wait(9 * MINUTE)
    await game.resume()
    const afterNine = game.getView().save.away
    await game.pause()
    phone.wait(10 * MINUTE)
    await game.resume()
    // 3. Check: only the second one is worth a card
    expect(afterNine).toBeNull()
    expect(game.getView().save.away?.seconds).toBe(10 * MINUTE)
  })
})

describe('changing the phone’s clock', () => {
  it('gives eight hours for a week forward, and only once', async () => {
    // 1. Set up: two queues the same, on two phones
    const honest = aPhone()
    const cheat = aPhone()
    const games = [await honest.open(), await cheat.open()] as const
    for (const game of games) {
      setUp(game, BYPASS)
      await game.pause()
    }
    // 2. Do one thing: one is away for eight hours, and the other's clock goes forward a week, twice
    honest.wait(8 * HOUR)
    cheat.wait(7 * DAY)
    await games[0].resume()
    await games[1].resume()
    const afterOnce = queueOf(games[1]).people
    await games[1].pause()
    await games[1].resume()
    // 3. Check: the week was worth eight hours, and opening it again was worth nothing
    expect(afterOnce).toBeCloseTo(queueOf(games[0]).people, 6)
    expect(queueOf(games[1]).people).toBe(afterOnce)
  })

  it('takes nothing away when it goes back', async () => {
    // 1. Set up: a queue, closed
    const phone = aPhone()
    const game = await phone.open()
    setUp(game, { ...BYPASS, money: 500 })
    await game.pause()
    // 2. Do one thing: put the clock back a day
    phone.wait(-DAY)
    await game.resume()
    // 3. Check: everyone's still there, and it still grows
    expect(queueOf(game)).toMatchObject({ people: 10_000, money: 500 })
    phone.play(game, 10)
    expect(queueOf(game).people).toBeCloseTo(10_010, 6)
  })

  it('counts a phone that fell asleep with the game open as away', async () => {
    // 1. Set up: the game on screen
    const phone = aPhone()
    const game = await phone.open()
    setUp(game, BYPASS)
    // 2. Do one thing: the phone sleeps for an hour without telling the game
    phone.time.steady += HOUR * 1000
    phone.time.wall += HOUR * 1000
    game.replace(save => save)
    // 3. Check: an hour away, not an hour of playing
    expect(queueOf(game).people).toBeCloseTo(10_180, 3)
    expect(queueOf(game).played).toBe(0)
  })
})

describe('tapping', () => {
  it('counts one tap a second, and keeps one more for when the second’s up', async () => {
    // 1. Set up: a very slow queue, so anybody new came from a tap
    const phone = aPhone()
    const game = await phone.open()
    setUp(game, { ...BYPASS, arrivals: 0.0001 })
    // 2. Do one thing: tap five times at once
    const counted = Array.from({ length: 5 }, () => game.tap())
    // 3. Check: one person joined, and one tap's waiting
    expect(counted).toEqual([true, true, false, false, false])
    expect(queueOf(game).people).toBeCloseTo(10_001, 2)
    // 4. Check: that one counts a second later, by itself, and that's all of them
    phone.play(game, 1)
    expect(queueOf(game).people).toBeCloseTo(10_002, 2)
    phone.play(game, 5)
    expect(queueOf(game).people).toBeCloseTo(10_002, 2)
  })

  it('always has something to show for it', async () => {
    // 1. Set up: three people outside a door
    const phone = aPhone()
    const game = await phone.open()
    game.join()
    const before = game.getView().now
    // 2. Do one thing: say it won't be long now
    game.tap()
    // 3. Check: one more person, a "+1 joined" to show, and everybody shuffles up
    expect(queueOf(game).people).toBeGreaterThanOrEqual(4)
    expect(game.getView().now).toMatchObject({ taps: before.taps + 1, brought: 1, shuffles: before.shuffles + 1 })
  })
})

describe('what the picture shows', () => {
  it('never stops shuffling up while people are joining, however long the queue is', async () => {
    // 1. Set up: across the Channel, where a few thousand more hardly show
    const phone = aPhone()
    const game = await phone.open()
    setUp(game, { place: 5, people: 10_000_000, arrivals: 2_500, takings: 1 }, { paid: true })
    const before = game.getView().now.shuffles
    // 2. Do one thing: watch it for a minute
    phone.play(game, MINUTE)
    // 3. Check: somebody new every two and a half seconds
    expect(game.getView().now.shuffles - before).toBeGreaterThanOrEqual(20)
  })

  it('stands still when nobody’s joining, while the tea still sells', async () => {
    // 1. Set up: stopped at the coast, and not paid for
    const phone = aPhone()
    const game = await phone.open()
    setUp(game, { ...BYPASS, people: 159_999, arrivals: 189 }, { paid: false })
    phone.play(game, 5)
    const before = game.getView().now
    // 2. Do one thing: wait a minute
    phone.play(game, MINUTE)
    // 3. Check: nobody moved, and money came in
    expect(game.getView().now.shuffles).toBe(before.shuffles)
    expect(game.getView().now.sales).toBeGreaterThan(before.sales)
  })

  it('adds up to the money that really came in', async () => {
    // 1. Set up: a queue, and somebody adding up what rises off the table
    const phone = aPhone()
    const game = await phone.open()
    setUp(game, BYPASS)
    let [seen, added] = [game.getView().now.sales, 0]
    game.subscribe(() => {
      const { sales, sold } = game.getView().now
      if (sales !== seen)
        added += sold
      seen = sales
    })
    // 2. Do one thing: play for a minute
    phone.play(game, MINUTE)
    // 3. Check: it's the same as what's in the tin, give or take the last few seconds
    expect(added).toBeGreaterThan(queueOf(game).money * 0.9)
    expect(added).toBeLessThanOrEqual(queueOf(game).money)
  })
})

describe('the doorstep', () => {
  it('waits while something is open over the queue', async () => {
    // 1. Set up: one person short of the coast, paid for, with the newspaper open
    const phone = aPhone()
    const game = await phone.open()
    setUp(game, { ...BYPASS, people: 159_990, arrivals: 100 }, { paid: true })
    const close = game.cover()
    // 2. Do one thing: read it for a minute, then put it down
    phone.play(game, MINUTE)
    const whileReading = queueOf(game)
    close()
    phone.play(game, 1)
    // 3. Check: they waited, then moved on
    expect(whileReading).toMatchObject({ people: 159_999, place: 3 })
    expect(queueOf(game).place).toBe(4)
  })

  it('stops at the coast until it’s paid for, and the money still comes in', async () => {
    // 1. Set up: nearly at the coast, not paid for
    const phone = aPhone()
    const game = await phone.open()
    setUp(game, { ...BYPASS, people: 159_990, arrivals: 100 })
    // 2. Do one thing: wait a minute
    phone.play(game, MINUTE)
    // 3. Check: stopped, richer, and moving again once it's paid for
    expect(game.isStopped()).toBe(true)
    expect(queueOf(game).people).toBe(159_999)
    expect(queueOf(game).money).toBeGreaterThan(50_000)
    game.setPaid()
    phone.play(game, 1)
    expect(queueOf(game).place).toBe(4)
  })

  it('never meets its own front while they’re looking at something else', async () => {
    // 1. Set up: one short of all the way round, with Settings open
    const phone = aPhone()
    const game = await phone.open()
    setUp(game, { place: 5, people: 69_999_990, arrivals: 10_000 }, { paid: true })
    phone.play(game, 5)
    const inSettings = queueOf(game).place
    // 2. Do one thing: go back to the queue
    game.watch()
    phone.play(game, 1)
    // 3. Check: the ending waited for them
    expect(inSettings).toBe(5)
    expect(game.getView().save.step).toBe('round')
  })
})

describe('what gets counted', () => {
  it('says which place they reached and how long they had played', async () => {
    // 1. Set up: ten minutes in, about to go round the corner
    const phone = aPhone()
    const game = await phone.open()
    setUp(game, { people: 39, arrivals: 1, played: 600 })
    // 2. Do one thing: two more people join
    phone.play(game, 2)
    // 3. Check: one count, with nothing in it about the player
    expect(phone.events).toEqual([{ name: 'place_reached', place: 1, minutes: 10 }])
  })
})
