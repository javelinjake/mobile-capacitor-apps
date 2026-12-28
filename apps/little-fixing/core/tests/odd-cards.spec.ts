import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { oddCardAnswered, papersOn } from '../src/play/board'
import { morningCards } from '../src/rules/notice-board'
import { answerOddCard, hasFor, lastSaid, oddCards, oddCardUp, oddPays } from '../src/rules/odd-cards'
import { decodeSave } from '../src/rules/save'
import { village } from '../src/rules/village'
import { oddCardWords } from '../src/story/odd-cards'
import { everywhere, fitted, saveWith } from './save-with'

/** The village with everybody in it, and a box with a dozen of every everyday thing. */
const plenty = Object.fromEntries(village.everyday.map(({ id }) => [id, 12]))
const board = (changes: Partial<Save> = {}) => saveWith({ day: 10, minute: 600, open: everywhere, hasTicket: true, fitted: fitted(...village.parts.map(({ id }) => id)), stock: plenty, ...changes })
/** The same village on the first Wednesday of June, when only the street is open. */
const early = (changes: Partial<Save> = {}) => saveWith({ day: 10, minute: 600, open: ['home', 'street'], fitted: fitted('gate-handle'), stock: plenty, ...changes })
const oneOf = (id: string) => oddCards.find(card => card.id === id)!
/** The first Wednesday that one is up, with nothing said to any of them yet. */
const whenUp = (id: string) => Array.from({ length: 12 }, (_, week) => board({ day: 10 + week * 7 })).find(save => oddCardUp(village, save)?.id === id)!

