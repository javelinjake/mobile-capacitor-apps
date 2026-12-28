import type { Card, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { win } from '../src/games'
import { rooms } from '../src/places/rooms'
import { cardSeenTo } from '../src/play/board'
import { guide } from '../src/play/guide'
import { press } from '../src/play/press'
import { whatsOn } from '../src/play/whats-on'
import { copySells } from '../src/rules/finishes'
import { find, forSale } from '../src/rules/items'
import { morningCards, readyFor, seeToCard } from '../src/rules/notice-board'
import { sparesToPrint } from '../src/rules/printing'
import { village } from '../src/rules/village'
import { cardEndings, endingOf, noticesOn, wrensMoney } from '../src/story/board'
import { everywhere, fitted, saveWith } from './save-with'

const { holds, staysFor } = village.rules.board
const spring = (changes: Partial<Save> = {}) => saveWith({ day: 30, minute: 10 * 60, open: everywhere, hasTicket: true, seen: ['first-morning'], fitted: fitted(...village.parts.slice(0, 30).map(({ id }) => id)), designs: ['toast-rack', 'bee'], ...changes })
const card = (changes: Partial<Card> = {}): Card => ({ id: 'one', who: 'Wren', item: 'dragon-eggs', count: 2, day: 30, pays: 50, note: 0, ...changes })
/** So many mornings one after another, without anybody ever looking at the board. */
function mornings(count: number, start: Save): Save[] {
  const all: Save[] = []
  let save = start
  for (let index = 0; index < count; index++) {
    save = morningCards(village, { ...save, day: save.day + 1 })
    all.push(save)
  }
  return all
}

describe('the notice board', () => {
  it('has a new card most mornings and never more than there is room for, and an old one comes down by itself', () => {
    // 1. Set up: an empty board
    const start = spring()

    // 2. Do one thing: let sixty mornings go by
    const days = mornings(60, start)

    // 3. Check: there is always something up after the first, three at most, none older than a week, and nobody has two up at once
    expect(days.every(({ cards }) => cards.length > 0 && cards.length <= holds)).toBe(true)
    expect(days.every(({ day, cards }) => cards.every(one => day - one.day < staysFor))).toBe(true)
    expect(days.every(({ cards }) => new Set(cards.map(({ who }) => who)).size === cards.length)).toBe(true)
    expect(days.every(({ cash }) => cash === start.cash)).toBe(true)
  })

  it('is only for reading until the third morning', () => {
    // 1. Set up: the first two mornings, and the third
    const boardAt = (save: Save) => rooms.street.things.filter(({ id, when }) => id.startsWith('noticeboard') && (!when || when(save)))
    const [second, third] = [2, 3].map(day => morningCards(village, saveWith({ day, fitted: fitted('gate-handle') })))

    // 2. Do one thing: walk up to it and press A
    const pages = [second!, third!].map(save => boardAt(save).map(thing => press(village, save, { thing }, 0).then ?? null))

    // 3. Check: one board either time, and the third morning it has a page, with a card on it
    expect(pages).toEqual([[null], [{ kind: 'board' }]])
    expect([second!.cards.length, third!.cards.length]).toEqual([0, 1])
  })

  it('only ever asks for what you know how to make', () => {
    // 1. Set up: a hundred mornings in somebody’s first week, and a hundred in September
    const saves = [saveWith({ day: 4, open: ['home', 'street'], fitted: fitted('gate-handle', 'letterbox-flap') }), spring()]

    // 2. Do one thing: read every card
    const read = saves.map(save => mornings(100, save).flatMap(({ cards }) => cards))

    // 3. Check: a thing that is sold or a drawing you have, for a little more than it sells for, and never what they had from you in the first place
    read.forEach((cards, index) => {
      const known = [...forSale(village, saves[index]!).map(({ id }) => id), ...saves[index]!.designs]
      expect(cards.filter(({ item }) => !known.includes(item))).toEqual([])
      expect(cards.filter(({ item, finish, count, pays }) => pays < count * copySells(village, { item, finish }))).toEqual([])
      expect(cards.filter(({ item, who }) => village.parts.some(part => part.id === item && find(village, item).who === who))).toEqual([])
    })
    expect(read[1]!.some(({ finish }) => finish !== undefined)).toBe(true)
    expect(read[1]!.some(({ item }) => item === 'bee')).toBe(true)
  })

  it('has cards from people you could have met, and from nobody whose place is still shut', () => {
    // 1. Set up: a hundred mornings in May, a hundred when you have no ticket yet, and a hundred when only the trains are not running
    const nearly = fitted(...village.parts.map(({ id }) => id).filter(id => id !== 'ticket-machine-gear'))
    const saves = [saveWith({ day: 4, open: ['home', 'street'], fitted: fitted('gate-handle', 'letterbox-flap') }), spring({ hasTicket: false, fitted: nearly }), spring({ fitted: nearly })]

    // 2. Do one thing: read who signed them
    const [may, noTicket, later] = saves.map(save => new Set(mornings(100, save).flatMap(({ cards }) => cards.map(({ who }) => who))))

    // 3. Check: Pat, and nobody you would need the tram to meet, and never Ines before there is a train for her to come on
    expect(may!.has('Pat')).toBe(true)
    expect(['Noor', 'Dov', 'Mags', 'Olwen', 'Ida', 'Ines', 'Arthur'].filter(who => may!.has(who as never) || noTicket!.has(who as never))).toEqual([])
    expect([later!.has('Dov'), later!.has('Ines')]).toEqual([true, false])
  })

  it('goes without a card on a morning when the only person who could write one made the thing in the first place', () => {
    // 1. Set up: a village with one person to write a card, and one thing you know how to make, which was that person’s
    const alone = { ...village, everyday: [], parts: village.parts.filter(({ id }) => id === 'gate-handle') }
    const save = saveWith({ day: 4, open: ['home', 'street'], fitted: fitted('gate-handle') })

    // 2. Do one thing: wake up
    const after = morningCards(alone, save)

    // 3. Check: nobody asks for one of their own, and the morning comes all the same
    expect(after.cards).toEqual([])
  })

  it('has something different to say about each of the next few you see to', () => {
    // 1. Set up: plenty in the box
    let save = spring({ stock: { 'dragon-eggs': 99 } })

    // 2. Do one thing: see to six cards for the same person, one after another
    const said = Array.from({ length: 6 }, () => {
      const { save: after, says } = cardSeenTo(village, { ...save, cards: [card()] }, 'one')
      save = after
      return says[0]!.words
    })

    // 3. Check: six ways of being paid, all with who it was and the £50 in them
    expect(new Set(said).size).toBe(6)
    expect(said.filter(words => !words.includes('Wren') || !words.includes('£50'))).toEqual([])
  })

  it('lets you print what it asks for, before you have anywhere to sell it', () => {
    // 1. Set up: the first week with no stall, and a card for something ordinary
    const save = saveWith({ day: 4, fitted: fitted('gate-handle') })
    const asked = { ...save, cards: [card({ item: 'gate-handle' })] }

    // 2. Do one thing: ask what there is to print for no job
    const [without, withOne] = [save, asked].map(at => sparesToPrint(village, at).map(({ id }) => id))

    // 3. Check: nothing, and then exactly that
    expect([without, withOne]).toEqual([[], ['gate-handle']])
  })

  it('takes them out of your box, plain ones first, and pays you once', () => {
    // 1. Set up: a card for two boxes of dragon eggs, with one plain and two in silk
    const save = spring({ cards: [card()], stock: { 'dragon-eggs in silk': 2, 'dragon-eggs': 1, 'bee': 1 } })

    // 2. Do one thing: hand them over, and press again
    const once = cardSeenTo(village, save, 'one')
    const twice = cardSeenTo(village, once.save, 'one')

    // 3. Check: paid, the card is gone, a silk one is left, and the second press does nothing at all
    expect(once.save.cash - save.cash).toBe(50)
    expect([once.save.cards, once.save.stock]).toEqual([[], { 'dragon-eggs in silk': 1, 'bee': 1 }])
    expect(once.says.length).toBeGreaterThan(0)
    expect(twice.save).toBe(once.save)
  })

  it('does not take what is not ready, or in the wrong finish', () => {
    // 1. Set up: two plain ones, for a card that wants three, and for one that wants two in silk
    const stock = { 'dragon-eggs': 2 }
    const saves = [card({ count: 3 }), card({ finish: 'silk' })].map(one => spring({ cards: [one], stock }))

    // 2. Do one thing: try to hand them over
    const after = saves.map(save => seeToCard(village, save, 'one'))

    // 3. Check: nothing has moved, and it says how many of the right sort there are
    expect(after.map((save, index) => save === saves[index])).toEqual([true, true])
    expect(saves.map(save => readyFor(save, save.cards[0]!))).toEqual([2, 0])
  })

  it('has a spool of a finish wrapped in every fifth one', () => {
    // 1. Set up: fifteen cards, with plenty in the box
    const start = spring({ stock: { 'dragon-eggs': 99 } })
    const prints = ({ finishes }: Save) => Object.values(finishes).reduce((sum, count) => sum + count, 0)

    // 2. Do one thing: see to them, one after another
    const got: number[] = []
    let save = start
    for (let index = 1; index <= 15; index++) {
      const after = seeToCard(village, { ...save, cards: [card()] }, 'one')
      if (prints(after) > prints(save))
        got.push(index)
      save = after
    }

    // 3. Check: three spools, at the fifth, the tenth and the fifteenth
    expect(got).toEqual([5, 10, 15])
  })

  it('has a card on it that you won on the pier', () => {
    // 1. Set up: Mr Cole’s card in the claw
    const save = spring({ stock: { 'plant-pots': 2 }, fitted: fitted('claw-finger') })
    const won = card({ id: 'won', who: 'Mr Cole', item: 'plant-pots' })

    // 2. Do one thing: win it, and see to it
    const pinned = win(village, save, 'claw', { kind: 'card', card: won })
    const after = seeToCard(village, pinned, 'won')

    // 3. Check: it was up with the others, and it pays like any other
    expect(pinned.cards.map(({ id }) => id)).toEqual(['won'])
    expect(after.cash - save.cash).toBe(50)
  })

  it('is never something the line at the bottom or the calendar tells you to do', () => {
    // 1. Set up: three cards, all of them ready, and the same morning with a bare board
    const full = spring({ stock: { 'dragon-eggs': 9 }, cards: ['a', 'b', 'c'].map(id => card({ id })) })
    const bare = { ...full, cards: [] }

    // 2. Do one thing: read both
    const read = [full, bare].map(save => [guide(village, save).words, whatsOn(village, save, save.day)])

    // 3. Check: not a word about it
    expect(read[0]).toEqual(read[1])
  })

  it('says where Wren has got the money, when it is a lot of it', () => {
    // 1. Set up: a card for two dragon eggs, at £53, from Wren and from Bex, and one from Wren for £7
    const cards = [card({ who: 'Wren', pays: 53 }), card({ who: 'Bex', pays: 53 }), card({ who: 'Wren', pays: 7 })]

    // 2. Do one thing: read the end of each
    const ends = cards.map(endingOf)

    // 3. Check: only the first has anything to explain
    expect(ends.map(words => wrensMoney.includes(words))).toEqual([true, false, false])
  })

  it('has other bits of paper on it that are different tomorrow, and a card keeps its own words', () => {
    // 1. Set up: a year of days, and forty different cards
    const days = Array.from({ length: 84 }, (_, index) => spring({ day: index + 1 }))
    const cards = Array.from({ length: cardEndings.length }, (_, note) => card({ note, who: 'Bex' }))

    // 2. Do one thing: read them
    const papers = days.map(save => noticesOn(save).join())

    // 3. Check: never the same two days running, two at a time, and no two of the cards end the same way
    expect(papers.every((words, index) => index === 0 || words !== papers[index - 1])).toBe(true)
    expect(days.every(save => noticesOn(save).length === 2)).toBe(true)
    expect(new Set(cards.map(endingOf)).size).toBe(cards.length)
  })
})
