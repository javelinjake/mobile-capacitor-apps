import type { Save, Term } from '@ld/any-other-business-core'
import { MOTIONS, newSave, stand } from '@ld/any-other-business-core'
import { describe, expect, it } from 'vitest'
import { titleChoices } from '@/features/title/title-choices'

/** A save with a term in it, and only what a test cares about changed. */
function sitting(term: Partial<Term> = {}, save: Partial<Save> = {}): Save {
  const started = stand(MOTIONS, newSave(), 1)
  return { ...started, ...save, term: { ...started.term!, ...term } }
}

const words = (save: Save) => titleChoices(save).map(choice => choice.words)

describe('the buttons on the title screen', () => {
  // Nothing to carry on with yet, so there is one button.
  it('offers a new player their first term', () => {
    expect(titleChoices(newSave())).toEqual([{ action: 'new-term', words: 'Start a new term', small: 'Your first one’s free' }])
  })

  // Carrying on says exactly where they were, down to the item.
  it('says where the term was left', () => {
    const left = (term: Partial<Term>) => titleChoices(sitting(term))[0]!.small
    expect(left({ count: 42 })).toBe('March meeting, item 3')
    expect(left({ count: 40, showing: 'minutes' })).toBe('February’s minutes')
    expect(left({ count: 40, showing: 'echo' })).toBe('February’s Echo')
  })

  // The free term is one term. Starting it again half way would make it endless.
  it('only offers a new term half way through one to somebody who has paid', () => {
    expect(words(sitting())).toEqual(['Carry on'])
    expect(words(sitting({}, { bought: true }))).toEqual(['Carry on', 'Start a new term'])
  })

  // Once the free term is over, the way to another is the ballot paper. How it ended can still be read.
  it('leads to the ballot paper after the free term', () => {
    const ended = sitting({ ending: 'ducks-majority' }, { freeTermUsed: true })
    expect(titleChoices(ended).map(choice => choice.action)).toEqual(['ballot', 'see-ending'])
    expect(titleChoices({ ...ended, bought: true }).map(choice => choice.action)).toEqual(['new-term', 'see-ending'])
  })
})
