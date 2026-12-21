import type { ContentBundle } from '@ld/undisclosed-fee-core'
import type { FeeContext } from '../context'
import { validateContent } from '@ld/undisclosed-fee-core'
import { buildBundle, exportContent } from '../steps/export'
import { ReviewError } from './log'
import { getCalendar } from './matchdays'

// Export: the content files the game's import reads. Studio writes them and says how to import; it never touches a
// game database itself.

export interface Check {
  id: string
  label: string
  /** `stop`: the import would refuse it. `warn`: it imports, but is worth a look first. */
  status: 'ok' | 'warn' | 'stop'
  detail: string
  /** The Studio screen that fixes it. */
  to?: string
}

export interface Preflight {
  checks: Check[]
  counts: { people: number, questions: number, matchdays: number }
  /** What the export itself says, such as questions held back. */
  notes: string[]
  out: string
  command: string
}

export interface ExportOptions {
  seed: ContentBundle
  out: string
  /** How to run the import from the api's folder. */
  command: string
  today: string
  lists: { total: number, unchecked: number, held: number }
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

export async function preflight(ctx: FeeContext, options: ExportOptions): Promise<Preflight> {
  const { bundle, notes } = await buildBundle(ctx, options.seed)
  const problems = validateContent(bundle, ctx.pack.edition)
  const [waiting] = await ctx.db.query<{ n: string }>(`select count(*) as n from pipeline.questions where status = 'flagged' and decided_by is null`)
  const [duplicates] = await ctx.db.query<{ n: string }>(`select count(*) as n from pipeline.match_review where status = 'pending'`)
  const calendar = await getCalendar(ctx, options.today)
  const ahead = calendar.days.filter(d => !d.locked)
  const broken = ahead.filter(d => d.problems.length > 0)
  const last = calendar.days.at(-1)?.day
  const runway = last && last > options.today ? Math.round((Date.parse(last) - Date.parse(options.today)) / 86_400_000) : 0
  const checks: Check[] = [
    problems.length === 0
      ? { id: 'valid', label: 'The game\'s import checks', status: 'ok', detail: 'Everything passes.' }
      : { id: 'valid', label: 'The game\'s import checks', status: 'stop', detail: `${plural(problems.length, 'problem')}: ${problems.slice(0, 5).join('; ')}${problems.length > 5 ? '...' : ''}` },
    Number(waiting?.n ?? 0) > 0
      ? { id: 'flagged', label: 'Flagged questions', status: 'warn', detail: `${plural(Number(waiting!.n), 'question')} still to decide. They are left out until approved.`, to: '/questions?status=flagged&decided=no' }
      : { id: 'flagged', label: 'Flagged questions', status: 'ok', detail: 'None waiting.' },
    Number(duplicates?.n ?? 0) > 0
      ? { id: 'duplicates', label: 'Possible duplicates', status: 'warn', detail: `${plural(Number(duplicates!.n), 'record')} undecided. An undecided one that is an answer could reach the game as a second person of the same name.`, to: '/duplicates' }
      : { id: 'duplicates', label: 'Possible duplicates', status: 'ok', detail: 'All decided.' },
    options.lists.unchecked > 0 || options.lists.held > 0
      ? { id: 'lists', label: 'Lists', status: 'warn', detail: [options.lists.unchecked > 0 ? `${options.lists.unchecked} of ${options.lists.total} not checked against their source` : '', options.lists.held > 0 ? `${options.lists.held} not loaded` : ''].filter(Boolean).join('; '), to: '/lists' }
      : { id: 'lists', label: 'Lists', status: 'ok', detail: `All ${options.lists.total} checked and loaded.` },
    ahead.length === 0
      ? { id: 'matchdays', label: 'Matchdays ahead', status: 'warn', detail: 'None after today: players would have nothing new.', to: '/matchdays' }
      : broken.length > 0
        ? { id: 'matchdays', label: 'Matchdays ahead', status: 'warn', detail: `${plural(broken.length, 'day')} break a rule: ${broken.slice(0, 5).map(d => d.day).join(', ')}.`, to: '/matchdays' }
        : { id: 'matchdays', label: 'Matchdays ahead', status: runway < 14 ? 'warn' : 'ok', detail: `${plural(ahead.length, 'day')}, to ${last} (${plural(runway, 'day')} from today).`, to: '/matchdays' },
  ]
  return {
    checks,
    counts: { people: bundle.people.length, questions: bundle.questions.length, matchdays: bundle.matchdays.length },
    notes,
    out: options.out,
    command: options.command,
  }
}

export interface Exported { files: string[], counts: Record<string, number>, notes: string[], command: string }

/** Writes the files, only when the game's import checks pass. */
export async function writeExport(ctx: FeeContext, options: ExportOptions): Promise<Exported> {
  try {
    const result = await exportContent(ctx, { out: options.out, seed: options.seed })
    return { files: ['people', 'questions', 'matchdays'].map(k => `${options.out.replace(/\/$/, '')}/${k}.json`), counts: result.counts, notes: result.notes, command: options.command }
  }
  catch (error) {
    throw new ReviewError(error instanceof Error ? error.message : String(error), 409)
  }
}
