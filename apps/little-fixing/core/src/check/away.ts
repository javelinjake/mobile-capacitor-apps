import type { Part } from '../rules/types'
import type { Said } from './words'
import { canShow } from '../bench/mistakes'
import { AWAY_JOBS, LETTERS_IN_A_LAP } from '../rules/away'
import { find } from '../rules/items'
import { village } from '../rules/village'
import { ANOTHER_GO, awayJobs, awayPlaces, sinceThen } from '../story/away'

/** The letters from away: as many places as things, a postcard for however one comes out, and no two alike one after the other. */
export function checkAway(ids: readonly string[] = AWAY_JOBS): string[] {
  const jobs = ids.map(id => find(village, id))
  const after = (index: number) => jobs[(index + 1) % jobs.length]!
  return [
    ...jobs.length === LETTERS_IN_A_LAP ? [] : [`There are ${jobs.length} things to come in a letter, and there should be ${LETTERS_IN_A_LAP}`],
    ...awayPlaces.length === LETTERS_IN_A_LAP ? [] : [`There are ${awayPlaces.length} places to write to you, and there should be ${LETTERS_IN_A_LAP}`],
    ...awayPlaces.filter(({ id }) => !sinceThen[id]).map(({ name }) => `Nobody has written what ${name} says once it knows you`),
    ...jobs.filter(({ id }) => !awayJobs[id]).map(({ name }) => `${name} comes in a letter, and nobody has written it`),
    ...Object.keys(awayJobs).filter(id => !ids.includes(id)).map(id => `“${id}” has a letter, and is not in rules/parts/away.json`),
    ...jobs.flatMap((part, index) => alike(part, after(index)).map(what => `${part.name} and ${after(index).name} come one after the other, and ${what}`)),
    ...jobs.filter(({ skills = [] }) => skills.length === 0).map(({ name }) => `${name} comes in a letter, and asks for nothing at the bench`),
    ...jobs.flatMap(noPostcard),
  ]
}

function alike(one: Part, other: Part): string[] {
  const shared = (one.skills ?? []).filter(skill => other.skills?.includes(skill))
  return [
    ...one.plastic === other.plastic ? [`are both ${one.plastic}`] : [],
    ...shared.map(skill => `both ask for “${skill}”`),
  ]
}

function noPostcard(part: Part): string[] {
  const written = awayJobs[part.id]?.mistakes ?? {}
  return canShow(part).filter(showing => showing !== 'droops' && !written[showing]).map(showing => `${part.name} has no postcard for when it is ${showing}`)
}

/** Everything there is to read in one, whichever goes with which. The clues are read with the parts. */
export function inTheLetters(): Said[] {
  const each = (from: string, words: readonly string[]): Said[] => words.map(one => ({ from, words: one }))
  return [
    ...awayPlaces.flatMap(({ id, name, writers, hello, bye, extra }) => each(id, [name, ...writers, hello, bye, extra])),
    ...Object.entries(sinceThen).flatMap(([id, words]) => each(id, Object.values(words))),
    ...Object.entries(awayJobs).flatMap(([id, { causes, works, wrong, mistakes, ...rest }]) => each(id, [...Object.values(rest), ...causes, ...works, wrong, ...Object.values(mistakes)])),
    ...each('a postcard', [ANOTHER_GO]),
  ]
}
