import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LINES, nextLine, nextLineAfter, PLACES, RUMOURS, sayDuration, ticketRows, UPGRADE, UPGRADES, writeArrivals, writeClaims, writeDuration, writeEffect, writeJoined, writeMoney, writePeople, writePlaceLine, writePrice, writeReminder, writeSummary, writeThoughts, writeTicketNumber, writeTimes } from '../src'
import { queueAt } from './queue-at'

const SPEC = readFileSync(new URL('../../../../docs/the-queue/spec.md', import.meta.url), 'utf8')

describe('the words', () => {
  it('are the ones in the spec, letter for letter', () => {
    // 1. Set up: every row and line the game uses, written the way the spec writes them
    const upgrades = UPGRADES.map((one, index) => `| ${index + 1} | ${one.name} | ${one.line} | ${writePriceInSpec(one.price)} | ${one.kind === 'people' ? 'P' : 'M'} |`)
    const stories = Object.values(RUMOURS).map(one => `| ${one.headline} | ${one.story} |`)
    const said = LINES.flat().map(line => `- ${line}\n`)
    const places = PLACES.map(place => `| ${place.name} | `)
    // 2. Check: each one is in it
    const missing = [...upgrades, ...stories, ...said, ...places].filter(words => !SPEC.includes(words))
    expect(missing).toEqual([])
  })

  function writePriceInSpec(price: number) {
    return price < 1_000_000 ? `£${price.toLocaleString('en-GB')}` : writePrice(price)
  }
})

describe('numbers', () => {
  it('are written in full up to a million, then short', () => {
    expect(writePeople(24_102.9)).toBe('24,102')
    expect(writePeople(999_999)).toBe('999,999')
    expect(writePeople(3_200_000)).toBe('3.2m')
    expect(writePeople(70_000_000)).toBe('70m')
    expect(writeMoney(84_163.5)).toBe('£84,163')
    expect(writeMoney(1_800_000_000)).toBe('£1.8bn')
    expect(writeMoney(4.409)).toBe('£4.40')
  })

  it('makes prices short from £10,000, unless they want plain numbers', () => {
    expect(writePrice(8_400)).toBe('£8,400')
    expect(writePrice(84_000)).toBe('£84k')
    expect(writePrice(84_000, { plain: true })).toBe('£84,000')
    expect(writePrice(18_000_000, { plain: true })).toBe('£18m')
    expect(UPGRADES.map(one => writePrice(one.price)).at(-1)).toBe('£17bn')
  })

  it('never looks like enough when it isn’t', () => {
    // 1. Set up: a penny short of every price
    for (const { price } of UPGRADES) {
      // 2. Check: what's in the tin doesn't read the same as the price
      expect(writeMoney(price - 0.01)).not.toBe(writePrice(price, { plain: true }))
      expect(writeMoney(price - 0.01)).not.toBe(writePrice(price))
    }
  })

  it('says how fast people are joining', () => {
    expect(writeArrivals(0.12)).toBe('1 / 8 s')
    expect(writeArrivals(0.246)).toBe('1 / 4 s')
    expect(writeArrivals(0.9)).toBe('1 / s')
    expect(writeArrivals(2.18)).toBe('2.1 / s')
    expect(writeArrivals(33.6)).toBe('33 / s')
    expect(writeArrivals(25_500)).toBe('25,500 / s')
    // Stopped at the coast
    expect(writeArrivals(0)).toBe('0 / s')
  })

  it('says what a tap brought, and what an upgrade does', () => {
    expect(writeJoined(1)).toBe('+1 joined')
    expect(writeJoined(1_666.67)).toBe('+1,666 joined')
    expect(writeEffect(UPGRADE.people)).toBe('×2')
    expect(writeEffect(UPGRADE.money)).toBe('×1.5')
  })

  it('says what a rumour is worth, rounded down', () => {
    expect(writeTimes(1.2)).toBe('1.2')
    expect(writeTimes(1.39)).toBe('1.3')
    expect(writeTimes(1.2 + 0.3)).toBe('1.5')
  })

  it('says how long', () => {
    expect(writeDuration(17_842)).toBe('4 hours 57 minutes')
    expect(sayDuration(17_842)).toBe('4 hours 57')
    expect(writeDuration(61)).toBe('1 minute')
    expect(writeDuration(8 * 3600)).toBe('8 hours')
    expect(writeDuration(5)).toBe('1 minute')
  })
})

