import type { Topic } from '@ld/undisclosed-fee-core'
import type { SportPack } from '../../pack'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { entityKindOf, topicIds } from '../../pack'

export interface ListMember {
  name: string
  /** `relevance` (1 to 5) is how likely a fan is to say this name for this list; `note` is for the person checking. */
  detail?: { relevance?: number, note?: string, article?: string }
}

export interface ListFile {
  id: string
  title: string
  templateId: string
  /** What fills the template's prompt. */
  subject: string
  topic: Topic
  /** The entity kind of its members: `person`, or another of the sport's kinds such as `club`. */
  memberKind: string
  sourceUrl: string
  /** YYYY-MM-DD once a person has checked every member against the source; null until then. */
  checkedOn: string | null
  notes?: string
  /** A first pass against the source, so the person checking looks at the differences first. Not a check itself. */
  precheck?: Precheck
  members: ListMember[]
}

export interface Precheck {
  on: string
  verdict: 'matches' | 'differences' | 'could not verify'
  /** Each difference from the source, in a sentence. */
  findings: string[]
}

/** The order a list file's fields are written in, so a saved file reads like a hand-written one. */
export const FIELD_ORDER = ['id', 'title', 'templateId', 'subject', 'topic', 'memberKind', 'sourceUrl', 'checkedOn', 'notes', 'precheck', 'members'] as const

/** The same for a member's detail. A file put back by undo comes from the database, which keeps no key order. */
export const DETAIL_ORDER = ['relevance', 'note', 'article'] as const

export function listProblems(list: ListFile, pack: SportPack): string[] {
  const problems: string[] = []
  const check = (ok: boolean, problem: string) => {
    if (!ok)
      problems.push(`${list.id ?? 'list with no id'}: ${problem}`)
  }
  check(/^[a-z0-9-]+$/.test(list.id ?? ''), 'the id must be lower case words joined by hyphens')
  check(!!list.title && !!list.subject, 'it needs a title and a subject')
  check(list.templateId in pack.listTemplates, `unknown template ${list.templateId}`)
  check(topicIds(pack).includes(list.topic), `unknown topic ${list.topic}`)
  check(pack.domain.personKinds.includes(list.memberKind) || Object.values(pack.answerKinds).some(k => k.entity === list.memberKind), `unknown member kind ${list.memberKind}`)
  const kind = pack.listTemplates[list.templateId]?.answerKind
  check(!kind || list.memberKind === entityKindOf(pack, kind), `template ${list.templateId} does not take ${list.memberKind}s`)
  check(/^https:\/\//.test(list.sourceUrl ?? ''), 'it needs a source address')
  check(list.checkedOn === null || /^\d{4}-\d{2}-\d{2}$/.test(list.checkedOn), 'checkedOn is a date or null')
  const names = (list.members ?? []).map(m => m.name)
  check(names.length > 0 && new Set(names).size === names.length, 'members must be listed, each once')
  for (const member of list.members ?? []) {
    const relevance = member.detail?.relevance
    check(relevance === undefined || [1, 2, 3, 4, 5].includes(relevance), `${member.name}: relevance is 1 to 5`)
  }
  return problems
}

/** A folder as a URL that files resolve inside. */
export const folderUrl = (path: string) => pathToFileURL(path.endsWith('/') ? path : `${path}/`)

/** Every list file in a folder, checked. A sport with no lists has no folder yet: that is no lists. */
export function readLists(pack: SportPack, dir: URL = folderUrl(pack.dirs.lists)): ListFile[] {
  if (!existsSync(dir))
    return []
  const lists = readdirSync(dir).filter(name => name.endsWith('.json')).sort().map(name => JSON.parse(readFileSync(new URL(name, dir), 'utf8')) as ListFile)
  const problems = lists.flatMap(list => listProblems(list, pack))
  if (problems.length > 0)
    throw new Error(`The list files have problems:\n- ${problems.join('\n- ')}`)
  return lists
}
