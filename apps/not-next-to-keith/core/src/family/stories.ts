import type { Person } from '../types'
import type { FeudId } from './feuds'
import { FEUD_IDS, FEUD_PAIRS } from './feuds'

export interface StoryPiece { id: string, title: string, says: string }
export interface Story { id: FeudId, title: string, pieces: readonly StoryPiece[] }

/** Five feuds, five pieces each. A new piece turns up after a wedding with both people in it. */
export const STORIES: Record<FeudId, Story> = {
  keith: {
    id: 'keith',
    title: 'The trouble with Keith',
    pieces: [
      { id: 'keith-1', title: 'The marrow', says: 'He measured hers. Out loud.' },
      { id: 'keith-2', title: 'The caravan', says: 'She says borrowed. He says bought.' },
      { id: 'keith-3', title: 'The toast', says: 'Eleven minutes. Nobody had asked.' },
      { id: 'keith-4', title: 'The cat', says: 'It lives at his now. It chose. That’s what stings.' },
      { id: 'keith-5', title: 'What Nan knows', says: 'He sends Jean a card every year. Jean’s kept them all.' },
    ],
  },
  brothers: {
    id: 'brothers',
    title: 'Mo and Dev, 1998',
    pieces: [
      { id: 'brothers-1', title: 'The board game', says: 'Christmas 1998. One of them moved a piece.' },
      { id: 'brothers-2', title: 'The piece', says: 'A small green one. It was there, and then it was somewhere better.' },
      { id: 'brothers-3', title: 'The referee', says: 'Keith was in charge of the rules. Keith was asleep.' },
      { id: 'brothers-4', title: 'The rematch', says: 'Booked for 2004. The board’s still set up in the loft.' },
      { id: 'brothers-5', title: 'Who moved it', says: 'Nan. She was dusting. She’s waiting for the right moment.' },
    ],
  },
  fryer: {
    id: 'fryer',
    title: 'The air fryer',
    pieces: [
      { id: 'fryer-1', title: 'The divorce', says: 'Twenty minutes, one pen, no tears. They shared a lift home.' },
      { id: 'fryer-2', title: 'The list', says: 'Under “kitchen, other”. They both signed for it.' },
      { id: 'fryer-3', title: 'The handover', says: 'Alternate weekends, in the car park, with the seat belt on.' },
      { id: 'fryer-4', title: 'The chips', says: 'Ray’s are better. Bev has told nobody but Pat.' },
      { id: 'fryer-5', title: 'The birthday', says: 'He bought her a new one. She’s still keeping the old one.' },
    ],
  },
  hat: {
    id: 'hat',
    title: 'The hat',
    pieces: [
      { id: 'hat-1', title: 'The hat', says: 'It’s not negotiable. It had its own seat on the train.' },
      { id: 'hat-2', title: 'Behind the hat', says: 'Nan, three weddings running. She’s heard about the cake.' },
      { id: 'hat-3', title: 'Where it came from', says: 'A box in the loft, marked “Do not”.' },
      { id: 'hat-4', title: 'The photograph', says: '1961. Same hat. It’s Nan underneath it.' },
      { id: 'hat-5', title: 'What Nan said', says: '“It suits you, love.” She’d still like to see the cake.' },
    ],
  },
  pat: {
    id: 'pat',
    title: 'Whose side is Pat on?',
    pieces: [
      { id: 'pat-1', title: 'The question', says: 'Tony asked Pat whose side they were on. That was 2011.' },
      { id: 'pat-2', title: 'The answer', says: '“Well,” said Pat. Then the food came.' },
      { id: 'pat-3', title: 'The lift home', says: 'Pat left with Jean. In Keith’s car.' },
      { id: 'pat-4', title: 'The vote', says: 'Six for Keith, seven for Jean, and one “ooh, tricky”.' },
      { id: 'pat-5', title: 'Whose side', says: 'Pat wrote it down for Nan. Nan’s lost it. That’s what Nan says.' },
    ],
  },
}

/** How many weddings with both people in it takes to find each piece. The first comes at once, the last takes a while. */
export const PIECE_AFTER: readonly number[] = [1, 2, 4, 6, 9]

/** The story to show for somebody: their own feud, if they have one. */
export function storyAbout(person: Person): Story | undefined {
  const feud = FEUD_IDS.find(id => FEUD_PAIRS[id].includes(person))
  return feud === undefined ? undefined : STORIES[feud]
}

/** Feuds with both sides at this table. */
export function feudsAt(people: readonly Person[]): FeudId[] {
  return FEUD_IDS.filter(id => FEUD_PAIRS[id].every(person => people.includes(person)))
}

export function piecesFound(weddingsTogether: number): number {
  return PIECE_AFTER.filter(needed => weddingsTogether >= needed).length
}

/** How many more weddings with both of them until the next piece, or 0 when all five are found. */
export function weddingsToNextPiece(weddingsTogether: number): number {
  const next = PIECE_AFTER.find(needed => needed > weddingsTogether)
  return next === undefined ? 0 : next - weddingsTogether
}
