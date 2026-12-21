import type { ContentBundle, Person, Question } from '@ld/undisclosed-fee-core'
import type { Facts } from './facts'
import type { Entity } from './pool'
import type { Difficulty } from './shares'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { personShort, validateContent } from '@ld/undisclosed-fee-core'
import { motorsport } from '@ld/undisclosed-fee-core/editions/motorsport'
import { BOSSES } from './bosses'
import { readFame } from './fame'
import { LIST_PAGES } from './pages'
import { Pool } from './pool'
import { MATCHDAYS, QUESTIONS, SEASONS } from './questions'
import { SHARES, sharesFor } from './shares'

// Writes `data/{people,questions,matchdays}.json` from `facts.json` and `fame.json`, offline, and stops on anything the
// import would reject.
//
//   pnpm --filter @ld/undisclosed-fee-motorsport-content build:seed

const here = import.meta.dirname
const facts = JSON.parse(readFileSync(path.join(here, 'facts.json'), 'utf8')) as Facts
const pool = new Pool(facts, readFame())
for (const warning of pool.warnings)
  console.warn(`  ${warning}`)

/** Hand-set one-word names, where the surname alone would be wrong or would clash ("Nelsinho" for Piquet Jr.). */
const ALIASES: Record<string, string[]> = {
  'Nelson Piquet Jr.': ['Nelsinho'],
  'Zhou Guanyu': ['Zhou'],
}

// Fame, 1 to 100 within each kind, from the number of Wikipedia editions with an article on the answer.
const most = new Map<string, number>()
for (const entity of pool.entities.values())
  most.set(entity.kind, Math.max(most.get(entity.kind) ?? 0, entity.editions))
const fameOf = (entity: Entity) => Math.max(1, Math.round(100 * Math.log1p(entity.editions) / Math.log1p(most.get(entity.kind) || 1)))

const wins = new Map<string, number>()
for (const race of pool.races) {
  for (const winner of race.winners)
    wins.set(winner, (wins.get(winner) ?? 0) + 1)
}
const teamWins = new Map<string, number>()
const held = new Map<string, number>()
for (const race of pool.races) {
  teamWins.set(race.team, (teamWins.get(race.team) ?? 0) + 1)
  held.set(race.circuit, (held.get(race.circuit) ?? 0) + 1)
}
function weight(entity: Entity): number {
  const fame = fameOf(entity)
  if (entity.kind === 'team')
    return fame * (1 + SHARES.teamWinBoost * Math.sqrt(teamWins.get(entity.id) ?? 0))
  if (entity.kind === 'circuit')
    return fame * (1 + SHARES.heldBoost * Math.sqrt(held.get(entity.id) ?? 0))
  if (entity.kind === 'boss') {
    const boss = BOSSES.find(b => b.name === entity.name)
    return boss?.tenures.some(t => t.to >= SHARES.recentFrom) ? fame * SHARES.recentBossBoost : fame
  }
  if (entity.kind !== 'driver')
    return fame
  const titles = pool.drivers.get(entity.id)?.titles ?? 0
  return fame * (1 + SHARES.titleBoost * titles + SHARES.winBoost * Math.sqrt(wins.get(entity.id) ?? 0))
}

const revision = new Map(facts.sources.map(source => [source.title, source.revid]))
const listTitle = new Map<string, string>(Object.values(LIST_PAGES).map(title => [title, title]))
function sourceUrl(title: string): string {
  if (title === SEASONS)
    return `https://en.wikipedia.org/wiki/${encodeURIComponent(LIST_PAGES.winners.replace(/ /g, '_'))}`
  const answered = listTitle.get(title) ?? title
  const found = facts.sources.find(source => source.title === answered || source.title.replace(' World Championship', ' season') === answered)
  const revid = found ? revision.get(found.title) : undefined
  const name = encodeURIComponent((found?.title ?? answered).replace(/ /g, '_'))
  return revid ? `https://en.wikipedia.org/w/index.php?title=${name}&oldid=${revid}` : `https://en.wikipedia.org/wiki/${name}`
}

