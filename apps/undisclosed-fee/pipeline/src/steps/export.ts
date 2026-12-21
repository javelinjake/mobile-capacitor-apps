import type { StepResult } from '@ld/ingest'
import type { ContentBundle, Person, PersonKind, Question, Topic } from '@ld/undisclosed-fee-core'
import type { FeeContext } from '../context'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { freeId, matchKey } from '@ld/ingest'
import { validateContent } from '@ld/undisclosed-fee-core'
import { careerRelations, entityKindOf } from '../pack'
import { answersWhere, questionsWhere } from './questions'

// `role` is what a person who added someone by hand said they are; the data cannot say for someone it has no facts on.
interface Human { id: string, name: string, aliases: string[], fame: number | null, seedId: string | null, seedKind: PersonKind | null, role: PersonKind | null, relations: string[], pendingSeed: boolean }

const READY = `q.status in ('approved', 'scheduled', 'used')`

/**
 * The content bundle: every exportable question, a pool of people much larger than the answers, and the dated
 * matchdays. People already in the game keep their ids, names and kind.
 */
export async function buildBundle(ctx: FeeContext, seed: ContentBundle): Promise<{ bundle: ContentBundle, notes: string[], held: number }> {
  const { export: rules } = ctx.config
  const notes: string[] = []
  const all = await questionsWhere(ctx.db, READY)
  const ready = all.filter(q => rules.kinds.includes(q.answerKind))
  const answers = await answersWhere(ctx.db, READY)
  const answered = new Set(ready.flatMap(q => (answers.get(q.id) ?? []).map(a => a.entityId)))

  // A person's role in the game is the first of the edition's roles their facts make them: someone who played is a player.
  const { pack } = ctx
  const roles = pack.edition.roles.map(role => ({ id: role.id, relations: pack.answerKinds[role.id]?.relations ?? [] }))
  const roleOf = (h: Human) => roles.find(role => role.relations.some(r => h.relations.includes(r)))?.id ?? null
  const humans = await ctx.db.query<Human>(`select e.id, e.name, e.aliases, coalesce(e.fame_override, e.fame) as fame, e.meta->>'seedId' as "seedId", e.meta->>'seedKind' as "seedKind", e.meta->>'role' as role,
    array(select distinct f.relation from pipeline.facts f where f.subject_id = e.id and f.relation = any($1::text[])) as relations,
    exists (select 1 from pipeline.match_review m where m.candidate_id = e.id and m.source = 'seed' and m.status = 'pending') as "pendingSeed"
    from pipeline.entities e where e.kind = any($2::text[]) order by coalesce(e.fame_override, e.fame) desc nulls last, e.id`, [careerRelations(pack), [...new Set(roles.map(role => entityKindOf(pack, role.id)))]])

  const seeded = new Map(seed.people.map(p => [p.id, p]))
  const people = new Map<string, Person>(seed.people.map(p => [p.id, { ...p }]))
  const ids = new Map<string, string>()
  const aliasesFor = (name: string, aliases: string[]) => [...new Set(aliases)].filter(a => a.trim().length >= 3 && matchKey(a) !== matchKey(name)).slice(0, rules.maxAliases)

  const linked = humans.filter(h => h.seedId && seeded.has(h.seedId))
  for (const human of linked) {
    const had = people.get(human.seedId!)!
    ids.set(human.id, had.id)
    // They keep their id and kind; the name is the one held now, and the game's old one stays findable.
    const known = [...had.name === human.name ? [] : [had.name], ...had.aliases].filter(a => matchKey(a) !== matchKey(human.name))
    const more = aliasesFor(human.name, human.aliases).filter(a => !known.includes(a))
    people.set(had.id, { ...had, name: human.name, aliases: [...known, ...more].slice(0, Math.max(known.length, rules.maxAliases)) })
  }
  const pool = humans.filter(h => !ids.has(h.id) && (answered.has(h.id) || (
    (h.fame ?? 0) >= rules.poolMinFame && roleOf(h) !== null
    // Possibly one of the game's own people, who is in the pool already: one name, not two.
    && !h.pendingSeed
  )))
  const extra = [...pool.filter(h => answered.has(h.id)), ...pool.filter(h => !answered.has(h.id)).slice(0, Math.max(0, rules.poolMax - answered.size))]
  for (const human of extra) {
    const id = people.has(human.id) ? freeId(human.name, people) : human.id
    ids.set(human.id, id)
    people.set(id, { id, name: human.name, aliases: aliasesFor(human.name, human.aliases), kind: human.seedKind ?? human.role ?? roleOf(human) ?? roles[0]!.id, fame: Math.max(1, Math.min(100, human.fame ?? 1)) })
  }
  const waiting = humans.filter(h => h.pendingSeed && answered.has(h.id)).length
  if (waiting > 0)
    notes.push(`${waiting} answers may be the same person as someone already in the game: decide them under possible duplicates (Studio, or review --matches) before importing.`)

  const slotPages = new Map((await ctx.db.query<{ entity_id: string, external_id: string }>(`select entity_id, external_id from pipeline.entity_external_ids where source = 'wikidata'`)).map(r => [r.entity_id, `https://www.wikidata.org/wiki/${r.external_id}`]))
  const questions: Question[] = ready.map(q => ({
    id: q.id,
    prompt: q.prompt,
    topic: q.topic as Topic,
    answerType: q.answerKind as Question['answerType'],
    difficulty: q.difficulty ?? 'medium',
    answers: (answers.get(q.id) ?? []).map(a => ({ person: ids.get(a.entityId)!, share: a.share! })),
    sources: [...q.sources, ...q.slotEntities.flatMap(e => slotPages.get(e) ?? [])],
    ...q.notes ? { notes: q.notes } : {},
  }))
  const exported = new Set(questions.map(q => q.id))
  const matchdays: ContentBundle['matchdays'] = []
  for (const row of await ctx.db.query<{ day: string, ids: string[] }>('select day::text as day, question_ids as ids from pipeline.matchdays order by day')) {
    if (row.ids.every(id => exported.has(id)))
      matchdays.push({ day: row.day, questions: row.ids })
    else
      notes.push(`Matchday ${row.day} left out: one of its questions is no longer approved.`)
  }
  const held = all.length - ready.length
  if (held > 0)
    notes.push(`${held} approved questions held back: the game does not take their kind of answer yet.`)
  return { bundle: { people: [...people.values()], questions, matchdays }, notes, held }
}

/** Writes the three content files, only if they pass the checks the game's import makes. */
export async function exportContent(ctx: FeeContext, options: { out: string, seed: ContentBundle }): Promise<StepResult> {
  const { bundle, notes, held } = await buildBundle(ctx, options.seed)
  const problems = validateContent(bundle, ctx.pack.edition)
  if (problems.length > 0)
    throw new Error(`The export has problems, so nothing was written:\n- ${problems.slice(0, 30).join('\n- ')}${problems.length > 30 ? `\n- and ${problems.length - 30} more` : ''}`)
  mkdirSync(options.out, { recursive: true })
  for (const key of ['people', 'questions', 'matchdays'] as const)
    writeFileSync(join(options.out, `${key}.json`), `${JSON.stringify({ [key]: bundle[key] }, null, 2)}\n`)
  const counts = { people: bundle.people.length, questions: bundle.questions.length, matchdays: bundle.matchdays.length, held }
  notes.forEach(ctx.log)
  ctx.log(`Wrote ${counts.people} people, ${counts.questions} questions and ${counts.matchdays} matchdays to ${options.out}.`)
  return { step: 'export', counts, notes }
}
