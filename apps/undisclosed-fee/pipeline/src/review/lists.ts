import type { Queryable } from '@ld/ingest'
import type { FeeContext } from '../context'
import type { ListFile, ListMember, Precheck } from '../sources/lists/format'
import type { Known } from '../steps/lists'
import type { LogEntry } from './log'
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { DETAIL_ORDER, FIELD_ORDER, listProblems } from '../sources/lists/format'
import { nameIndex } from '../steps/lists'
import { history, record, ReviewError } from './log'
import { registerRestorer } from './undo'

// Lists: the hand-kept files behind "name a player in the 1966 squad" questions. They live as JSON beside the code, so
// a change here is a change to a file the repository keeps; the next rebuild loads it.

export interface Thing { id: string, name: string, birthDate: string | null, fame: number | null, article: string | null }

export interface MemberView extends ListMember {
  /** Who the name means, or null when it means nobody or several. */
  match: Thing | null
  /** Everyone the name could mean, when it means more than one. */
  candidates: Thing[]
  /** Means the same person as an earlier member. */
  doubled: boolean
}

export interface ListSummary {
  id: string
  title: string
  templateId: string
  subject: string
  topic: string
  memberKind: ListFile['memberKind']
  sourceUrl: string
  checkedOn: string | null
  notes: string | null
  precheck: Precheck | null
  members: number
  /** Members that match nobody, or several, or someone already listed: any of these keeps the list out. */
  unmatched: number
  /** In the database now, from the last rebuild. */
  loaded: boolean
  problems: string[]
  question: { id: string, status: string } | null
}

export interface ListView extends Omit<ListSummary, 'members'> {
  prompt: string
  members: MemberView[]
  history: LogEntry[]
}

const fileOf = (dir: URL, id: string) => new URL(`${id}.json`, dir)

/** Every list file. A sport with none has no folder yet. */
function readAll(dir: URL): ListFile[] {
  if (!existsSync(dir))
    return []
  return readdirSync(dir).filter(name => name.endsWith('.json')).sort().map(name => JSON.parse(readFileSync(new URL(name, dir), 'utf8')) as ListFile)
}

function readOne(dir: URL, id: string): ListFile {
  if (!/^[a-z0-9-]+$/.test(id) || !existsSync(fileOf(dir, id)))
    throw new ReviewError(`There is no list ${id}.`, 404)
  return JSON.parse(readFileSync(fileOf(dir, id), 'utf8')) as ListFile
}

/** Writes a list the way the hand-written ones are laid out: fields in order, two spaces, a newline at the end. */
function write(dir: URL, list: ListFile): void {
  const members = list.members.map(({ name, detail }) => (detail
    ? { name, detail: Object.fromEntries(DETAIL_ORDER.filter(key => detail[key] !== undefined).map(key => [key, detail[key]])) }
    : { name }))
  const ordered = Object.fromEntries(FIELD_ORDER.filter(key => list[key] !== undefined).map(key => [key, key === 'members' ? members : list[key]]))
  mkdirSync(dir, { recursive: true })
  writeFileSync(fileOf(dir, list.id), `${JSON.stringify(ordered, null, 2)}\n`)
}

async function matcher(db: Queryable, kinds: string[]) {
  const things = await db.query<Known>(`select id, kind, name, aliases, jsonb_build_object('article', meta->'article') as meta from pipeline.entities where kind = any($1::text[])`, [kinds])
  return nameIndex(things)
}

async function describe(db: Queryable, ids: string[]): Promise<Map<string, Thing>> {
  const rows = await db.query<Thing>(`select id, name, birth_date::text as "birthDate", coalesce(fame_override, fame) as fame, meta->>'article' as article
    from pipeline.entities where id = any($1::text[])`, [[...new Set(ids)]])
  return new Map(rows.map(r => [r.id, r]))
}

type Find = Awaited<ReturnType<typeof matcher>>

