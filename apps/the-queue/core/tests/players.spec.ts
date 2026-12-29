import { describe, expect, it } from 'vitest'
import { PLAYERS, playThrough } from '../src/players'

describe('the whole game, played by 11 kinds of player', () => {
  it.each(PLAYERS)('$name: finishes within 5% of the time in the spec, on the right day', (player) => {
    // 1. Set up and do one thing: play from three people to all the way round
    const run = playThrough(player)
    // 2. Check: the time played is what the table says, give or take 5%
    expect(Math.abs(run.minutes / player.target.minutes - 1)).toBeLessThan(0.05)
    // 3. Check: they finish on the day the table says
    expect(run.day).toBe(player.target.day)
  })

  it('gets the main player to each place at the times in the spec', () => {
    // 1. Do one thing: play straight through, spreading rumours halfway
    const { places } = playThrough(PLAYERS[0]!)
    // 2. Check: 1 min, 6 min, 18 min, 43 min, 1 hr 55 and 4 hr 57, give or take a minute or 5%
    const spec = [1, 6, 18, 43, 115, 297]
    places.forEach((minutes, index) => expect(Math.abs(minutes - spec[index]!)).toBeLessThan(Math.max(1, spec[index]! * 0.05)))
  })

  it('makes waiting for a better rumour pay', () => {
    // 1. Do one thing: play with the rumour at its best, halfway, at once, and never
    const minutes = [1, 0, 2, 4].map(player => playThrough(PLAYERS[player]!).minutes)
    // 2. Check: each is quicker than the next
    expect(minutes).toEqual([...minutes].sort((a, b) => a - b))
  })

  it('comes out the same however often the rules run', () => {
    // 1. Do one thing: play it with the rules run ten times a second, as the app does, and once a second
    const [app, slow] = [0.1, 1].map(step => playThrough(PLAYERS[0]!, step).minutes)
    // 2. Check: the same, to within a minute in five hours
    expect(Math.abs(app! - slow!)).toBeLessThan(1)
  })
})
