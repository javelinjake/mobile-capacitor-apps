import type { CardMember, CardSigning } from '../src/story-cards'
import { describe, expect, it } from 'vitest'
import { football } from '../src/editions/football'
import { formatFee, joinNames, storyCards, winStreak } from '../src/story-cards'

const config = football.config

function signing(index: number, person: string | null, fee: number, band: CardSigning['band'] = 'solid'): CardSigning {
  const panic = band === 'panic' ? (person ? 'wrong' : 'timeout') : null
  return { index, personId: person, personShort: person, personName: person ? `${person} Full` : null, fee, band, panic }
}

function member(name: string, picks: Array<[string | null, number, CardSigning['band']?]>): CardMember {
  const signings = picks.map(([person, fee, band], index) => signing(index, person, fee, band))
  return { userId: name.toLowerCase(), name, totalSpend: signings.reduce((sum, s) => sum + s.fee, 0), signings }
}

const rich = member('Rich', [['Kane', 40, 'marquee'], ['Henry', 25, 'big-money'], ['Cole', 12], ['Beckham', 25, 'big-money'], ['Keane', 12]])
const jake = member('Jake', [['Kane', 40, 'marquee'], ['Phillips', 4, 'bargain'], [null, 50, 'panic'], ['Tugay', 1, 'steal'], ['Scholes', 12]])
const tom = member('Tom', [['Shearer', 40, 'marquee'], ['Fowler', 50, 'panic'], ['Owen', 25, 'big-money'], ['Okocha', 0, 'free'], [null, 50, 'panic']])

describe('story cards', () => {
  it('needs someone to have finished', () => {
    expect(storyCards({ finished: [], questionsPerDay: 5, config })).toEqual([])
  })

  it('names mates who gave the same answer', () => {
    const cards = storyCards({ finished: [rich, jake, tom], questionsPerDay: 5, config })
    expect(cards.find(c => c.type === 'same-shout')).toMatchObject({ lines: ['Rich and Jake both', 'went Kane. £40m each.'], people: ['rich', 'jake'] })
  })

  it('calls a free transfer, a bargain, the big spender and the panic buys', () => {
    const cards = storyCards({ finished: [rich, jake, tom], questionsPerDay: 5, config: { ...config, storyCards: { ...config.storyCards, max: 10 } } })
    const byType = new Map(cards.map(c => [c.type, c]))
    expect(byType.get('free-transfer')?.people).toEqual(['tom'])
    expect(byType.get('bargain')?.lines).toEqual(['Jake found', 'Tugay Full for £1m.'])
    expect(byType.get('splashed')?.lines[0]).toBe('Tom spent £165m.')
    expect(byType.get('panic-buy')?.lines).toEqual(['Tom made two panic buys.', '£100m on nothing.'])
  })

  it('puts the miss\'s joke on a single panic buy, and calls a shared wrong pick a joint bid', () => {
    const flop = { ...signing(1, 'Dyer', 50, 'panic'), miss: { kind: 'flop' as const, tag: 'Flop', line: 'Failed the medical.' } }
    const sam = { ...member('Sam', [['Kane', 40, 'marquee'], ['Dyer', 50, 'panic']]), totalSpend: 90 }
    sam.signings[1] = flop
    const cards = storyCards({ finished: [sam], questionsPerDay: 2, config })
    expect(cards.find(c => c.type === 'panic-buy')?.lines).toEqual(['Sam went Dyer on question 2.', 'Failed the medical. £50m.'])
    const ali = member('Ali', [['Owen', 25, 'big-money'], ['Dyer', 50, 'panic']])
    const pair = storyCards({ finished: [sam, ali], questionsPerDay: 2, config })
    expect(pair.find(c => c.type === 'same-shout')?.lines).toEqual(['Sam and Ali both', 'went Dyer. Joint bid. £50m each.'])
  })

  it('tells a skip from a timeout on a single panic buy', () => {
    const sam = { ...member('Sam', [['Kane', 40, 'marquee'], [null, 50, 'panic']]), totalSpend: 90 }
    sam.signings[1] = { ...sam.signings[1]!, personId: null, panic: 'skip' as const, miss: { kind: 'intern' as const, tag: 'Intern', line: 'Left it to the intern. The intern panicked.' } }
    const cards = storyCards({ finished: [sam], questionsPerDay: 2, config })
    expect(cards.find(c => c.type === 'panic-buy')?.lines).toEqual(['Sam let the intern sign question 2.', 'Left it to the intern. The intern panicked. £50m panic buy.'])
  })

  it('spots the only mate with an answer, and everyone saying the same thing', () => {
    const a = member('A', [['X', 40, 'marquee'], ['Y', 4], [null, 50, 'panic']])
    const b = member('B', [['X', 40, 'marquee'], [null, 50, 'panic'], [null, 50, 'panic']])
    const c = member('C', [['X', 40, 'marquee'], [null, 50, 'panic'], ['Z', 50, 'panic']])
    const cards = storyCards({ finished: [a, b, c], questionsPerDay: 3, config: { ...config, storyCards: { ...config.storyCards, max: 10 } } })
    expect(cards.find(card => card.type === 'great-minds')?.lines).toEqual(['All three of you', 'said X. Nobody is special.'])
    expect(cards.find(card => card.type === 'lone-wolf')?.lines).toEqual(['Only A', 'had an answer for question 2.'])
  })

  it('reports a new leader of the week and a run of wins, best first and at most five', () => {
    const cards = storyCards({
      finished: [rich, jake, tom],
      questionsPerDay: 5,
      streaks: new Map([['rich', 3], ['jake', 1]]),
      weekLeader: { before: 'rich', after: 'jake', daysLeft: 2 },
      config,
    })
    expect(cards[0]).toMatchObject({ type: 'table-move', lines: ['Jake goes top', 'with two days left.'] })
    expect(cards.length).toBe(5)
    const all = storyCards({ finished: [rich, jake, tom], questionsPerDay: 5, streaks: new Map([['rich', 3]]), config: { ...config, storyCards: { ...config.storyCards, max: 10 } } })
    expect(all.find(c => c.type === 'on-a-run')?.lines).toEqual(['Rich has won', 'three days running.'])
  })
})

describe('helpers', () => {
  it('formats fees and names', () => {
    expect([formatFee(0), formatFee(4), formatFee(1250)]).toEqual(['£0', '£4m', '£1,250m'])
    expect(joinNames(['A', 'B', 'C'])).toBe('A, B and C')
  })

  it('counts a run of wins from the newest day back', () => {
    expect(winStreak('a', [['a'], ['a', 'b'], ['b'], ['a']])).toBe(2)
    expect(winStreak('b', [['a'], ['b']])).toBe(0)
  })
})
