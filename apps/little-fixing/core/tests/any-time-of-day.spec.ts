import { describe, expect, it } from 'vitest'
import { partWords } from '../src/story/parts'
import { questWords } from '../src/story/quests'

/** An hour by the clock, or whether it is morning or night. You can carry a part to somebody whenever you like. */
const AN_HOUR = /o’clock|in the morning|(?:nearly|past) (?:bedtime|midnight)|good (?:morning|evening|night)/i

describe('what is said as something goes in', () => {
  it('never names the time, because you could be there at any hour', () => {
    // 1. Set up: everything said as a part is fitted, and at the end of every side quest
    const mended = Object.entries(partWords).flatMap(([id, { fitted }]) => fitted.map(({ words }) => ({ id, words })))
    const ended = Object.entries(questWords).flatMap(([id, { answers }]) => Object.values(answers ?? {}).flatMap(({ ends }) => ends.map(({ words }) => ({ id, words }))))

    // 2. Do one thing: look for an hour in any of it
    const wrong = [...mended, ...ended].filter(({ words }) => AN_HOUR.test(words))

    // 3. Check: there is a lot of it, and none has one
    expect(mended.length + ended.length).toBeGreaterThan(150)
    expect(wrong).toEqual([])
  })
})
