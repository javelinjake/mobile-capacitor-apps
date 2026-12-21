import type { Scope, StepResult } from '@ld/ingest'
import type { FullContext } from '../context'
import type { AnswerRow, QuestionRow } from './questions'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { answersWhere, questionsWhere } from './questions'
import { run } from './run'

/** Twenty questions across the kinds, the fullest first. */
export function trialSample(questions: QuestionRow[], answers: Map<string, AnswerRow[]>, perTemplate: Record<string, number> = {}, total = 20): QuestionRow[] {
  const size = (q: QuestionRow) => answers.get(q.id)?.length ?? 0
  const ordered = [...questions].sort((a, b) => size(b) - size(a) || a.id.localeCompare(b.id))
  const picked = Object.entries(perTemplate).flatMap(([template, n]) => ordered.filter(q => q.templateId === template).slice(0, n))
  return [...picked, ...ordered.filter(q => !picked.includes(q))].slice(0, total)
}

export function trialReport(sample: QuestionRow[], answers: Map<string, AnswerRow[]>, date: string): string {
  const passed = sample.filter(q => q.status !== 'rejected').length
  const lines = [
    `# Trial report, ${date}`,
    '',
    `${passed} of ${sample.length} questions pass the gate rules. A question that passes may still be flagged for a person to look at.`,
    '',
  ]
  for (const q of sample) {
    const list = answers.get(q.id) ?? []
    lines.push(`## ${q.prompt}`, '', `Result: **${q.status === 'rejected' ? 'fails' : 'passes'}**${q.flags.length > 0 ? ` (${q.flags.join(', ')})` : ''}. ${list.length} answers, ${q.difficulty ?? 'unscored'}.`, '')
    lines.push('| Answer | Fame | Share | Backed by |', '| --- | ---: | ---: | --- |')
    list.slice(0, 15).forEach(a => lines.push(`| ${a.name} | ${a.fame ?? '?'} | ${a.share === null ? '' : `${(a.share * 100).toFixed(2)}%`} | ${a.backedBy.join(', ')} |`))
    if (list.length > 15)
      lines.push('', `And ${list.length - 15} more.`)
    lines.push('')
  }
  return lines.join('\n')
}

/** The whole pipeline over a few clubs in a throwaway database, written up as a report. */
export async function trial(ctx: FullContext, options: { scope: Scope, out: string, date: string }): Promise<StepResult> {
  await run(ctx, { scope: options.scope, lists: [] })
  const all = await questionsWhere(ctx.db)
  const answers = await answersWhere(ctx.db)
  const sample = trialSample(all, answers, ctx.pack.trial)
  mkdirSync(dirname(options.out), { recursive: true })
  writeFileSync(options.out, trialReport(sample, answers, options.date))
  const counts = { questions: sample.length, passed: sample.filter(q => q.status !== 'rejected').length, candidates: all.length }
  ctx.log(`Report on ${counts.questions} questions written to ${options.out}.`)
  return { step: 'trial', counts, notes: [] }
}
