import type { Queryable } from '@ld/ingest'
import type { FeeConfig } from '../config'
import type { FeeContext } from '../context'
import type { QuestionRow } from '../steps/questions'
import type { Dated } from '../steps/schedule'
import { gameDay } from '@ld/undisclosed-fee-core'
import { questionsWhere } from '../steps/questions'
import { daysApart, pickDay, schedule } from '../steps/schedule'
import { record, ReviewError } from './log'
import { registerRestorer } from './undo'

// Matchdays: the calendar of five questions a day. Days up to today are played (or being played) and locked; every
// other day can be filled, changed or cleared. Every change is one entry against the calendar, so undo goes back
// through them in order.

const CALENDAR = 'calendar'

export interface DayQuestion {
  id: string
  prompt: string
  topic: string
  difficulty: string | null
  templateId: string
  answerKind: string
  listBased: boolean
  status: string
}

export interface DayView {
  day: string
  /** On or before today: played or being played, so it cannot change. */
  locked: boolean
  questions: DayQuestion[]
  /** Rules the day breaks, in words. A day the scheduler made breaks none; a hand-made one may. */
  problems: string[]
}

export interface Calendar {
  today: string
  days: DayView[]
  /** Approved questions of a kind the game takes, on no day yet: what filling has to work with. */
  available: number
  rules: FeeConfig['schedule']
}

const view = (q: QuestionRow): DayQuestion => ({ id: q.id, prompt: q.prompt, topic: q.topic, difficulty: q.difficulty, templateId: q.templateId, answerKind: q.answerKind, listBased: q.listBased, status: q.status })

/** Everything that goes wrong with these questions on this day, beside the other days. Names say which club or country. */
export function dayProblems(day: string, questions: QuestionRow[], others: Dated[], rules: FeeConfig['schedule'], names: Map<string, string>, kinds: string[]): string[] {
  const problems: string[] = []
  const name = (id: string) => names.get(id) ?? id
  if (questions.length !== rules.perDay)
    problems.push(`A matchday has ${rules.perDay} questions; this one has ${questions.length}.`)
  const topics = new Set(questions.map(q => q.topic)).size
  if (topics < rules.minTopics)
    problems.push(`It covers ${topics} topic${topics === 1 ? '' : 's'}; a matchday needs ${rules.minTopics}.`)
  const lists = questions.filter(q => q.listBased).length
  if (lists > rules.maxListBased)
    problems.push(`${lists} questions come from lists; a matchday takes at most ${rules.maxListBased}.`)
  const medium = questions.filter(q => q.difficulty === 'medium').length
  if (medium > rules.maxMedium)
    problems.push(`${medium} medium questions; a matchday takes at most ${rules.maxMedium}.`)
  const seen = new Map<string, number>()
  questions.forEach(q => new Set(q.slotEntities).forEach(e => seen.set(e, (seen.get(e) ?? 0) + 1)))
  for (const [entity, times] of seen) {
    if (times > 1)
      problems.push(`${name(entity)} is in ${times} of its questions.`)
  }
  for (const other of others.filter(o => o.day !== day && daysApart(o.day, day) < rules.cooldownDays)) {
    const again = [...seen.keys()].filter(e => other.questions.some(q => q.slotEntities.includes(e)))
    if (again.length > 0)
      problems.push(`${again.map(name).join(', ')} ${again.length === 1 ? 'is' : 'are'} also on ${other.day}, under ${rules.cooldownDays} days away.`)
  }
  for (const q of questions) {
    if (!['approved', 'scheduled', 'used'].includes(q.status))
      problems.push(`"${q.prompt}" is ${q.status}, not approved.`)
    if (!kinds.includes(q.answerKind))
      problems.push(`"${q.prompt}" has ${q.answerKind} answers, which the game does not take yet.`)
  }
  return problems
}

interface Loaded { rows: Array<{ day: string, ids: string[] }>, byId: Map<string, QuestionRow>, history: Dated[], names: Map<string, string> }

async function load(db: Queryable): Promise<Loaded> {
  const rows = await db.query<{ day: string, ids: string[] }>('select day::text as day, question_ids as ids from pipeline.matchdays order by day')
  const all = await questionsWhere(db)
  const byId = new Map(all.map(q => [q.id, q]))
  const history = rows.map(r => ({ day: r.day, questions: r.ids.flatMap(id => byId.get(id) ?? []) }))
  const entityIds = [...new Set(all.flatMap(q => q.slotEntities))]
  const names = new Map((await db.query<{ id: string, name: string }>('select id, name from pipeline.entities where id = any($1::text[])', [entityIds])).map(r => [r.id, r.name]))
  return { rows, byId, history, names }
}

