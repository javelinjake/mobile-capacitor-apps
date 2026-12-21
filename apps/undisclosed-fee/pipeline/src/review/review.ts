import type { StepResult } from '@ld/ingest'
import type { FeeContext } from '../context'
import type { AnswerRow, QuestionRow } from '../steps/questions'
import { answersWhere, questionsWhere } from '../steps/questions'
import { decide, editQuestion, removeAnswer, setRelevance } from './edit'
import { ReviewError } from './log'
import { feeFor } from './read'

export interface Terminal {
  say: (line: string) => void
  /** One line of input, or null when there is no more. */
  ask: (prompt: string) => Promise<string | null>
}

function show(ctx: FeeContext, term: Terminal, question: QuestionRow, answers: AnswerRow[]) {
  term.say(`\n${question.prompt}`)
  term.say(`  ${question.id} · ${question.topic} · ${question.difficulty ?? 'unscored'}`)
  term.say(`  Flags: ${question.flags.join(', ') || 'none'}`)
  if (question.notes)
    term.say(`  Rules: ${question.notes}`)
  question.sources.forEach(source => term.say(`  Source: ${source}`))
  term.say('    #  share  fee   fame  rel  backed by')
  answers.forEach((a, i) => {
    const fee = a.share === null ? '' : `£${feeFor(ctx.pack.edition.config.bands, a.share)}m`
    term.say(`  ${String(i + 1).padStart(3)}  ${`${((a.share ?? 0) * 100).toFixed(1)}%`.padStart(5)}  ${fee.padEnd(5)} ${String(a.fame ?? '?').padStart(4)}  ${a.relevance ?? '?'}${a.relevanceSource === 'ai' ? '*' : ' '}  ${a.backedBy.join('+') || 'nobody'}${a.verified ? '' : ' (unverified)'}  ${a.name}`)
  })
}

async function load(ctx: FeeContext, id: string) {
  return {
    question: (await questionsWhere(ctx.db, 'q.id = $1', [id]))[0]!,
    answers: (await answersWhere(ctx.db, 'q.id = $1', [id])).get(id) ?? [],
  }
}

/** Removing an answer, changing a relevance or rewording the prompt, until a blank line. */
async function edit(ctx: FeeContext, term: Terminal, id: string): Promise<void> {
  term.say('  Edit: "remove 3", "relevance 3 5", "prompt <new words>", or a blank line to finish.')
  for (;;) {
    const { answers } = await load(ctx, id)
    const line = (await term.ask('  edit> '))?.trim()
    if (!line)
      return
    const [verb, ...rest] = line.split(/\s+/)
    const answer = answers[Number(rest[0]) - 1]
    try {
      if (verb === 'remove' && answer)
        await removeAnswer(ctx, id, answer.entityId)
      else if (verb === 'relevance' && answer && /^[1-5]$/.test(rest[1] ?? ''))
        await setRelevance(ctx, id, answer.entityId, Number(rest[1]))
      else if (verb === 'prompt' && rest.length > 0)
        await editQuestion(ctx, id, { prompt: rest.join(' ') })
      else
        term.say('  Not understood.')
    }
    catch (error) {
      if (!(error instanceof ReviewError))
        throw error
      term.say(`  ${error.message}`)
    }
  }
}

/** One flagged question at a time. Every decision is saved as it is made. */
export async function reviewQuestions(ctx: FeeContext, term: Terminal): Promise<StepResult> {
  const queue = await questionsWhere(ctx.db, `q.status = 'flagged'`)
  const counts = { approved: 0, rejected: 0, skipped: 0 }
  term.say(`${queue.length} flagged question${queue.length === 1 ? '' : 's'}.`)
  for (const { id } of queue) {
    for (;;) {
      const { question, answers } = await load(ctx, id)
      show(ctx, term, question, answers)
      const key = (await term.ask('a approve · r reject · e edit · s skip · q quit > '))?.trim().toLowerCase()
      if (key === undefined || key === 'q')
        return { step: 'review', counts, notes: [] }
      if (key === 'a') {
        await decide(ctx, id, 'approved')
        counts.approved += 1
        break
      }
      if (key === 'r') {
        const reason = (await term.ask('  reason (optional) > '))?.trim()
        await decide(ctx, id, 'rejected', reason)
        counts.rejected += 1
        break
      }
      if (key === 's') {
        counts.skipped += 1
        break
      }
      if (key === 'e')
        await edit(ctx, term, id)
    }
  }
  return { step: 'review', counts, notes: [] }
}

interface Match { source: string, externalId: string, record: { name: string, birthDate?: string, country?: string, kind: string }, id: string, name: string, birth: string | null, aliases: string[], fame: number | null, known: string }

/** One uncertain match at a time: the same thing, or two. */
export async function reviewMatches(ctx: FeeContext, term: Terminal): Promise<StepResult> {
  const queue = await ctx.db.query<Match>(`select m.source, m.external_id as "externalId", r.payload as record, e.id, e.name, e.birth_date::text as birth, e.aliases, e.fame,
    (select string_agg(x.source || ':' || x.external_id, ', ') from pipeline.entity_external_ids x where x.entity_id = e.id) as known
    from pipeline.match_review m join pipeline.source_records r on r.source = m.source and r.external_id = m.external_id
    join pipeline.entities e on e.id = m.candidate_id where m.status = 'pending' order by e.fame desc nulls last, m.source, m.external_id`)
  const counts = { same: 0, different: 0, skipped: 0 }
  term.say(`${queue.length} uncertain match${queue.length === 1 ? '' : 'es'}.`)
  for (const match of queue) {
    term.say(`\n  New:      ${match.record.name} (${match.record.kind}, born ${match.record.birthDate ?? 'unknown'}) from ${match.source}:${match.externalId}`)
    term.say(`  Existing: ${match.name} (born ${match.birth ?? 'unknown'}, fame ${match.fame ?? '?'}) known as ${match.known}`)
    const key = (await term.ask('s same · d different · k skip · q quit > '))?.trim().toLowerCase()
    if (key === undefined || key === 'q')
      break
    if (key === 's' || key === 'd') {
      const status = key === 's' ? 'same' : 'different'
      await ctx.db.query('update pipeline.match_review set status = $3 where source = $1 and external_id = $2', [match.source, match.externalId, status])
      counts[status] += 1
    }
    else {
      counts.skipped += 1
    }
  }
  if (counts.same + counts.different > 0)
    term.say('Run reconcile and merge to apply these.')
  return { step: 'review-matches', counts, notes: [] }
}
