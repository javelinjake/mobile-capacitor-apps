import { describe, expect, it } from 'vitest'
import { bigDayWords, bonfireGame as game, setUps, wishWords } from '../src'
import { saveWith } from './save-with'

const { asBookmark, boxFor, coloursFor, filledIn, fromBookmark, howItWent, isGranted, KINDS, leftOf, NOTHING_OUT, PLACES, putIn, takeOut, whoseWasIt, wishesFor, wordsFor } = game
type Kind = game.Kind
type Order = game.Order

const YEAR = 84
const DAY = 47
/** Every Bonfire Night of two hundred different villages, for three years. */
const nights = Array.from({ length: 200 }, (_, seed) => [0, 1, 2].map(year => ({ seed: seed + 1, day: DAY + year * YEAR }))).flat()
const save = saveWith({ day: DAY })

/** The first order that gives everybody what they asked for, trying one place at a time and giving up on it as soon as somebody can’t have theirs. */
function anOrderFor(night: { seed: number, day: number }): Order | null {
  const [box, wishes] = [boxFor(night), wishesFor(night)]
  function from(order: Order, at: number): Order | null {
    if (wishes.some(wish => isGranted(wish, order) === false))
      return null
    if (at === PLACES)
      return order
    for (const kind of KINDS) {
      const next = putIn(box, order, at, kind)
      const found = next === order ? null : from(next, at + 1)
      if (found)
        return found
    }
    return null
  }
  return from(NOTHING_OUT, 0)
}

describe('the box of fireworks', () => {
  it('has ten in it, one of every kind and three more, and only one that whistles', () => {
    // 1. Set up: six hundred Bonfire Nights

    // 2. Do one thing: open the box on each of them
    const boxes = nights.map(boxFor)

    // 3. Check: ten in each, all seven kinds, never more than two of one, and one whistler
    for (const box of boxes) {
      expect(box).toHaveLength(10)
      expect(new Set(box).size).toBe(7)
      expect(Math.max(...KINDS.map(kind => leftOf(box, NOTHING_OUT, kind)))).toBe(2)
      expect(leftOf(box, NOTHING_OUT, 'whistler')).toBe(1)
    }
    expect(new Set(boxes.map(String)).size).toBeGreaterThan(10)
  })

  it('gives you no more than there are, and has it back when you take one out', () => {
    // 1. Set up: the whistler in the first place
    const box = boxFor(save)
    const begun = putIn(box, NOTHING_OUT, 0, 'whistler')

    // 2. Do one thing: try to put it in the second place as well, then take it out and try again
    const twice = putIn(box, begun, 1, 'whistler')
    const moved = putIn(box, takeOut(begun, 0), 1, 'whistler')

    // 3. Check: there was no second one to put in, and once it was back in the box there was
    expect(twice).toBe(begun)
    expect(moved.slice(0, 2)).toEqual([null, 'whistler'])
    expect(leftOf(box, moved, 'whistler')).toBe(0)
  })

  it('changes two of them over when there are none left in the box, and does nothing for one that is where it is', () => {
    // 1. Set up: a whistler in number one, a wheel in number two, and nothing in number three
    const order = NOTHING_OUT.with(0, 'whistler').with(1, 'wheel')

    // 2. Do one thing: ask for the whistler in each of the three, and for one that is not out
    const [here, over, along, never] = [game.moveTo(order, 0, 'whistler'), game.moveTo(order, 1, 'whistler'), game.moveTo(order, 2, 'whistler'), game.moveTo(order, 2, 'rocket')]

    // 3. Check: the very same row, the two changed over, a gap where it was, and the very same row again
    expect(here).toBe(order)
    expect(over.slice(0, 3)).toEqual(['wheel', 'whistler', null])
    expect(along.slice(0, 3)).toEqual([null, 'wheel', 'whistler'])
    expect(never).toBe(order)
  })

  it('has Kit put the rest in when you light it with gaps, and leaves yours where you put them', () => {
    // 1. Set up: three of them out
    const box = boxFor(save)
    const some = putIn(box, putIn(box, putIn(box, NOTHING_OUT, 0, 'wheel'), 4, 'rocket'), 9, 'willow')

    // 2. Do one thing: have Kit do the others
    const full = filledIn(save, box, some)

    // 3. Check: yours have not moved, and the whole box has gone out
    expect([full[0], full[4], full[9]]).toEqual(['wheel', 'rocket', 'willow'])
    expect([...full].sort()).toEqual([...box].sort())
  })
})

