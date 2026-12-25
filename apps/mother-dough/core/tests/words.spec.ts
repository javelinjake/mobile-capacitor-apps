import { describe as about, expect, it } from 'vitest'
import { aboutHowLong, DAY, describe, feed, feedingGuess, FLOUR_WORDS, HOUR, howLongHeIsFine, isStillTrue, kitchenOf, lineFor, LINES, MINUTE, nameProblem, putInFridge, quirkOf, remindersFor, sayWhen, takeHalf, tidyName, timesOf, WATER_WORDS, waterHint } from '../src'
import { gerald, monday } from './helpers'

const him = gerald()
const { doublesAt, hungryAt } = timesOf(him, kitchenOf(him))
const local = (at: number) => ({ day: new Date(at).toISOString().slice(0, 10), hour: new Date(at).getUTCHours() })

about('what he is doing, in words', () => {
  it('reads out like the one in the spec', () => {
    expect(describe(him, doublesAt - 40 * MINUTE).aloud).toBe('Gerald, nearly doubled, about 40 minutes')
  })

  it('has a word for every state', () => {
    const { sinksAt, neglectedAt } = timesOf(him, kitchenOf(him))
    const titles = [monday, monday + 2 * HOUR, monday + 5 * HOUR, doublesAt - MINUTE, doublesAt, sinksAt, hungryAt, neglectedAt].map(now => describe(him, now).title)
    expect(titles).toEqual(['Just fed', 'Rising', 'Getting there', 'Nearly doubled', 'Doubled', 'Sunk back', 'Hungry', 'Sulking'])
    expect(describe(takeHalf(him, doublesAt), doublesAt).title).toBe('Half left')
    expect(describe(putInFridge(him, monday), monday + DAY).title).toBe('In the fridge')
    expect(describe(feed(him, him, neglectedAt, '2026-09-08'), neglectedAt).detail).toBe('One more feed')
  })

  it('says how long he can be left', () => {
    expect(howLongHeIsFine(him, monday, local)).toBe('He’ll be fine until tomorrow night')
    expect(howLongHeIsFine(putInFridge(him, monday), monday, local)).toBe('He’ll keep for eight weeks in there')
    expect(howLongHeIsFine(him, monday + 3 * DAY, local)).not.toMatch(/you (?:forgot|left|didn)/)
  })

  it('never blames anybody, and never mentions death', () => {
    const said = [...Object.values(LINES).flat(), howLongHeIsFine(him, monday + 9 * DAY, local), describe(him, monday + 9 * DAY).aloud]
    expect(said.filter(line => /\b(?:dead|die[sd]?|dying|killed|your fault|you forgot|you left)\b/i.test(line))).toEqual([])
  })
})

about('times', () => {
  it('are round', () => {
    expect([MINUTE, 4 * MINUTE, 38 * MINUTE, 52 * MINUTE, 55 * MINUTE, 70 * MINUTE, 90 * MINUTE, 2 * HOUR, 6.6 * HOUR, 7.2 * HOUR].map(aboutHowLong)).toEqual([
      'any minute now',
      'about 5 minutes',
      'about 40 minutes',
      'about 50 minutes',
      'about an hour',
      'about an hour',
      'about an hour and a half',
      'about two hours',
      'about six and a half hours',
      'about seven hours',
    ])
  })

  it('call the small hours the night before', () => {
    const now = { day: '2026-09-07', hour: 9 }
    expect(sayWhen({ day: '2026-09-08', hour: 2 }, now)).toBe('tonight')
    expect(sayWhen({ day: '2026-09-08', hour: 9 }, now)).toBe('tomorrow morning')
    expect(sayWhen({ day: '2026-09-07', hour: 18 }, now)).toBe('this evening')
    expect(sayWhen({ day: '2026-09-11', hour: 14 }, now)).toBe('Friday afternoon')
  })

  it('guess how long a feed will take, twice as long when he is slow', () => {
    expect(feedingGuess({ flour: 3, water: 4 }, 0.95, 1)).toBe('Your kitchen’s cold today. He’ll take about seven hours.')
    expect(feedingGuess({ flour: 3, water: 4 }, 1, 2)).toBe('Your kitchen’s about right today. He’ll take about thirteen and a half hours.')
  })

  it('has a word for every step of both sliders', () => {
    expect([FLOUR_WORDS.length, WATER_WORDS.length]).toEqual([8, 8])
    expect([FLOUR_WORDS[3], WATER_WORDS[4]]).toEqual(['Two spoons', 'A splash and a half'])
    expect([waterHint(4), waterHint(5)]).toEqual(['Wetter means bubblier', 'Extra water. Good for pizza.'])
  })
})

