import type { PayloadRequest } from 'payload'
import type { NameStatus } from '../collections/keepers'
import type { KeeperDoc } from './data'
import { nameProblem, REPORTS_TO_HIDE, sayNameProblem, tidyName } from '@ld/mother-dough-core'
import { refuse, table } from './data'

/** Checks a name again here, because an old version of the app may not know a word that has been blocked since. */
export function requireName(typed: unknown): string {
  const problem = nameProblem(typed)
  if (problem)
    throw refuse('bad-name', sayNameProblem(problem))
  return tidyName(typed as string)
}

/** Every way of writing it that looks the same on a label counts as the same name. */
const sameName = (a: string, b: string) => a.toLocaleLowerCase('en') === b.toLocaleLowerCase('en')

function reportsOf(req: PayloadRequest, starter: number, name: string) {
  return table(req, 'name-reports').count({ and: [{ starter: { equals: starter } }, { name: { equals: name.toLocaleLowerCase('en') } }] })
}

/** What a new name starts as. Going back to one that has been reported doesn't wipe the slate clean. */
export async function standingOf(req: PayloadRequest, keeper: KeeperDoc, starter: number, name: string): Promise<{ nameStatus: NameStatus, reports: number }> {
  if (sameName(name, keeper.name))
    return { nameStatus: keeper.nameStatus, reports: keeper.reports }
  const reports = await reportsOf(req, starter, name)
  return { nameStatus: reports >= REPORTS_TO_HIDE ? 'waiting' : 'fine', reports }
}

/** Notes one person's report. Enough different people hide the name from everyone until somebody has looked at it. */
export async function reportName(req: PayloadRequest, { reporter, keeper, starter }: { reporter: number, keeper: KeeperDoc, starter: number }): Promise<void> {
  const name = keeper.name.toLocaleLowerCase('en')
  const reports = table(req, 'name-reports')
  if (await reports.count({ and: [{ owner: { equals: reporter } }, { starter: { equals: starter } }, { name: { equals: name } }] }) > 0)
    return
  await reports.create({ owner: reporter, starter, name })
  const count = await reportsOf(req, starter, name)
  const isHidden = keeper.nameStatus === 'fine' && count >= REPORTS_TO_HIDE
  await table(req, 'keepers').change(keeper.id, { reports: count, ...isHidden ? { nameStatus: 'waiting' } : {} })
}
