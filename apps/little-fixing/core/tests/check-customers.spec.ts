import type { Customer } from '../src/story/types'
import { describe, expect, it } from 'vitest'
import { checkCustomers, seemsLike } from '../src/check/customers'
import { checkPresents, hintsAt } from '../src/check/presents'
import { CUSTOMER_KINDS } from '../src/rules/haggling'
import { wishers, wishOf } from '../src/rules/presents'
import { village } from '../src/rules/village'
import { customers, villageStories } from '../src/story'
import { presentWords } from '../src/story/presents'

const everywhere = [customers, ...Object.values(villageStories).map(story => story.customers ?? [])]

describe('the check on customers', () => {
  it('finds that every one of them points at one kind, and at the right one', () => {
    // 1. Set up: everybody who ever stops, at home and down the line
    const all = everywhere.flat()

    // 2. Do one thing: guess what each is after, by their words and how they stand
    const wrong = all.filter(customer => seemsLike(customer).join() !== customer.kind)

    // 3. Check: never wrong, never two at once, and there are several of every kind
    expect(wrong.map(({ id }) => id)).toEqual([])
    expect(checkCustomers(all)).toEqual([])
    expect(CUSTOMER_KINDS.map(kind => customers.filter(customer => customer.kind === kind).length)).toEqual([8, 8, 8, 8])
  })

  it('says so when somebody could be after two things, or gives nothing away', () => {
    // 1. Set up: somebody who asks the price and whose it was, somebody who says nothing, and somebody who only gives it away in words
    const customer = (id: string, says: string, does: string): Customer => ({ id, name: 'Len', kind: 'neighbour', says, does, best: '', other: '' })
    const muddled = [
      customer('both', 'How much is it, and whose was it?', 'He’s turned it over.'),
      customer('neither', 'Nice evening.', 'He’s looking at the sea.'),
      customer('still', 'Whose was it?', 'He’s looking at the sea.'),
    ]

    // 2. Do one thing: check each
    const found = muddled.map(one => checkCustomers([one]))

    // 3. Check: each is told what is wrong with it
    expect(found[0]).toEqual(['both at the stall seems like neighbour and bargain, and should be neighbour'])
    expect(found[1]![0]).toMatch(/^neither at the stall seems like nobody the check knows/)
    expect(found[2]).toEqual(['still at the stall is neighbour, and you could not tell from how they stand: “He’s looking at the sea.”'])
  })
})

describe('the check on presents', () => {
  it('finds that what each person lets slip points at one thing, in one look', () => {
    // 1. Set up: all twenty
    const people = wishers(village)

    // 2. Do one thing: work out from the hint alone what each would love
    const guessed = people.map((who) => {
      const { designs, finishes } = hintsAt(presentWords[who]!.hint)
      return { design: designs.join(), in: finishes.join() }
    })

    // 3. Check: right every time, and the whole check has nothing to say
    expect(guessed).toEqual(people.map(who => ({ design: wishOf(village, who)!.design, in: wishOf(village, who)!.in ?? '' })))
    expect(checkPresents(village)).toEqual([])
  })

  it('says so when nobody would love a thing, or somebody would love nothing', () => {
    // 1. Set up: a village where Joyce wants what Len wants
    const wants = { ...village.presents.wants, Joyce: village.presents.wants.Len! }

    // 2. Do one thing: check it
    const found = checkPresents({ ...village, presents: { ...village.presents, wants } })

    // 3. Check: the bee is nobody’s, and the tram is two people’s
    expect(found).toEqual(expect.arrayContaining(['bee should be what exactly one person would love', 'tiny-tram should be what exactly one person would love']))
  })

  it('says so when there is a drawing that nothing in the game gives you', () => {
    // 1. Set up: a village where the side quest that gives you the second place cup gives you stamps
    const cup = village.quests.list.find(({ gives }) => 'design' in gives && gives.design === 'second-place-cup')!
    const list = village.quests.list.map(quest => quest === cup ? { ...quest, gives: { stamps: 3 } } : quest)

    // 2. Do one thing: check it
    const found = checkPresents({ ...village, quests: { ...village.quests, list } })

    // 3. Check: the cup could never be made, and it says which it is
    expect(found).toEqual(['nothing gives you the drawing of second-place-cup'])
  })
})