about('his lines', () => {
  it('are sixty, all different, all short enough for a bubble', () => {
    const lines = Object.values(LINES).flat()
    expect(lines).toHaveLength(60)
    expect(new Set(lines).size).toBe(60)
    expect(lines.filter(line => line.length > 45)).toEqual([])
  })

  it('come round in an order of his own, never twice running', () => {
    const said = Array.from({ length: 30 }, (_, tap) => lineFor('rising', '42', tap))
    expect(new Set(said.slice(0, 15)).size).toBe(15)
    expect(said.every((line, index) => line !== said[index + 1])).toBe(true)
    expect(quirkOf('42')).toBe(quirkOf('42'))
  })
})

about('names', () => {
  it('allows what people call a starter', () => {
    for (const name of ['Gerald', 'Little G', 'Bread Pitt', 'Zoë', 'O’Dough', 'Clint Yeastwood', 'Batch 22', 'Мария', '面团', 'Dr. Dough!'].filter(name => name.length <= 16))
      expect(nameProblem(name), name).toBeNull()
  })

  it('refuses what shouldn’t be on a jar strangers read', () => {
    expect(nameProblem('')).toBe('empty')
    expect(nameProblem('   ')).toBe('empty')
    expect(nameProblem('...')).toBe('odd')
    expect(nameProblem('Gerald the Seventh')).toBe('long')
    expect(nameProblem('07700 900123')).toBe('odd')
    expect(nameProblem('doughy.com')).toBe('odd')
    expect(nameProblem('<b>Gerald</b>')).toBe('odd')
    expect(nameProblem('🍞')).toBe('odd')
    expect(nameProblem('Big Shit')).toBe('blocked')
    expect(nameProblem(12)).toBe('empty')
  })

  it('tidies the spaces', () => {
    expect(tidyName('  Little   G ')).toBe('Little G')
  })
})

about('reminders', () => {
  it('are two at most, for doubling and for being hungry', () => {
    expect(remindersFor(him, monday)).toEqual([{ kind: 'doubled', at: doublesAt }, { kind: 'hungry', at: hungryAt }])
    expect(remindersFor(him, doublesAt)).toEqual([{ kind: 'hungry', at: hungryAt }])
    expect(remindersFor(him, hungryAt)).toEqual([])
  })

  it('don’t say he has doubled while he is still sulking', () => {
    expect(remindersFor({ ...him, feedsOwed: 1 }, monday).map(({ kind }) => kind)).toEqual(['hungry'])
  })

  it('wait for him to come out of the fridge', () => {
    const cold = putInFridge(him, monday + HOUR)
    expect(remindersFor(cold, monday + HOUR)).toEqual([{ kind: 'hungry', at: hungryAt + 56 * DAY }])
  })

  it('are only worth giving late if they are still true', () => {
    expect(isStillTrue({ kind: 'doubled', at: doublesAt }, him, doublesAt + 3 * HOUR)).toBe(true)
    expect(isStillTrue({ kind: 'doubled', at: doublesAt }, him, doublesAt + 5 * HOUR)).toBe(false)
    expect(isStillTrue({ kind: 'hungry', at: hungryAt }, him, hungryAt + 11 * HOUR)).toBe(true)
  })
})
