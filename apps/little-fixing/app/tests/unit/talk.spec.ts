import type { Line } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { createTalk } from '@/game/talk'

const LINES: Line[] = [
  { who: null, words: 'Ida knocks, though the door is open.' },
  { who: 'Pat', words: 'You took your time.' },
  { who: null, words: 'Nobody says anything for a bit.' },
  { who: 'Ida', words: 'It was a long way down.' },
  { who: null, words: 'Pat puts the kettle on.' },
]

describe('who a talk is about', () => {
  it('is whoever is speaking, or is about to, or was the last to', () => {
    // 1. Set up: two people, and lines nobody says before, between and after them
    const talk = createTalk(() => {})
    talk.say(LINES)

    // 2. Do one thing: go through it a line at a time
    const about = LINES.map(() => {
      const now = talk.about
      talk.next()
      return now
    })

    // 3. Check: somebody to keep in the picture all the way through, and nobody once it is over
    expect(about).toEqual(['Pat', 'Pat', 'Ida', 'Ida', 'Ida'])
    talk.say([{ who: null, words: 'Click. It’s in.' }])
    expect(talk.about).toBeNull()
  })
})