describe('sentences', () => {
  it('tells a screen reader how things are', () => {
    // 1. Set up: enough for the tea towel and nothing else
    const q = queueAt({ place: 3, people: 9_214, money: 84_163, bought: UPGRADES.slice(0, 13).map(one => one.id) })
    // 2. Check: the sentence in the spec
    expect(writeSummary(q)).toBe('9,214 waiting. You can afford the souvenir tea towel.')
    expect(writeSummary(queueAt({ money: 20 }))).toBe('3 waiting. You can afford the urn, the rope and two posts and a man in hi-vis.')
    expect(writeSummary(queueAt({}))).toBe('3 waiting. You can’t afford anything yet.')
  })

  it('writes the reminder in the spec', () => {
    expect(writeReminder(UPGRADES.find(one => one.id === 'ferry-lane')!)).toBe('You can afford a ferry lane. No rush.')
  })

  it('says what people think it’s for', () => {
    expect(writeClaims(['bus', 'cheese', 'free'])).toBe('It’s free. Before that, cheese.')
    expect(writeClaims(['bus'])).toBe('It’s a bus.')
    expect(writeClaims([])).toBe('Nobody’s asked what for.')
    expect(writeThoughts(['bus', 'cheese', 'free', 'closing'])).toBe('A bus, cheese, free, closing')
  })

  it('says how far they’ve got', () => {
    const q = queueAt({ place: 4, people: 200_000, reached: [0, 65, 380, 1100, 2640] })
    expect([1, 2, 3, 4, 5].map(place => writePlaceLine(q, place))).toEqual([
      '40 people, 1 minute in',
      '600 people, 6 minutes in',
      '9,000 people, 18 minutes in',
      '160,000 people, you’re here',
      '3.2 million people',
    ])
  })
})

describe('the ticket', () => {
  it('says what they wanted, how long they waited, and every rumour they spread', () => {
    expect(writeTicketNumber()).toBe('No. 70,000,001')
    expect(ticketRows({ wanted: 'A sit down', waited: 17_820, rumours: ['bus', 'cheese', 'free', 'closing'] })).toEqual([
      { label: 'Wanted', value: 'A sit down' },
      { label: 'Waited', value: '4 hours 57 minutes' },
      { label: 'Thought it was', value: 'A bus, cheese, free, closing' },
    ])
  })

  it('says Nothing, thanks if they typed nothing, and leaves out rumours they never spread', () => {
    expect(ticketRows({ wanted: '', waited: 60, rumours: [] })).toEqual([
      { label: 'Wanted', value: 'Nothing, thanks' },
      { label: 'Waited', value: '1 minute' },
    ])
  })
})

describe('what people say', () => {
  it('is never the same line twice until the place runs out', () => {
    // 1. Set up: nobody's said anything outside the door
    let said: number[] = []
    const heard: string[] = []
    // 2. Do one thing: listen to twice as many lines as there are
    for (let turn = 0; turn < 18; turn++) {
      const next = nextLine(0, said, (turn * 0.37) % 1)
      said = next.said
      heard.push(next.line)
    }
    // 3. Check: all nine, then all nine again, and never the same one twice running
    expect(new Set(heard.slice(0, 9)).size).toBe(9)
    expect(new Set(heard.slice(9)).size).toBe(9)
    expect(heard[9]).not.toBe(heard[8])
  })

  it('comes every 20 to 40 seconds', () => {
    expect(nextLineAfter(0)).toBe(20)
    expect(nextLineAfter(0.999)).toBeLessThan(40)
  })
})
