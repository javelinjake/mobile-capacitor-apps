import type { StepResult } from '@ld/ingest'
import type { FeeConfig } from '../config'
import type { FeeContext } from '../context'
import type { QuestionRow } from './questions'
import { addDays } from '@ld/utils/date/local-time'
import { createRng } from '@ld/utils/random/rng'
import { questionsWhere } from './questions'

export interface Dated { day: string, questions: QuestionRow[] }

export const daysApart = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) / 86_400_000

/**
 * Five questions that may share a day, or null. A question is held back while a thing in its prompt is cooling down.
 * `seed` varies the pick: the same day and seed always give the same five.
 */
export function pickDay(day: string, pool: QuestionRow[], history: Dated[], rules: FeeConfig['schedule'], attempts = 40, seed = day): QuestionRow[] | null {
  const cooling = new Set(history.filter(d => daysApart(d.day, day) < rules.cooldownDays).flatMap(d => d.questions.flatMap(q => q.slotEntities)))
  const open = pool.filter(q => !q.slotEntities.some(e => cooling.has(e)))
  const rng = createRng(seed)
  for (let attempt = 0; attempt < attempts; attempt++) {
    const order = rng.shuffle(open)
    const picked: QuestionRow[] = []
    const fits = (q: QuestionRow) => !picked.includes(q)
      && !q.slotEntities.some(e => picked.some(p => p.slotEntities.includes(e)))
      && (!q.listBased || picked.filter(p => p.listBased).length < rules.maxListBased)
      && (q.difficulty !== 'medium' || picked.filter(p => p.difficulty === 'medium').length < rules.maxMedium)
    while (picked.length < rules.perDay) {
      const topics = new Set(picked.map(p => p.topic))
      const next = (topics.size < rules.minTopics ? order.find(q => !topics.has(q.topic) && fits(q)) : undefined)
        // After the topics are covered, a different kind of question where there is one.
        ?? order.find(q => fits(q) && !picked.some(p => p.templateId === q.templateId))
        ?? order.find(fits)
      if (!next)
        break
      picked.push(next)
    }
    if (picked.length === rules.perDay && new Set(picked.map(p => p.topic)).size >= rules.minTopics)
      return picked
  }
  return null
}

export interface ScheduleOptions {
  days: number
  /** The first day to fill, YYYY-MM-DD. Defaults to the day after the last matchday, or tomorrow. */
  from?: string
  today: string
}

/** Fills `days` matchdays from the approved questions the game can take today. */
export async function schedule(ctx: FeeContext, options: ScheduleOptions): Promise<StepResult> {
  const kinds = new Set(ctx.config.export.kinds)
  const counts = { days: 0, questions: 0 }
  const notes: string[] = []
  await ctx.db.transaction(async (tx) => {
    // Days gone by have used their questions.
    await tx.query(`update pipeline.questions set status = 'used' where status = 'scheduled' and id in (select unnest(question_ids) from pipeline.matchdays where day < $1::date)`, [options.today])
    const all = await questionsWhere(tx)
    const byId = new Map(all.map(q => [q.id, q]))
    const history: Dated[] = (await tx.query<{ day: string, ids: string[] }>('select day::text as day, question_ids as ids from pipeline.matchdays order by day'))
      .map(row => ({ day: row.day, questions: row.ids.flatMap(id => byId.get(id) ?? []) }))
    let pool = all.filter(q => q.status === 'approved' && kinds.has(q.answerKind))
    const taken = new Set(history.map(d => d.day))
    const last = history.at(-1)?.day
    let day = options.from ?? (last && last >= options.today ? addDays(last, 1) : addDays(options.today, 1))
    while (counts.days < options.days) {
      if (taken.has(day)) {
        day = addDays(day, 1)
        continue
      }
      const picked = pickDay(day, pool, history, ctx.config.schedule)
      if (!picked) {
        notes.push(`Stopped at ${day}: the ${pool.length} approved questions left cannot make a matchday under the rules (topics, difficulty, lists, and the ${ctx.config.schedule.cooldownDays}-day gap before a club or country returns).`)
        break
      }
      await tx.query('insert into pipeline.matchdays (day, question_ids) values ($1, array(select jsonb_array_elements_text($2::jsonb)))', [day, JSON.stringify(picked.map(q => q.id))])
      await tx.query(`update pipeline.questions set status = 'scheduled' where id in (select jsonb_array_elements_text($1::jsonb))`, [JSON.stringify(picked.map(q => q.id))])
      history.push({ day, questions: picked })
      pool = pool.filter(q => !picked.includes(q))
      counts.days += 1
      counts.questions += picked.length
      day = addDays(day, 1)
    }
  })
  notes.forEach(ctx.log)
  ctx.log(`Scheduled ${counts.days} matchdays.`)
  return { step: 'schedule', counts, notes }
}
