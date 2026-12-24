import type { Clue, ClueKind, Feature, PairKind } from '../types'
import { GAME } from '../config'
import { FEATURE_NAMES, nameOf } from './people'

/**
 * How the family says each kind of clue. {a} and {b} are filled in by the maker, which drops any version that comes
 * out longer than a line. Three rules for adding one:
 * 1. It has only one meaning. Tapping a clue always shows the plain version from `plainMeaning`.
 * 2. It fits in 38 characters with the names in.
 * 3. No jokes about looks, weight, faith, money or where anyone is from. Everybody's petty, nobody's a punchline.
 */
export const PAIR_WORDING: Record<PairKind, readonly string[]> = {
  apart: [
    '{a} can’t sit next to {b}',
    '{a} and {b} have had words',
    'Not {a} beside {b}. Not again.',
    '{a} won’t sit beside {b}',
    'Anyone but {a} next to {b}',
    '{a} next to {b}? No, thank you.',
    '{a}’s not sitting next to {b}',
    'Don’t put {a} beside {b}',
  ],
  together: [
    '{a} won’t sit anywhere without {b}',
    '{a}’s promised to sit with {b}',
    '{a} wants to be next to {b}',
    '{a} and {b} side by side, please',
    '{a}’s saving the next chair for {b}',
    'Put {a} right beside {b}',
    '{a} and {b}, elbow to elbow',
    '{a} has to be beside {b}',
  ],
  opposite: [
    '{a} sits opposite {b}',
    '{a} wants {b} straight across the table',
    '{a} wants to face {b}',
    '{a} and {b}, face to face',
    '{a} straight across from {b}',
    'Put {a} opposite {b}, so they can talk',
    '{a} has to be opposite {b}',
  ],
  leftOf: [
    '{a}’s bagged the chair on {b}’s left',
    '{b} hears better with {a} on the left',
    '{a} always sits on {b}’s left',
    'On {b}’s left, that’s {a}’s chair',
    '{b} wants {a} on the left',
    '{a} goes on {b}’s left',
    '{b}’s left-hand side is for {a}',
  ],
  oneBetween: [
    'One person between {a} and {b}',
    '{a}, then somebody, then {b}',
    '{a} and {b}, one in the middle',
    'Somebody sits between {a} and {b}',
    '{a} and {b} want one referee between',
    'Just one chair between {a} and {b}',
    'One guest in between {a} and {b}',
  ],
}

export const PLACE_WORDING: Record<'atFeature' | 'notAtFeature', Record<Feature, readonly string[]>> = {
  atFeature: {
    cake: [
      '{a} needs to see the cake',
      '{a} wants to be by the cake',
      '{a}’s sitting by the cake. No arguing.',
      'Put {a} by the cake',
      '{a} has promised to guard the cake',
      '{a}’s on cake duty, so by the cake',
    ],
    kitchen: [
      '{a} wants to be by the kitchen',
      'Put {a} by the kitchen',
      '{a} needs a chair by the kitchen',
      '{a}’s sitting by the kitchen',
      '{a} likes to be near the kitchen',
      '{a} has to be by the kitchen',
    ],
    speaker: [
      '{a} wants to be by the speaker',
      'Put {a} by the speaker',
      '{a} likes it loud, so by the speaker',
      '{a}’s in charge of the speaker',
      '{a} needs to be near the speaker',
      '{a}’s sitting by the speaker',
    ],
    door: [
      '{a} wants the chair by the door',
      '{a} has an early train, so the door',
      'Put {a} by the door',
      '{a}’s leaving early, so by the door',
      '{a} needs some air, so by the door',
      '{a} wants to be near the door',
    ],
  },
  notAtFeature: {
    cake: [
      'Keep {a} away from the cake',
      'Don’t put {a} by the cake',
      'Anywhere but the cake for {a}',
      '{a} can’t be by the cake',
      '{a} won’t sit by the cake',
      '{a} and the cake? Best not.',
    ],
    kitchen: [
      'Keep {a} away from the kitchen',
      'Don’t put {a} by the kitchen',
      'Anywhere but the kitchen for {a}',
      '{a} can’t be by the kitchen',
      '{a} won’t sit by the kitchen',
      '{a} and the kitchen? Best not.',
    ],
    speaker: [
      'Keep {a} away from the speaker',
      'Don’t put {a} by the speaker',
      'Anywhere but the speaker for {a}',
      '{a} can’t hear a thing by the speaker',
      '{a} won’t sit by the speaker',
      '{a} and the speaker? Best not.',
    ],
    door: [
      'Keep {a} away from the door',
      'Don’t put {a} by the door',
      'Anywhere but the door for {a}',
      '{a} can’t be by the door',
      '{a} won’t sit by the door',
      '{a} feels the draught by the door',
    ],
  },
}

