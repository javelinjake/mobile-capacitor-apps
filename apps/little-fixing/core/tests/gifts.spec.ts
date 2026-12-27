import type { Reward } from '../src/rules/quests'
import { describe, expect, it } from 'vitest'
import { village } from '../src/rules/village'
import { partWords } from '../src/story/parts'
import { given } from '../src/story/quests/gifts'

describe('what you are given', () => {
  it('has words of its own for each plastic, since a good big day gives you four spools one after another', () => {
    // 1. Set up: a spool of every plastic there is
    const gifts: Reward[] = village.plastics.map(({ id }) => ({ spool: id }))

    // 2. Do one thing: be given all of them by Sunita
    const said = gifts.flatMap(gift => given('Sunita', gift)).map(({ words }) => words.replace(/^And from Sunita, a spool of \w+\. /, ''))

    // 3. Check: nothing is said twice
    expect(new Set(said).size).toBe(village.plastics.length)
  })
})

describe('Fitz’s first prize in August', () => {
  it('is from another show, because the Marrow Show is in September, you judge it, and Fitz is always second', () => {
    // 1. Set up: what Fitz says as the cradle goes in, which is mended in August
    const { fitted } = partWords['marrow-cradle']!

    // 2. Do one thing: read it
    const said = fitted.map(({ words }) => words).join(' ')

    // 3. Check: it says which show it was
    expect(said).toMatch(/county show.*First prize/)
  })
})
