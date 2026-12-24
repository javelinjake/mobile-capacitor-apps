import type { Wedding } from '../types'

/** Weddings written by a person, not the maker. They go through the same check as every other one. */

/** The very first wedding. Everyone is seated but Keith, so there is one thing to do: drag him well away from Jean. */
export const FIRST: Wedding = {
  id: 'first',
  seats: 6,
  couple: ['chloe', 'marcus'],
  guests: ['keith', 'jean', 'nan', 'mo'],
  features: { cake: [2, 3] },
  clues: [
    { kind: 'atFeature', a: 'nan', feature: 'cake', words: 'Nan needs to see the cake' },
    { kind: 'apart', a: 'keith', b: 'jean', words: 'Keith can’t sit next to Auntie Jean' },
    { kind: 'together', a: 'jean', b: 'marcus', words: 'Jean wants to be next to Marcus' },
    { kind: 'apart', a: 'keith', b: 'chloe', words: 'Keith can’t sit next to Chloe' },
  ],
  answer: ['chloe', 'marcus', 'jean', 'nan', 'keith', 'mo'],
  hints: [
    { about: 'keith', title: 'One chair, one Keith', says: 'That’s the only chair left, love. And it’s nowhere near Jean.', clues: [1, 3], chairs: [4] },
  ],
  rounds: 1,
  seated: ['jean', 'nan', 'mo'],
}

/** The second. Everyone starts standing, and one clue is about somebody's left. */
export const SECOND: Wedding = {
  id: 'second',
  seats: 6,
  couple: ['bev', 'tony'],
  guests: ['keith', 'jean', 'nan', 'pat'],
  features: { cake: [2, 3], kitchen: [4] },
  clues: [
    { kind: 'leftOf', a: 'jean', b: 'tony', words: 'Jean always sits on Tony’s left' },
    { kind: 'atFeature', a: 'nan', feature: 'cake', words: 'Nan needs to see the cake' },
    { kind: 'notAtFeature', a: 'keith', feature: 'kitchen', words: 'Keep Keith away from the kitchen' },
  ],
  answer: ['bev', 'tony', 'jean', 'nan', 'pat', 'keith'],
  hints: [
    { about: 'jean', title: 'Which side is left?', says: 'Everybody’s facing the middle, so Tony’s left is the next chair clockwise.', clues: [0], chairs: [2] },
    { about: 'nan', title: 'Two chairs with cake', says: 'I need the cake, and Jean’s already in one of those chairs.', clues: [0, 1], chairs: [2, 3] },
    { about: 'keith', title: 'Two chairs, two guests', says: 'Keith can’t have the kitchen. So who’s that chair for?', clues: [2], chairs: [4, 5] },
    { about: 'pat', title: 'Two chairs, two guests', says: 'Keith can’t have the kitchen. Pat hasn’t asked for anything. Typical Pat.', clues: [2], chairs: [4, 5] },
  ],
  rounds: 1,
}

/** Christmas Eve 2026: the table worked through in the build spec, and the one in every design. */
export const CHRISTMAS_EVE: Wedding = {
  id: '2026-12-24',
  seats: 8,
  couple: ['priya', 'tom'],
  guests: ['keith', 'jean', 'nan', 'mo', 'dev', 'sofia'],
  features: { cake: [3, 4], kitchen: [5], speaker: [6] },
  clues: [
    { kind: 'apart', a: 'keith', b: 'jean', words: 'Keith can’t sit next to Auntie Jean' },
    { kind: 'atFeature', a: 'nan', feature: 'cake', words: 'Nan needs to see the cake' },
    { kind: 'opposite', a: 'mo', b: 'dev', words: 'Mo sits opposite Dev' },
    { kind: 'apart', a: 'sofia', b: 'nan', words: 'Sofia and Nan have had words' },
    { kind: 'notAtFeature', a: 'keith', feature: 'kitchen', words: 'Keep Keith away from the kitchen' },
    { kind: 'leftOf', a: 'sofia', b: 'dev', words: 'Sofia’s bagged the chair on Dev’s left' },
  ],
  answer: ['priya', 'tom', 'mo', 'keith', 'nan', 'jean', 'dev', 'sofia'],
  hints: [
    { about: 'dev', title: 'Room for two', says: 'Sofia’s on Dev’s left. If either of them’s by the cake, I’m stuck beside Sofia or I’ve no cake at all.', clues: [1, 3, 5], chairs: [2, 3, 4, 6] },
    { about: 'sofia', title: 'Dev’s left', says: 'We’re all facing the middle, so Dev’s left is the next chair clockwise.', clues: [5], chairs: [6, 7] },
    { about: 'mo', title: 'Straight across', says: 'Find Dev, then look straight across the table. That’s where the argument goes.', clues: [2], chairs: [2, 6] },
    { about: 'jean', title: 'Three chairs, three guests', says: 'I need the cake. Keith can’t have the kitchen. So who gets the chair by the kitchen?', clues: [1, 4], chairs: [3, 4, 5] },
    { about: 'keith', title: 'Somebody in the middle', says: 'Keith and Jean need somebody between them. That’ll be me, then.', clues: [0, 1], chairs: [3, 4] },
    { about: 'nan', title: 'Somebody in the middle', says: 'Keith and Jean need somebody between them. That’ll be me, then.', clues: [0, 1], chairs: [3, 4] },
  ],
  rounds: 1,
}

export const BY_HAND: readonly Wedding[] = [FIRST, SECOND, CHRISTMAS_EVE]