interface PersonalWording { clue: Clue, words: readonly string[] }

/** Lines only certain people would say. The maker uses these ahead of the general ones. */
export const PERSONAL_WORDING: readonly PersonalWording[] = [
  {
    clue: { kind: 'apart', a: 'keith', b: 'jean' },
    words: ['Keith can’t sit next to Auntie Jean', 'Keith and Auntie Jean have had words', 'Not Keith beside Jean. Not since 2009.'],
  },
  { clue: { kind: 'apart', a: 'sofia', b: 'nan' }, words: ['Sofia and Nan have had words', 'Sofia’s hat can’t go next to Nan'] },
  { clue: { kind: 'apart', a: 'bev', b: 'ray' }, words: ['Bev’s not sitting next to Ray', 'Bev next to Ray? She’d rather not.'] },
  { clue: { kind: 'apart', a: 'mo', b: 'dev' }, words: ['Mo and Dev can’t sit side by side'] },
  { clue: { kind: 'opposite', a: 'mo', b: 'dev' }, words: ['Mo sits opposite Dev', 'Mo wants Dev straight across the table'] },
  { clue: { kind: 'oneBetween', a: 'bev', b: 'ray' }, words: ['Bev and Ray want one referee between', 'One person between Bev and Ray'] },
  { clue: { kind: 'atFeature', a: 'nan', feature: 'cake' }, words: ['Nan needs to see the cake'] },
  { clue: { kind: 'atFeature', a: 'tony', feature: 'door' }, words: ['Tony has a taxi at ten, so the door'] },
  { clue: { kind: 'notAtFeature', a: 'keith', feature: 'kitchen' }, words: ['Keep Keith away from the kitchen'] },
  { clue: { kind: 'notAtFeature', a: 'keith', feature: 'speaker' }, words: ['Don’t let Keith near the speaker'] },
  { clue: { kind: 'together', a: 'chloe', b: 'marcus' }, words: ['Chloe wants to be next to Marcus', 'Chloe and Marcus, elbow to elbow'] },
]

/** Whether two clues say the same thing. Left of is the only pair clue that reads differently the other way round. */
export function sameClue(one: Clue, other: Clue): boolean {
  if (one.kind !== other.kind)
    return false
  if ('feature' in one || 'feature' in other)
    return 'feature' in one && 'feature' in other && one.a === other.a && one.feature === other.feature
  const sameWay = one.a === other.a && one.b === other.b
  const otherWay = one.kind !== 'leftOf' && one.a === other.b && one.b === other.a
  return sameWay || otherWay
}

function fillIn(words: string, clue: Clue): string {
  const withA = words.replaceAll('{a}', nameOf(clue.a))
  return 'b' in clue ? withA.replaceAll('{b}', nameOf(clue.b)) : withA
}

function generalWording(clue: Clue): readonly string[] {
  return 'feature' in clue ? PLACE_WORDING[clue.kind][clue.feature] : PAIR_WORDING[clue.kind]
}

/** Every way of saying a clue that fits on a line, the personal ones first. */
export function waysToSay(clue: Clue): { personal: string[], general: string[] } {
  const personal = PERSONAL_WORDING.find(entry => sameClue(entry.clue, clue))?.words ?? []
  const fits = (words: string) => words.length <= GAME.clueLength
  return { personal: personal.filter(fits), general: generalWording(clue).map(words => fillIn(words, clue)).filter(fits) }
}

const PAIR_MEANING: Record<PairKind, string> = {
  apart: '{a} and {b} are not in neighbouring chairs.',
  together: '{a} and {b} are in neighbouring chairs.',
  opposite: '{a} and {b} are straight across the table.',
  leftOf: '{a} is in the next chair clockwise from {b}.',
  oneBetween: 'Exactly one person sits between {a} and {b}.',
}

/** The plain version of a clue, with no jokes in it. Shown whenever a clue is tapped. */
export function plainMeaning(clue: Clue): string {
  if (!('feature' in clue))
    return fillIn(PAIR_MEANING[clue.kind], clue)
  const place = FEATURE_NAMES[clue.feature]
  return clue.kind === 'atFeature'
    ? `${nameOf(clue.a)} is in a chair near ${place}.`
    : `${nameOf(clue.a)} is not in a chair near ${place}.`
}

/** How many ways there are to say each kind, for the test that keeps it at six or more. */
export function wordingCount(kind: ClueKind, feature?: Feature): number {
  if (kind === 'atFeature' || kind === 'notAtFeature')
    return PLACE_WORDING[kind][feature ?? 'cake'].length
  return PAIR_WORDING[kind].length
}