function pool(ctx: FeeContext, loaded: Loaded): QuestionRow[] {
  return [...loaded.byId.values()].filter(q => q.status === 'approved' && ctx.config.export.kinds.includes(q.answerKind))
}

function checkDay(day: string, today: string): void {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day)))
    throw new ReviewError('A day is written YYYY-MM-DD.')
  if (day <= today)
    throw new ReviewError(`${day} is played or being played, so it cannot change.`, 409)
}

export async function getCalendar(ctx: FeeContext, today: string): Promise<Calendar> {
  const loaded = await load(ctx.db)
  const rules = ctx.config.schedule
  const days = loaded.history.map(d => ({
    day: d.day,
    locked: d.day <= today,
    questions: d.questions.map(view),
    problems: dayProblems(d.day, d.questions, loaded.history, rules, loaded.names, ctx.config.export.kinds),
  }))
  return { today, days, available: pool(ctx, loaded).length, rules }
}

/** Approved questions that could stand in for `replace` on `day` without breaking a rule, the same topic first. */
export async function swapOptions(ctx: FeeContext, day: string, replace: string, today: string): Promise<DayQuestion[]> {
  checkDay(day, today)
  const loaded = await load(ctx.db)
  const current = loaded.history.find(d => d.day === day)
  const out = current?.questions.find(q => q.id === replace)
  if (!current || !out)
    throw new ReviewError(`That question is not on ${day}.`, 404)
  const rest = current.questions.filter(q => q !== out)
  const fits = pool(ctx, loaded).filter(q => dayProblems(day, [...rest, q], loaded.history, ctx.config.schedule, loaded.names, ctx.config.export.kinds).length === 0)
  return fits.sort((a, b) => Number(b.topic === out.topic) - Number(a.topic === out.topic) || a.prompt.localeCompare(b.prompt)).slice(0, 60).map(view)
}

type Saved = Array<{ day: string, ids: string[] | null }>

/** Puts days back as they were (null: no matchday), freeing the questions they no longer hold. */
async function putBack(db: Queryable, saved: Saved): Promise<void> {
  for (const { day, ids } of saved) {
    await db.query(`update pipeline.questions set status = 'approved' where status = 'scheduled' and id in (select unnest(question_ids) from pipeline.matchdays where day = $1::date)`, [day])
    await db.query('delete from pipeline.matchdays where day = $1::date', [day])
    if (ids) {
      await db.query('insert into pipeline.matchdays (day, question_ids) values ($1::date, $2::text[])', [day, ids])
      await db.query(`update pipeline.questions set status = 'scheduled' where id = any($1::text[]) and status = 'approved'`, [ids])
    }
  }
}

async function snapshot(db: Queryable, days: string[]): Promise<Saved> {
  const rows = await db.query<{ day: string, ids: string[] }>('select day::text as day, question_ids as ids from pipeline.matchdays where day = any($1::date[])', [days])
  return days.map(day => ({ day, ids: rows.find(r => r.day === day)?.ids ?? null }))
}

/** Sets a day's five questions by hand. Rules it breaks are reported, not refused: the person decides. */
export async function setDay(ctx: FeeContext, day: string, ids: string[], today: string): Promise<Calendar> {
  checkDay(day, today)
  const rules = ctx.config.schedule
  if (ids.length !== rules.perDay || new Set(ids).size !== ids.length)
    throw new ReviewError(`A matchday has ${rules.perDay} different questions.`)
  await ctx.db.transaction(async (db) => {
    const loaded = await load(db)
    const before = await snapshot(db, [day])
    const elsewhere = new Map(loaded.rows.filter(r => r.day !== day).flatMap(r => r.ids.map(id => [id, r.day] as const)))
    for (const id of ids) {
      const q = loaded.byId.get(id)
      if (!q)
        throw new ReviewError(`There is no question ${id}.`, 404)
      if (elsewhere.has(id))
        throw new ReviewError(`"${q.prompt}" is on ${elsewhere.get(id)} already.`, 409)
      if (q.status !== 'approved' && !(q.status === 'scheduled' && before[0]!.ids?.includes(id)))
        throw new ReviewError(`"${q.prompt}" is ${q.status}: approve it first.`, 409)
    }
    await putBack(db, [{ day, ids }])
    const was = new Set(before[0]!.ids ?? [])
    const added = ids.filter(id => !was.has(id)).map(id => `"${loaded.byId.get(id)!.prompt}"`)
    await record(db, { kind: 'matchday', target: CALENDAR, action: 'set', summary: `${day}: ${before[0]!.ids ? `put in ${added.join(', ') || 'the same questions'}` : 'made by hand'}`, before, after: [{ day, ids }] })
  })
  return getCalendar(ctx, today)
}

