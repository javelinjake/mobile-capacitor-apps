import { echoOf, ending, MOTIONS, newSave, stand } from '@ld/any-other-business-core'
import { describe, expect, it } from 'vitest'
import { leftBehind, wordsOfEcho, wordsOfEnding } from '@/lib/share/front-page'

const meters = { residents: 50, budget: 50, echo: 50, ducks: 50 }
const term = {
  ...stand(MOTIONS, newSave(), 1).term!,
  count: 44,
  decisions: [{ motion: 'lake', regular: 'gerald', side: 'yes', after: { ...meters, ducks: 75 } }] as const,
}

describe('the front page that gets shared', () => {
  // The picture says the same as the screen, with the paper’s two small stories at the bottom.
  it('carries the front page as it was', () => {
    const echo = echoOf(MOTIONS, { ...term, count: 4, decisions: [...term.decisions, ...term.decisions, ...term.decisions, ...term.decisions] })
    const words = wordsOfEcho(echo)
    expect(words.headline).toBe(echo.headline)
    expect(words.small.map(story => story.title)).toEqual([echo.side.title, 'Weather'])
  })

  // An ending is news too: how long they lasted and what they left, in place of the weather.
  it('turns an ending into a front page', () => {
    const words = wordsOfEnding(ending('ducks-majority'), { ...term, decisions: [], facts: ['statue', 'lake'] })
    expect(words).toMatchObject({ id: 'ending-ducks-majority', month: 'March', headline: 'The ducks have a majority' })
    expect(words.small).toEqual([{ title: 'In the chair', text: '11 months.' }, { title: 'Left behind', text: 'One lake.' }])
  })

  // Plenty of chairs change nothing at all.
  it('has something to say about a chair who left nothing', () => {
    expect(leftBehind({ ...term, decisions: [], facts: [] })).toBe('Nothing much')
  })
})
