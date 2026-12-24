import type { Person, Save, Story } from '@ld/not-next-to-keith-core'
import { FEUD_PAIRS, inWords, nameOf, piecesFound, storyAbout, weddingsToNextPiece } from '@ld/not-next-to-keith-core'

export interface StoryNews {
  story: Story
  pair: readonly [Person, Person]
  found: number
  /** What to say under the first piece still to be found. */
  nextPiece: string
}

/** "Two more weddings to find out" */
function wait(weddings: number, isLast: boolean): string {
  if (isLast)
    return 'The last piece'
  const howMany = inWords(weddings)
  return `${howMany[0]!.toUpperCase()}${howMany.slice(1)} more ${weddings === 1 ? 'wedding' : 'weddings'} to find out`
}

/** How far through somebody's story the player is, or nothing if that person has no feud. */
export function newsAbout(person: Person, save: Save): StoryNews | null {
  const story = storyAbout(person)
  if (!story)
    return null
  const together = save.feuds[story.id] ?? 0
  const found = piecesFound(together)
  return {
    story,
    pair: FEUD_PAIRS[story.id],
    found,
    nextPiece: wait(weddingsToNextPiece(together), found === story.pieces.length - 1),
  }
}

/** Whether a story can be told yet: both of them have to have been met. */
export function canTell(news: StoryNews, save: Save): boolean {
  return news.pair.every(person => save.met.includes(person))
}

/** Who still has to turn up before a story starts. */
export function waitingFor(news: StoryNews, save: Save): string {
  return news.pair.filter(person => !save.met.includes(person)).map(nameOf).join(' and ')
}