function match(find: Find, list: ListFile) {
  const found = list.members.map(m => find(list.memberKind, m.name, m.detail?.article))
  return list.members.map((member, i) => {
    const thing = found[i]
    return {
      member,
      thing,
      candidates: thing ? [] : find.candidates(list.memberKind, member.name),
      doubled: !!thing && found.findIndex(o => o?.id === thing.id) !== i,
    }
  })
}

async function questions(db: Queryable, lists: ListFile[]): Promise<Map<string, { id: string, status: string }>> {
  const ids = lists.map(l => `${l.templateId}-${l.id}`)
  const rows = await db.query<{ id: string, status: string }>('select id, status from pipeline.questions where id = any($1::text[])', [ids])
  return new Map(rows.map(r => [r.id, r]))
}

function summarise(ctx: FeeContext, list: ListFile, matched: ReturnType<typeof match>, loaded: Set<string>, asked: Map<string, { id: string, status: string }>): Omit<ListSummary, 'members'> & { members: number } {
  return {
    id: list.id,
    title: list.title,
    templateId: list.templateId,
    subject: list.subject,
    topic: list.topic,
    memberKind: list.memberKind,
    sourceUrl: list.sourceUrl,
    checkedOn: list.checkedOn,
    notes: list.notes ?? null,
    precheck: list.precheck ?? null,
    members: list.members.length,
    unmatched: matched.filter(m => !m.thing || m.doubled).length,
    loaded: loaded.has(list.id),
    problems: listProblems(list, ctx.pack),
    question: asked.get(`${list.templateId}-${list.id}`) ?? null,
  }
}

export async function listLists(ctx: FeeContext, dir: URL): Promise<ListSummary[]> {
  const lists = readAll(dir)
  const find = await matcher(ctx.db, [...new Set(lists.map(l => l.memberKind))])
  const loaded = new Set((await ctx.db.query<{ id: string }>('select id from pipeline.lists')).map(r => r.id))
  const asked = await questions(ctx.db, lists)
  return lists.map(list => summarise(ctx, list, match(find, list), loaded, asked))
}

export async function getList(ctx: FeeContext, dir: URL, id: string): Promise<ListView> {
  const list = readOne(dir, id)
  const find = await matcher(ctx.db, [list.memberKind])
  const matched = match(find, list)
  const things = await describe(ctx.db, matched.flatMap(m => [m.thing?.id, ...m.candidates.map(c => c.id)]).filter((x): x is string => !!x))
  const loaded = new Set((await ctx.db.query<{ id: string }>('select id from pipeline.lists where id = $1', [id])).map(r => r.id))
  const base = summarise(ctx, list, matched, loaded, await questions(ctx.db, [list]))
  return {
    ...base,
    prompt: ctx.pack.listTemplates[list.templateId]?.prompt(list.subject) ?? list.subject,
    members: matched.map(m => ({
      ...m.member,
      match: m.thing ? things.get(m.thing.id) ?? null : null,
      candidates: m.candidates.map(c => things.get(c.id)).filter((x): x is Thing => !!x),
      doubled: m.doubled,
    })),
    history: await history(ctx.db, 'list', id),
  }
}

/** A member as sent from the screen: naming the entity it means pins it, writing the name or article that does so. */
export interface MemberInput extends ListMember { entityId?: string }
export interface ListInput extends Omit<ListFile, 'members'> { members: MemberInput[] }

async function pin(db: Queryable, find: Find, kind: string, member: MemberInput): Promise<ListMember> {
  const { entityId, ...rest } = member
  if (!entityId)
    return rest
  const [thing] = await db.query<{ id: string, name: string, article: string | null }>(`select id, name, meta->>'article' as article from pipeline.entities where id = $1 and kind = $2`, [entityId, kind])
  if (!thing)
    throw new ReviewError(`There is no ${kind} with the id ${entityId}.`, 404)
  const detail = { ...rest.detail }
  delete detail.article
  if (find(kind, thing.name)?.id === thing.id)
    return { name: thing.name, detail }
  if (thing.article && find(kind, thing.name, thing.article)?.id === thing.id)
    return { name: thing.name, detail: { ...detail, article: thing.article } }
  throw new ReviewError(`${thing.name} shares a name with someone else and has no article to tell them apart. Rename one of them on the People screen.`, 409)
}

