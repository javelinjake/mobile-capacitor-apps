import type { StepResult } from '@ld/ingest'
import type { ContentBundle, Edition } from '@ld/undisclosed-fee-core'
import type { FeeConfig } from './config'
import type { FeeContext } from './context'
import type { AnswerKindSpec, SportPack } from './pack'
import { inBatches } from '@ld/ingest'
import { ANY_ROLE } from '@ld/undisclosed-fee-core'
import { defineConfig } from './config'
import { definePack } from './pack'
import { EDITOR } from './steps/verify'

// A sport whose questions are written or generated outside the pipeline, as a content bundle (rugby's hand-written
// seed, motorsport's generator). Its people are the seed's; its questions come in as a person's, approved, with the
// shares the bundle gives pinned. From there review, scheduling and export are the same as football's.

/** Questions that came from the bundle. No template builds or rebuilds them. */
export const SEED_TEMPLATE = 'seed'

/** The numbers for a sport with no fact sources: the seed's fame, and football's rules for any question written later. */
export function bundleConfig(edition: Edition): FeeConfig {
  const perDay = edition.config.questionsPerDay
  return defineConfig({
    sources: {
      seed: { enabled: true, trust: 3 },
      lists: { enabled: true, trust: 3 },
    },
    verification: { minSources: 1 },
    fame: { priority: ['seed'], floor: 100, ceilingQuantile: 0.999 },
    pageviews: { maxLookups: 0 },
    gate: { minAnswers: 10, obvious: { count: 1, fame: 75 }, marquee: { count: 2, share: 0.1 }, longTail: { count: 5, share: 0.01 }, easyTopFive: 80 },
    shares: { famePower: 3, relevance: { 1: 0.05, 2: 0.2, 3: 1, 4: 3, 5: 8 }, correctRate: { easy: 0.85, medium: 0.75, hard: 0.6 }, floor: 0.0001 },
    schedule: { perDay, minTopics: Math.min(3, perDay), maxListBased: 1, maxMedium: perDay, cooldownDays: 3 },
    export: { kinds: [...edition.roles.map(role => role.id), ANY_ROLE], poolMinFame: 0, poolMax: 8000, maxAliases: 6 },
  })
}

export interface BundleOptions {
  edition: Edition
  seed: ContentBundle
  dirs: SportPack['dirs']
  /** The api package that imports an export, such as `@ld/api-undisclosed-fee-rugby`. */
  api: string
  words?: SportPack['words']
  /** Changes to the starting numbers. */
  tune?: (config: FeeConfig) => void
}

/** A sport plug-in made from a content bundle. Every person is a `person` entity, whatever their role in the game. */
export function bundlePack(options: BundleOptions): SportPack {
  const { edition } = options
  const config = bundleConfig(edition)
  options.tune?.(config)
  const answerKinds: Record<string, AnswerKindSpec> = Object.fromEntries([
    ...edition.roles.map(role => [role.id, { entity: 'person', label: role.plural }]),
    [ANY_ROLE, { entity: 'person', label: 'anyone' }],
  ])
  return definePack({
    id: edition.id,
    edition,
    config,
    domain: { personKinds: ['person'], nameIsIdentity: [] },
    answerKinds,
    sources: {},
    seed: options.seed,
    seedQuestions: true,
    templates: [],
    listTemplates: {},
    dirs: options.dirs,
    api: options.api,
    afterLoad: ctx => loadSeedQuestions(ctx),
    words: { career: 'career', noCareer: 'Nothing on record.', ...options.words },
  })
}

/**
 * Puts the seed's questions in as approved, a person's, with the bundle's shares pinned. A question already there is
 * left as it is, so a change made in Studio is never undone. Run after the seed's people are loaded and matched.
 */
export async function loadSeedQuestions(ctx: FeeContext): Promise<StepResult> {
  const { seed } = ctx.pack
  const entities = new Map((await ctx.db.query<{ externalId: string, entityId: string }>(`select external_id as "externalId", entity_id as "entityId" from pipeline.entity_external_ids where source = 'seed'`))
    .map(r => [r.externalId, r.entityId]))
  const had = new Set((await ctx.db.query<{ id: string }>('select id from pipeline.questions')).map(r => r.id))
  const notes: string[] = []
  const fresh = seed.questions.filter(q => !had.has(q.id)).filter((q) => {
    const missing = q.answers.filter(a => !entities.has(a.person)).map(a => a.person)
    if (missing.length > 0)
      notes.push(`${q.id} left out: ${missing.join(', ')} not loaded. Run the seed source first.`)
    return missing.length === 0
  })
  await ctx.db.transaction(async (tx) => {
    await inBatches(tx, fresh.map(q => ({ id: q.id, template_id: SEED_TEMPLATE, slot_values: { id: q.id }, prompt: q.prompt, topic: q.topic, answer_kind: q.answerType, difficulty: q.difficulty ?? 'medium', sources: q.sources ?? [], notes: q.notes ?? null })), `insert into pipeline.questions (id, template_id, slot_values, prompt, topic, answer_kind, difficulty, status, decided_by, sources, notes, checked_at)
      select id, template_id, slot_values, prompt, topic, answer_kind, difficulty, 'approved', 'review', array(select jsonb_array_elements_text(sources)), notes, now()
      from jsonb_to_recordset($1::jsonb) as r(id text, template_id text, slot_values jsonb, prompt text, topic text, answer_kind text, difficulty text, sources jsonb, notes text)`)
    await inBatches(tx, fresh.flatMap(q => q.answers.map(a => ({ question_id: q.id, entity_id: entities.get(a.person)!, share: a.share }))), `insert into pipeline.question_answers (question_id, entity_id, manual, relevance, relevance_source, share, share_source, backed_by, verified)
      select question_id, entity_id, true, 3, 'manual', share, 'manual', $2::text[], true from jsonb_to_recordset($1::jsonb) as r(question_id text, entity_id text, share numeric)`, [[EDITOR]])
  })
  notes.forEach(ctx.log)
  ctx.log(`Seed questions: ${fresh.length} added, ${seed.questions.length - fresh.length} already here or left out.`)
  return { step: 'seed-questions', counts: { added: fresh.length }, notes }
}
