import type { Reward } from '../src/rules/quests'
import { describe, expect, it } from 'vitest'
import { cardWith } from '../src/rules/stamps-given'
import { village } from '../src/rules/village'
import { partWords } from '../src/story/parts'
import { given } from '../src/story/quests/gifts'
import { saveWith } from './save-with'

describe('what you are given', () => {
  it('has words of its own for each plastic, since a good big day gives you four spools one after another', () => {
    // 1. Set up: a spool of every plastic there is
    const gifts: Reward[] = village.plastics.map(({ id }) => ({ spool: id }))

    // 2. Do one thing: be given all of them by Sunita
    const said = gifts.flatMap(gift => given('Sunita', gift)).map(({ words }) => words.replace(/^And from Sunita, a spool of \w+\. /, ''))

    // 3. Check: nothing is said twice
    expect(new Set(said).size).toBe(village.plastics.length)
  })

  it('has Pat’s card explained the first time you are given stamps, and after that says how full it is', () => {
    // 1. Set up: two stamps from Marta, for somebody who has had none, who had some for a side quest, for a big day, and who has two on the card
    const gift: Reward = { stamps: 2 }
    const quest = village.quests.list.find(({ gives }) => 'stamps' in gives)!
    const helped = { quests: { [quest.id]: { step: quest.steps.length, day: 2, answer: quest.answers![0]! } } }
    const saves = [saveWith(), saveWith(helped), saveWith({ bigDays: { 'lantern-walk': { year: 1, went: 'dark' } } }), saveWith({ ...helped, stamps: 2 })]

    // 2. Do one thing: be given them
    const said = saves.flatMap(save => given('Marta', gift, cardWith(village, save, gift))).map(({ words }) => words.replace('And from Marta, two stamps for your post office card. ', ''))

    // 3. Check: what a card is for only once, then the number on it, and that it is full
    expect(said).toEqual(['A full card gets you a free spool.', 'That makes two. It holds four.', 'That makes two. It holds four.', 'That fills it, so the next spool’s free.'])
  })
})

describe('fitz’s first prize in August', () => {
  it('is from another show, because the Marrow Show is in September, you judge it, and Fitz is always second', () => {
    // 1. Set up: what Fitz says as the cradle goes in, which is mended in August
    const { fitted } = partWords['marrow-cradle']!

    // 2. Do one thing: read it
    const said = fitted.map(({ words }) => words).join(' ')

    // 3. Check: it says which show it was
    expect(said).toMatch(/county show.*First prize/)
  })
})
