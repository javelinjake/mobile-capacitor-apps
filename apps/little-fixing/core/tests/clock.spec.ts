import { describe, expect, it } from 'vitest'
import { clockWords, lightAt } from '../src/clock'
import { pounds } from '../src/money'
import { told } from '../src/story'

describe('the time of day', () => {
  it('writes the clock the way people say it', () => {
    // 1. Set up: morning, noon, evening and past midnight
    const minutes = [7 * 60, 12 * 60, 20 * 60 + 5, 24 * 60 + 30]

    // 2. Do one thing: turn them into words
    const words = minutes.map(clockWords)

    // 3. Check: no 24 hour clock, and no 0:30
    expect(words).toEqual(['7:00am', '12:00pm', '8:05pm', '12:30am'])
  })

  it('goes gold, plain, orange, rose then blue in May, with lamps from seven', () => {
    // 1. Set up: the middle of each stretch of the day
    const times = [8, 12, 17, 20, 23].map(hour => hour * 60)

    // 2. Do one thing: look at the light
    const lights = times.map(minute => lightAt(minute, 'May'))

    // 3. Check: plain means no colour at all, night is #787EC4, and lamps are lit from evening on
    expect(lights[1]!.colour).toEqual([255, 255, 255])
    expect(lights[4]!.colour).toEqual([0x78, 0x7E, 0xC4])
    expect(lights.map(light => light.lamps)).toEqual([0, 0, 0, 1, 1])
    expect(new Set(lights.map(light => light.colour.join())).size).toBe(5)
  })

  it('starts to change on the hour in May and not before: orange at four, lamps at seven', () => {
    // 1. Set up: the minutes around 4pm and 7pm
    const four = [15 * 60 + 59, 16 * 60, 16 * 60 + 1]
    const seven = [18 * 60 + 59, 19 * 60, 19 * 60 + 1, 19 * 60 + 20]

    // 2. Do one thing: look at the light at each
    const plain = four.map(minute => lightAt(minute, 'May').colour.join() === '255,255,255')
    const lamps = seven.map(minute => lightAt(minute, 'May').lamps)

    // 3. Check: plain until four, dark until seven, all lit twenty minutes later, and long shadows only in between
    expect(plain).toEqual([true, true, false])
    expect(lamps.map(lit => lit > 0)).toEqual([false, false, true, true])
    expect([lamps[2]! < 0.1, lamps[3]]).toEqual([true, 1])
    expect([12, 17, 20].map(hour => lightAt(hour * 60, 'May').shadows)).toEqual([1, 2, 1])
  })

  it('changes gently, never in one jump', () => {
    // 1. Set up: every minute from 7am to 1am
    const lights = Array.from({ length: 18 * 60 }, (_, minute) => lightAt(7 * 60 + minute, 'May'))

    // 2. Do one thing: find the biggest change between one minute and the next
    const jumps = lights.slice(1).map((light, index) => Math.max(...light.colour.map((part, channel) => Math.abs(part - lights[index]!.colour[channel]!))))

    // 3. Check: it is a small one
    expect(Math.max(...jumps)).toBeLessThanOrEqual(6)
  })
})

describe('money', () => {
  it('has a comma once there are thousands of it, in what people say as well', () => {
    // 1. Set up: small change, a good week, and more than anybody in the village has seen
    const amounts = [0, 22, 999, 1000, 12480, 1234567]

    // 2. Do one thing: write them down, and drop off a lot of parcels
    const words = amounts.map(pounds)
    const pat = told.posted(1052)[0]!.words

    // 3. Check: a comma every three, and none before there is a thousand
    expect(words).toEqual(['£0', '£22', '£999', '£1,000', '£12,480', '£1,234,567'])
    expect(pat).toBe('That’s £1,052, paid.')
  })
})