const questions: Question[] = QUESTIONS.map((def) => {
  const ids = [...new Set(def.answers(pool))]
  if (ids.length === 0)
    throw new Error(`question ${def.id} has no answers`)
  const entities = ids.map(id => pool.entity(id))
  for (const entity of entities) {
    if (entity.kind !== def.answerType)
      throw new Error(`question ${def.id} asks for a ${def.answerType} but ${entity.name} is a ${entity.kind}`)
  }
  const shares = sharesFor(entities.map(weight), def.difficulty as Difficulty)
  const answers = entities.map((entity, i) => ({ person: entity.id, share: shares[i]! })).sort((a, b) => b.share - a.share || a.person.localeCompare(b.person))
  const seasonNote = def.sources.includes(SEASONS) ? ' Counted from each season\'s Wikipedia page; the revisions are in generator/facts.json.' : ''
  return { id: def.id, prompt: def.prompt, topic: def.topic, answerType: def.answerType, difficulty: def.difficulty, answers, sources: def.sources.map(sourceUrl), notes: def.notes + seasonNote }
})

// People: every driver, team, circuit and boss, so a wrong answer can be picked as easily as a right one. Names
// under three letters (the 1960s "RE") cannot be found by typing, so they are left out unless a question needs them.
const answering = new Set(questions.flatMap(q => q.answers.map(a => a.person)))
const people: Person[] = [...pool.entities.values()].filter(entity => entity.name.length >= 3 || answering.has(entity.id)).map(entity => ({
  id: entity.id,
  name: entity.name,
  aliases: [...new Set([...(ALIASES[entity.name] ?? []), ...entity.aliases])],
  kind: entity.kind,
  fame: fameOf(entity),
}))
const byId = new Map(people.map(person => [person.id, person]))

// Two drivers with one name (Jacques Villeneuve and his uncle): the less famous is told apart by his article's
// disambiguation, "Jacques Villeneuve (born 1953)", so the suggestions show two different names.
const named = new Map<string, Person[]>()
for (const person of people)
  named.set(`${person.kind}:${person.name}`, [...(named.get(`${person.kind}:${person.name}`) ?? []), person])
for (const same of named.values()) {
  for (const person of same.sort((a, b) => b.fame - a.fame).slice(1)) {
    const note = pool.entity(person.id).article.match(/\(([^)]*)\)$/)?.[1]
    if (!note)
      throw new Error(`two ${person.kind}s are called ${person.name}; tell them apart in build.ts`)
    // Still said by surname in story cards, not "1953)".
    person.aliases.push(personShort(person, motorsport.roles))
    person.name = `${person.name} (${note.match(/born \d{4}/)?.[0] ?? note})`
  }
}

// Two answers to one question said the same way ("Hill", "Schumacher"): the better known keeps the surname, the
// other is said by first name ("Damon" and "Graham" when the better known is Damon, by the numbers).
for (const question of questions) {
  const said = new Map<string, Person>()
  const ranked = question.answers.map(a => byId.get(a.person)!).sort((a, b) => b.fame - a.fame)
  for (const person of ranked) {
    const short = personShort(person, motorsport.roles).toLowerCase()
    const first = said.get(short)
    if (!first) {
      said.set(short, person)
      continue
    }
    const given = person.name.split(' ')[0]!
    if (given.toLowerCase() === personShort(first, motorsport.roles).toLowerCase() || person.aliases.length > 0)
      throw new Error(`question ${question.id}: ${first.name} and ${person.name} are both said "${short}"; add an alias in build.ts`)
    person.aliases.unshift(given)
    said.set(given.toLowerCase(), person)
  }
}

const bundle: ContentBundle = {
  people: people.sort((a, b) => a.kind.localeCompare(b.kind) || b.fame - a.fame || a.name.localeCompare(b.name)),
  questions,
  matchdays: MATCHDAYS.map((ids, i) => ({ slot: i + 1, questions: ids })),
}
const problems = validateContent(bundle, motorsport)
if (problems.length > 0)
  throw new Error(`The content would not import:\n${problems.join('\n')}`)

const note = 'Generated by generator/build.ts from Wikipedia (CC BY-SA 4.0) and Wikidata. Do not edit by hand.'
const write = (file: string, value: object) => writeFileSync(path.join(here, '../data', file), `${JSON.stringify({ note, ...value }, null, 2)}\n`)
write('people.json', { people: bundle.people })
write('questions.json', { questions: bundle.questions })
write('matchdays.json', { matchdays: bundle.matchdays })
console.log(`${bundle.people.length} people, ${bundle.questions.length} questions, ${bundle.matchdays.length} matchdays`)
for (const question of questions)
  console.log(`  ${question.id}: ${question.answers.length} answers, top ${byId.get(question.answers[0]!.person)!.name} ${question.answers[0]!.share}`)
