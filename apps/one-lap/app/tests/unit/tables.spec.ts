import type { WaitingLap } from '@/lib/race/lap-queue'
import type { Sender } from '@/lib/race/rival'
import { describe, expect, it } from 'vitest'
import { resultWords } from '@/features/drive/result-words'
import { lastWeekWords, rulesWords } from '@/features/week/week-words'
import { withLap } from '@/lib/race/lap-queue'
import { myBest, shortTable, standingsOf } from '@/lib/race/standings'
import { lap, table } from './laps'

const crewOf = (one: ReturnType<typeof table>) => one.crews[0]!
const namesIn = (one: ReturnType<typeof table>, sender?: Sender) => standingsOf(one, crewOf(one), 'normal', sender).rows.map(row => row.name)

describe('the day’s table', () => {
  it('is quickest first, with you in it and everyone who has not driven under it', () => {
    const today = table([lap('dad', 3000), lap('me', 2800), lap('leah', 2700)])
    const { rows, notDriven } = standingsOf(today, crewOf(today), 'normal')
    expect(rows.map(row => [row.place, row.name, row.hasGoldWing])).toEqual([[1, 'Leah', true], [2, 'You', false], [3, 'Dad', false]])
    expect(notDriven.map(person => person.name)).toEqual(['Marcus', 'Sam'])
  })

  it('keeps the slower car, and laps from after the day, out of it', () => {
    expect(namesIn(table([lap('leah', 2700), lap('dad', 2000, { pace: 'slower' }), lap('me', 2500, { isAfter: true })]))).toEqual(['Leah'])
  })

  it('has room for a mate who sent you a lap, once', () => {
    const sender: Sender = { track: '2026-12-24', name: 'Kofi', colour: 'grape', pace: 'normal', steps: 2600, changes: [] }
    expect(namesIn(table([lap('me', 2800)]), sender)).toEqual(['Kofi', 'You'])
    // The same lap, from somebody in the group already.
    expect(namesIn(table([lap('me', 2800), lap('leah', 2600)]), sender)).toEqual(['Leah', 'You'])
  })

  it('is just you, with no group', () => {
    expect(standingsOf(table([lap('me', 2800), lap('leah', 2700)]), null, 'normal').rows.map(row => row.name)).toEqual(['You'])
  })

  it('cut to three, shows the top three, or the leader and whoever you are chasing', () => {
    const rows = standingsOf(table([lap('leah', 1), lap('marcus', 2), lap('dad', 3), lap('me', 4)]), crewOf(table([])), 'normal').rows
    expect(shortTable(rows).map(row => row.name)).toEqual(['Leah', 'Dad', 'You'])
    expect(shortTable(rows.slice(0, 3)).map(row => row.name)).toEqual(['Leah', 'Marcus', 'Dad'])
  })
})

describe('a lap still on the phone', () => {
  const waiting = (steps: number, more: Partial<WaitingLap> = {}): WaitingLap => ({ track: '2026-12-24', pace: 'normal', steps, changes: [[1, 1]], drivenAt: '2026-12-24T10:00:00.000Z', isAfter: false, ...more })

  it('takes the place of a slower one, and not of a quicker one', () => {
    const today = table([lap('me', 2800), lap('leah', 2700)])
    expect(myBest(withLap(today, waiting(2600)), 'normal')?.steps).toBe(2600)
    expect(withLap(today, waiting(2600)).laps).toHaveLength(2)
    expect(withLap(today, waiting(2900))).toBe(today)
  })

  it('in the slower car leaves your proper best alone', () => {
    const today = withLap(table([lap('me', 2800)]), waiting(3500, { pace: 'slower' }))
    expect([myBest(today, 'normal')?.steps, myBest(today, 'slower')?.steps]).toEqual([2800, 3500])
  })
})

describe('what a lap was worth', () => {
  /** Your lap of `steps` over mates' laps, with `before` your best until then. */
  function words(steps: number, before: number | null, mates: ReturnType<typeof lap>[], crew = true) {
    const was = table([...mates, ...(before === null ? [] : [lap('me', before)])])
    const is = table([...mates, lap('me', before === null ? steps : Math.min(before, steps))])
    const group = crew ? crewOf(was) : null
    return resultWords({ steps, before, was: standingsOf(was, group, 'normal'), is: standingsOf(is, group, 'normal') })
  }
  const MATES = [lap('leah', 2700), lap('marcus', 2760), lap('dad', 3000)]

  it.each([
    ['a first lap', words(2880, null, MATES), 'First lap in', 'You’re 3rd of 4. Marcus is 1.000 ahead.'],
    ['a first lap that wins', words(2640, null, MATES), 'First lap in', 'Top of the table.'],
    ['a first lap with nobody else', words(2880, null, [], false), 'First lap in', 'That’s the one to beat. Go again.'],
    ['going past two', words(2640, 2880, MATES), 'New best', '2.000 quicker. You’ve gone past Leah and Marcus.'],
    ['quicker, and no further up', words(2868, 2880, MATES), 'New best', '0.100 quicker. You’re 3rd of 4. Marcus is 0.900 ahead.'],
    ['quicker, and already top', words(2640, 2652, MATES), 'New best', '0.100 quicker. Top of the table.'],
    ['slower', words(2892, 2880, MATES), 'Not this time', '0.100 off your best.'],
    ['level', words(2880, 2880, MATES), 'Not this time', 'The same as your best, to the thousandth.'],
  ])('after %s', (_, { title, body }, wantedTitle, wantedBody) => {
    expect([title, body]).toEqual([wantedTitle, wantedBody])
  })
})

describe('the week, in words', () => {
  it('says what a place is worth in a group of this size', () => {
    expect(rulesWords(7)).toBe('Seven people, so first place gets seven points, second six, and so on.')
    expect(rulesWords(20)).toBe('Twenty people, so first place gets twenty points, second nineteen, and so on.')
    expect(rulesWords(2)).toBe('Two of you, so first place gets two points and second gets one.')
    expect(rulesWords(1)).toContain('Just you so far.')
  })

  it('says who won the last one, and by how much', () => {
    const nameOf = (id: string) => ({ me: 'You', leah: 'Leah', marcus: 'Marcus', dad: 'Dad' })[id]!
    const say = (winners: string[], by: number) => lastWeekWords({ winners, by }, nameOf, 'me')
    expect(say(['marcus'], 1)).toBe('Marcus won by a point, and has the gold wing until Sunday.')
    expect(say(['me'], 3)).toBe('You won by three points. The gold wing’s on your car until Sunday.')
    expect(say(['leah', 'marcus'], 2)).toBe('Leah and Marcus drew. Both have the gold wing until Sunday.')
    expect(say(['leah', 'marcus', 'dad'], 2)).toBe('Leah, Marcus and Dad drew. All have the gold wing until Sunday.')
    expect(lastWeekWords(null, nameOf, 'me')).toBeNull()
  })
})