/** Takes the matchday off `day`, or off every day from `day` on when `onwards`, freeing their questions. */
export async function clearDays(ctx: FeeContext, day: string, today: string, options: { onwards?: boolean } = {}): Promise<Calendar> {
  checkDay(day, today)
  await ctx.db.transaction(async (db) => {
    const days = (await db.query<{ day: string }>(`select day::text as day from pipeline.matchdays where ${options.onwards ? 'day >= $1::date' : 'day = $1::date'} order by day`, [day])).map(r => r.day)
    if (days.length === 0)
      throw new ReviewError(`There is no matchday ${options.onwards ? 'from' : 'on'} ${day}.`, 404)
    const before = await snapshot(db, days)
    await putBack(db, days.map(d => ({ day: d, ids: null })))
    await record(db, { kind: 'matchday', target: CALENDAR, action: 'clear', summary: days.length === 1 ? `Cleared ${day}` : `Cleared ${days.length} days from ${day}`, before, after: null })
  })
  return getCalendar(ctx, today)
}

/** Picks a fresh five for a day, from the approved questions and the day's own, under the usual rules. */
export async function reshuffleDay(ctx: FeeContext, day: string, today: string): Promise<Calendar> {
  checkDay(day, today)
  await ctx.db.transaction(async (db) => {
    const loaded = await load(db)
    const current = loaded.history.find(d => d.day === day)
    if (!current)
      throw new ReviewError(`There is no matchday on ${day}.`, 404)
    const [{ n }] = await db.query<{ n: string }>('select count(*) as n from pipeline.review_log') as [{ n: string }]
    const candidates = [...pool(ctx, loaded), ...current.questions]
    // A different seed each time, so another press gives another five; the day's own five are tried last.
    const picked = pickDay(day, candidates, loaded.history.filter(d => d.day !== day), ctx.config.schedule, 40, `${day}#${n}`)
    if (!picked)
      throw new ReviewError(`No five questions fit ${day} under the rules. Approve more, or clear the days around it.`, 409)
    const before = await snapshot(db, [day])
    const ids = picked.map(q => q.id)
    await putBack(db, [{ day, ids }])
    await record(db, { kind: 'matchday', target: CALENDAR, action: 'reshuffle', summary: `Reshuffled ${day}`, before, after: [{ day, ids }] })
  })
  return getCalendar(ctx, today)
}

/** Fills the next `days` matchdays after the last one. Returns what the scheduler said, such as why it stopped. */
export async function fillDays(ctx: FeeContext, days: number, today: string): Promise<{ calendar: Calendar, notes: string[] }> {
  if (!Number.isInteger(days) || days < 1 || days > 366)
    throw new ReviewError('Fill 1 to 366 days.')
  const allDays = async () => (await ctx.db.query<{ day: string }>('select day::text as day from pipeline.matchdays order by day')).map(r => r.day)
  const had = new Set(await allDays())
  const result = await schedule(ctx, { days, today })
  const made = (await allDays()).filter(d => !had.has(d))
  if (made.length > 0)
    await record(ctx.db, { kind: 'matchday', target: CALENDAR, action: 'fill', summary: `Filled ${made.length} day${made.length === 1 ? '' : 's'}, ${made[0]} to ${made.at(-1)}`, before: made.map(day => ({ day, ids: null })), after: null })
  return { calendar: await getCalendar(ctx, today), notes: result.notes }
}

registerRestorer('matchday', async (db, _target, before) => {
  const saved = before as Saved
  // Undo cannot reach a day that has been played since the change.
  if (saved.some(s => s.day <= gameDay(Date.now())))
    throw new ReviewError('That change touched a day that has been played since, so it cannot be undone.', 409)
  await putBack(db, saved)
})