describe('the odd card on the notice board', () => {
  it('is not there in May or before the Wednesday, and there is one from then on, from somebody you know', () => {
    // 1. Set up: the first five weeks, with only the street open
    const days = Array.from({ length: 35 }, (_, index) => early({ day: index + 1 }))

    // 2. Do one thing: look at the board every day
    const up = days.map(save => oddCardUp(village, save))

    // 3. Check: nothing for nine days, and then always one, from somebody on the street or at home
    expect(up.slice(0, 9).every(card => card === null)).toBe(true)
    expect(up.slice(9)).not.toContain(null)
    const near = new Set(village.parts.filter(({ area, askAt }) => ['home', 'street'].includes(askAt ?? area)).map(({ who }) => who))
    expect(up.slice(9).filter(card => !near.has(card!.who))).toEqual([])
  })

  it('stays up for a week, and there are twelve different ones before any comes back', () => {
    // 1. Set up: a village where every one is answered on the day after it goes up
    let save = board()
    const seen: string[][] = []

    // 2. Do one thing: go by the board on two days of each of twelve weeks
    for (let week = 0; week < 12; week++) {
      const days = [10, 11].map(day => oddCardUp(village, { ...save, day: day + week * 7 })!)
      seen.push(days.map(({ id }) => id))
      save = answerOddCard(village, { ...save, day: 11 + week * 7 }, days[1]!.id, days[1]!.answers[0]!.id)
    }

    // 3. Check: the same one on both days, and a different one each week
    expect(seen.filter(([first, second]) => first !== second)).toEqual([])
    expect(new Set(seen.flat()).size).toBe(oddCards.length)
  })

  it('is never missed for good: one nobody answered comes round again, and they all do after a year', () => {
    // 1. Set up: twelve weeks of never answering, and a village that answered all twelve in its first year
    const ignored = Array.from({ length: 24 }, (_, week) => oddCardUp(village, board({ day: 10 + week * 7 }))!.id)
    const answered = Object.fromEntries(oddCards.map(({ id, answers }, week) => [id, { day: 10 + week * 7, answer: answers[0]!.id }]))

    // 2. Do one thing: look again twelve weeks later, and early in the second year
    const later = oddCardUp(village, board({ day: 10 + 12 * 7 + 7, odd: answered }))

    // 3. Check: the same twelve again, and there is one for somebody who has done the lot
    expect(ignored.slice(12)).toEqual(ignored.slice(0, 12))
    expect(new Set(ignored).size).toBe(12)
    expect(later).not.toBeNull()
  })

  it('does not ask you again for a year, even when its turn comes round sooner', () => {
    // 1. Set up: a week when one is up
    const save = board({ day: 45 + 84 })
    const { id, answers } = oddCardUp(village, save)!
    const saidAgo = (days: number) => ({ ...save, odd: { [id]: { day: save.day - days, answer: answers[0]!.id } } })

    // 2. Do one thing: see what is up if you had answered it three weeks ago, or more than a year ago
    const up = [21, 91].map(days => oddCardUp(village, saidAgo(days))!.id)

    // 3. Check: another one, and then the same one
    expect(up[0]).not.toBe(id)
    expect(up[1]).toBe(id)
  })

  it.each(oddCards.flatMap(({ id, answers }) => answers.map(answer => [id, answer.id] as const)))('takes only what it says and pays once: %s, %s', (id, answerId) => {
    // 1. Set up: the week it is up, with plenty in the box
    const save = whenUp(id)
    const answer = oneOf(id).answers.find(one => one.id === answerId)!

    // 2. Do one thing: say it, and say it again
    const { save: after, says } = oddCardAnswered(village, save, id, answerId)
    const again = oddCardAnswered(village, after, id, answerId)

    // 3. Check: that much money, that much out of the box, somebody says something, and the second time nothing happens
    expect(after.cash - save.cash).toBe(oddPays(village, answer))
    expect(oddPays(village, answer)).toBeGreaterThan(0)
    expect(after.stock).toEqual(answer.takes ? { ...plenty, [answer.takes.item]: 12 - answer.takes.count } : plenty)
    expect(says).toHaveLength(2)
    expect(again.save).toBe(after)
    expect(oddCardUp(village, after)).toBeNull()
  })

  it('pays best for a right answer, and every one of them has a right answer', () => {
    // 1. Set up: all twelve

    // 2. Do one thing: see what each answer pays, over what it costs you to give
    const over = oddCards.map(({ answers }) => answers.map(answer => ({ isRight: answer.isRight ?? false, over: oddPays(village, answer) / (answer.takes ? oddPays(village, { ...answer, isRight: undefined }) : 1) })))

    // 3. Check: at least one is right, and the right ones pay more than the rest
    for (const answers of over) {
      const [right, rest] = [answers.filter(({ isRight }) => isRight), answers.filter(({ isRight }) => !isRight)]
      expect(right.length).toBeGreaterThan(0)
      expect(Math.min(...right.map(one => one.over))).toBeGreaterThan(Math.max(0, ...rest.map(one => one.over)))
    }
  })

  it('has sums that come out right', () => {
    // 1. Set up: the three with a sum in them, worked out here
    const sums = { 'by-six': 18 - 3 * 2, 'breakfast': 4 - 1 + 2, 'eleven-trays': 11 - 3 - 2 }

    // 2. Do one thing: see which answer is the right one
    const right = Object.keys(sums).map(id => oneOf(id).answers.find(({ isRight }) => isRight)!)

    // 3. Check: noon, five egg cups and six labels
    expect([sums['by-six'], right[0]!.id]).toEqual([12, 'noon'])
    expect(right[1]!.takes!.count).toBe(sums.breakfast)
    expect(right[2]!.takes!.count).toBe(sums['eleven-trays'])
  })

  it('cannot be given what is not in the box, and waits', () => {
    // 1. Set up: a card that wants a thing, and an empty box
    const save = { ...whenUp('second-prize'), stock: {} }

    // 2. Do one thing: try every answer
    const after = oneOf('second-prize').answers.map(({ id }) => oddCardAnswered(village, save, 'second-prize', id).save)

    // 3. Check: nothing happened, and it is still up
    expect(oneOf('second-prize').answers.some(answer => hasFor(save, answer))).toBe(false)
    expect(after.every(one => one === save)).toBe(true)
    expect(oddCardUp(village, save)?.id).toBe('second-prize')
  })

  it('has a bit of paper up about what you said, from the next morning and for a week', () => {
    // 1. Set up: Dev told to lay the hook on its side
    const save = whenUp('snapped-hook')
    const after = oddCardAnswered(village, save, 'snapped-hook', 'lying').save
    const { later } = oddCardWords['snapped-hook']!.answers.lying!

    // 2. Do one thing: read the board that day, the next, a week on, and the day after that
    const papers = [0, 1, 7, 8].map(days => papersOn({ ...after, day: save.day + days }))

    // 3. Check: only from the next day, only for the week, and in front of the usual two
    expect(papers.map(([first]) => first === later)).toEqual([false, true, true, false])
    expect(papers.map(({ length }) => length)).toEqual([2, 3, 3, 2])
  })

  it('has the newest bit of paper up, when you answered late one week and early the next', () => {
    // 1. Set up: every pair of cards there is, one answered on the last day of its week and one on the first day after that
    const pairs = oddCards.flatMap(late => oddCards.filter(early => early !== late).map(early => ({ late, early })))

    // 2. Do one thing: read what is up the morning after both
    const up = pairs.map(({ late, early }) => lastSaid({ day: 18, odd: { [late.id]: { day: 16, answer: late.answers[0]!.id }, [early.id]: { day: 17, answer: early.answers[0]!.id } } })?.card)

    // 3. Check: always about the one you answered last
    expect(up).toEqual(pairs.map(({ early }) => early))
  })

  it('leaves the ordinary cards exactly as they were', () => {
    // 1. Set up: forty mornings, with every odd one answered and with none
    const run = (isAnswering: boolean) => {
      let save = board()
      const cards: Save['cards'][] = []
      for (let morning = 0; morning < 40; morning++) {
        save = morningCards(village, { ...save, day: save.day + 1 })
        const odd = oddCardUp(village, save)
        save = odd && isAnswering ? answerOddCard(village, save, odd.id, odd.answers[0]!.id) : save
        cards.push(save.cards)
      }
      return cards
    }

    // 2. Do one thing: compare them
    const [with_, without] = [run(true), run(false)]

    // 3. Check: the same cards every morning
    expect(with_).toEqual(without)
  })

  it('is stored, and lets go of a card or an answer nobody has heard of', () => {
    // 1. Set up: one real answer, one to a card there is not, and one that was never on the card
    const odd = { 'by-six': { day: 11, answer: 'noon' }, 'a-moat': { day: 12, answer: 'yes' }, 'knotted': { day: 13, answer: 'scissors' } }

    // 2. Do one thing: open it
    const opened = decodeSave(village, JSON.stringify(board({ odd })))

    // 3. Check: only the real one is left, and it can be read about
    const save = opened.ok ? opened.value : null
    expect(save?.odd).toEqual({ 'by-six': { day: 11, answer: 'noon' } })
    expect(lastSaid({ ...save!, day: 12 })).toMatchObject({ answer: 'noon' })
  })
})