describe('what people have asked for', () => {
  it('can always all be had at once, whatever year it is', () => {
    // 1. Set up: six hundred Bonfire Nights, with five people asking on each

    // 2. Do one thing: look for an order that pleases everybody
    const found = nights.map(night => ({ night, wishes: wishesFor(night), order: anOrderFor(night) }))

    // 3. Check: there was one every time, and five different people asked
    for (const { night, wishes, order } of found) {
      expect(new Set(wishes.map(({ who }) => who)).size).toBe(5)
      expect(order, `seed ${night.seed}, day ${night.day}`).not.toBeNull()
      expect(howItWent(wishes, order!)).toBe('everybody')
    }
  })

  it('is hardly ever had by not thinking about it', () => {
    // 1. Set up: the same nights

    // 2. Do one thing: let Kit do the whole of it with his eyes shut
    const shows = nights.map(night => howItWent(wishesFor(night), filledIn(night, boxFor(night), NOTHING_OUT)))

    // 3. Check: he pleases everybody about one time in twenty, at most
    expect(shows.filter(show => show === 'everybody').length).toBeLessThan(nights.length / 20)
    expect(shows).toContain('few')
  })

  it('is different people asking for different things next year', () => {
    // 1. Set up: one village, four Novembers

    // 2. Do one thing: hear what everybody wants in each
    const years = [0, 1, 2, 3].map(year => wishesFor({ ...save, day: DAY + year * YEAR }).map(wish => wishWords(wish).words).join(' '))

    // 3. Check: no two years are the same, and asking twice in one gets the same answer
    expect(new Set(years).size).toBe(4)
    expect(wishesFor(save)).toEqual(wishesFor(save))
  })

  it('is only yes or no once it could not go the other way', () => {
    // 1. Set up: a few of each sort of wish, and orders part of the way there
    const order = (...kinds: (Kind | null)[]): Order => [...kinds, ...Array.from({ length: PLACES - kinds.length }, () => null)]
    const full: Order = ['fountain', 'wheel', 'candle', 'rocket', 'whistler', 'willow', 'crackler', 'crackler', 'wheel', 'rocket']

    // 2. Do one thing: ask whether each has been granted
    const answers = [
      isGranted({ who: 'Joyce', wants: 'first', kind: 'wheel' }, order()),
      isGranted({ who: 'Joyce', wants: 'first', kind: 'wheel' }, order('fountain')),
      isGranted({ who: 'Wren', wants: 'early', kind: 'rocket' }, order('wheel', 'candle')),
      isGranted({ who: 'Wren', wants: 'early', kind: 'rocket' }, order('wheel', 'rocket')),
      isGranted({ who: 'Bex', wants: 'before', kind: 'wheel', then: 'rocket' }, order('rocket', 'wheel')),
      isGranted({ who: 'Mags', wants: 'after-whistler', kind: 'willow' }, order('whistler')),
      isGranted({ who: 'Arthur', wants: 'never-two' }, order('wheel', 'candle')),
      isGranted({ who: 'Arthur', wants: 'never-two' }, full),
      isGranted({ who: 'Pat', wants: 'together', kind: 'crackler' }, full),
      isGranted({ who: 'Dov', wants: 'whistler-middle' }, full),
      isGranted({ who: 'Tomasz', wants: 'late', kind: 'candle' }, full),
      isGranted({ who: 'Len', wants: 'number-four', kind: 'rocket' }, full),
      isGranted({ who: 'Fitz', wants: 'last', kind: 'rocket' }, full),
    ]

    // 3. Check: nobody is told no while there is still a place for theirs
    expect(answers).toEqual([null, false, null, true, false, null, null, false, true, true, false, true, true])
  })

  it('is met by one particular firework, and it is whoever asked who says so', () => {
    // 1. Set up: a night when everybody is pleased
    const [wishes, order] = [wishesFor(save), anOrderFor(save)!]

    // 2. Do one thing: ask of each of the ten whose it was
    const whose = order.map((_, at) => whoseWasIt(wishes, order, at)).filter(who => who !== null)

    // 3. Check: nobody speaks up twice, and at least three of the five get to
    expect(new Set(whose).size).toBe(whose.length)
    expect(whose.length).toBeGreaterThanOrEqual(3)
  })
})

describe('letting them off', () => {
  it('has a colour for every one, and never the same words twice', () => {
    // 1. Set up: a full rack
    const order = filledIn(save, boxFor(save), NOTHING_OUT)

    // 2. Do one thing: see what colour each comes out, and what is said about it
    const [colours, words] = [coloursFor(save, order), wordsFor(save, order, 3)]

    // 3. Check: ten colours, and two of a kind are met with two different things
    expect(colours).toHaveLength(10)
    expect(colours[order.indexOf('willow')]).toBe('gold')
    expect(new Set(order.map((kind, at) => `${kind} ${words[at]}`)).size).toBe(10)
  })

  it('is kept half way as ten letters, and anything else it finds there is an empty rack', () => {
    // 1. Set up: an order with a gap in it
    const box = boxFor(save)
    const order = takeOut(filledIn(save, box, NOTHING_OUT), 3)

    // 2. Do one thing: write it down and read it back, and read some nonsense
    const [back, nonsense, tooMany, none] = [fromBookmark(box, asBookmark(order)), fromBookmark(box, 'hello'), fromBookmark(box, 'ssssssssss'), fromBookmark(box)]

    // 3. Check: the same order, and three empty racks
    expect(back).toEqual(order)
    expect([nonsense, tooMany, none]).toEqual([NOTHING_OUT, NOTHING_OUT, NOTHING_OUT])
  })

  it('has something to be given however it goes, and the best of them is for pleasing all five', () => {
    // 1. Set up: Bonfire Night’s set-up
    const { ends } = setUps['bonfire-night']!

    // 2. Do one thing: read what each way it can go comes with
    const gifts = Object.fromEntries(Object.entries(ends).map(([went, gives]) => [went, gives.length]))

    // 3. Check: only somebody who went home has nothing to carry, and Kit is kind about it
    expect(gifts).toEqual({ everybody: 1, most: 1, few: 1, left: 0 })
    expect(bigDayWords['bonfire-night']!.left[0]!.who).toBe('Kit')
  })
})