function clean(list: ListFile): ListFile {
  const members = list.members.map(m => ({ name: m.name.replace(/\s+/g, ' ').trim(), ...m.detail && Object.keys(m.detail).length > 0 ? { detail: m.detail } : {} }))
  return { ...list, title: list.title.trim(), subject: list.subject.trim(), notes: list.notes?.trim() || undefined, members }
}

function changes(before: ListFile | null, after: ListFile): string {
  if (!before)
    return `Added the list ${after.title}`
  const was = new Set(before.members.map(m => m.name))
  const now = new Set(after.members.map(m => m.name))
  const added = [...now].filter(n => !was.has(n))
  const removed = [...was].filter(n => !now.has(n))
  const said = [
    ...added.length > 0 ? [`added ${added.join(', ')}`] : [],
    ...removed.length > 0 ? [`removed ${removed.join(', ')}`] : [],
    ...before.checkedOn !== after.checkedOn ? [after.checkedOn ? `checked on ${after.checkedOn}` : 'marked unchecked'] : [],
  ]
  return `${after.title}: ${said.length > 0 ? said.join('; ') : 'edited'}`
}

/** Saves a list (a new one when `create`), refusing one the rebuild would reject. Returns its view. */
export async function saveList(ctx: FeeContext, dir: URL, input: ListInput, options: { create?: boolean } = {}): Promise<ListView> {
  const before = options.create ? null : readOne(dir, input.id)
  if (options.create && /^[a-z0-9-]+$/.test(input.id ?? '') && existsSync(fileOf(dir, input.id)))
    throw new ReviewError(`There is a list called ${input.id} already.`, 409)
  if (before && before.templateId !== input.templateId)
    throw new ReviewError('A list keeps its template: make a new list for another kind of question.')
  const find = await matcher(ctx.db, [input.memberKind])
  const members: ListMember[] = []
  for (const member of input.members ?? []) {
    const pinned = await pin(ctx.db, find, input.memberKind, member)
    if (member.entityId && input.members.some(m => m !== member && m.name === pinned.name))
      throw new ReviewError(`${pinned.name} is on the list already.`, 409)
    members.push(pinned)
  }
  const list = clean({ ...input, members })
  const problems = listProblems(list, ctx.pack)
  if (problems.length > 0)
    throw new ReviewError(problems.map(p => p.replace(`${list.id}: `, '')).join('; '))
  write(dir, list)
  await record(ctx.db, { kind: 'list', target: list.id, action: before ? 'edit' : 'create', summary: changes(before, list), before: { dir: dir.href, list: before }, after: list })
  return getList(ctx, dir, list.id)
}

/** Says a person has checked every member against the source today, or takes that back. */
export async function markChecked(ctx: FeeContext, dir: URL, id: string, today: string | null): Promise<ListView> {
  const list = readOne(dir, id)
  return saveList(ctx, dir, { ...list, checkedOn: today })
}

/** How many lists there are, and how many nobody has checked. */
export function listCounts(dir: URL): { total: number, unchecked: number } {
  const lists = readAll(dir)
  return { total: lists.length, unchecked: lists.filter(l => !l.checkedOn).length }
}

registerRestorer('list', async (_db, target, before) => {
  const saved = before as { dir: string, list: ListFile | null }
  const dir = new URL(saved.dir)
  if (saved.list)
    write(dir, saved.list)
  else if (existsSync(fileOf(dir, target)))
    unlinkSync(fileOf(dir, target))
})
