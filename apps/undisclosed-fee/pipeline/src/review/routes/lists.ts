import type { SportPack } from '../../pack'
import type { ListFile } from '../../sources/lists/format'
import type { Route } from '../api'
import type { Body } from '../input'
import type { ListInput, MemberInput } from '../lists'
import { entityKindOf } from '../../pack'
import { nullableText, text } from '../input'
import { getList, listLists, markChecked, saveList } from '../lists'
import { ReviewError } from '../log'
import { listsDir } from './studio'

/** The kinds of thing a list may name: whatever answers one of the sport's answer kinds. */
const memberKinds = (pack: SportPack) => [...new Set(Object.keys(pack.answerKinds).map(kind => entityKindOf(pack, kind)))]

function member(value: unknown): MemberInput {
  if (typeof value !== 'object' || value === null || typeof (value as Body).name !== 'string')
    throw new ReviewError('Each member needs a name.')
  const raw = value as Body
  const detail = raw.detail === undefined ? undefined : raw.detail as Body
  if (detail !== undefined && (typeof detail !== 'object' || detail === null || Array.isArray(detail)))
    throw new ReviewError(`${String(raw.name)}: detail must be an object.`)
  const out: MemberInput = { name: raw.name as string }
  if (detail) {
    out.detail = {}
    if (detail.relevance !== undefined)
      out.detail.relevance = Number(detail.relevance)
    if (typeof detail.note === 'string' && detail.note.trim())
      out.detail.note = detail.note.trim()
    if (typeof detail.article === 'string' && detail.article.trim())
      out.detail.article = detail.article.trim()
  }
  if (typeof raw.entityId === 'string')
    out.entityId = raw.entityId
  return out
}

/** A whole list as the editor sends it. The precheck is kept from the file: only a person's check is set here. */
function listInput(kinds: string[], body: Body, id: string, kept?: ListFile['precheck']): ListInput {
  const kind = text(body, 'memberKind')
  if (!kinds.includes(kind))
    throw new ReviewError(`memberKind is one of ${kinds.join(', ')}.`)
  if (!Array.isArray(body.members))
    throw new ReviewError('members must be a list.')
  return {
    id,
    title: text(body, 'title'),
    templateId: text(body, 'templateId'),
    subject: text(body, 'subject'),
    topic: text(body, 'topic') as ListFile['topic'],
    memberKind: kind as ListFile['memberKind'],
    sourceUrl: text(body, 'sourceUrl'),
    checkedOn: nullableText(body, 'checkedOn') ?? null,
    notes: nullableText(body, 'notes') ?? undefined,
    precheck: kept,
    members: body.members.map(member),
  }
}

/** What a list can make a question of, and the kind of thing each takes. */
export interface ListTemplate { id: string, memberKind: ListFile['memberKind'], prompt: string }

export const listRoutes: Route[] = [
  {
    method: 'GET',
    path: '/list-templates',
    handle: async ({ ctx }) => Object.entries(ctx.pack.listTemplates).map(([id, t]): ListTemplate => ({
      id,
      memberKind: entityKindOf(ctx.pack, t.answerKind),
      prompt: t.prompt('...'),
    })),
  },
  { method: 'GET', path: '/lists', handle: studio => listLists(studio.ctx, listsDir(studio)) },
  {
    method: 'POST',
    path: '/lists',
    handle: async (studio, { body }) => saveList(studio.ctx, listsDir(studio), listInput(memberKinds(studio.ctx.pack), body, text(body, 'id')), { create: true }),
  },
  { method: 'GET', path: '/lists/:id', handle: (studio, { params }) => getList(studio.ctx, listsDir(studio), params.id!) },
  {
    method: 'PUT',
    path: '/lists/:id',
    handle: async (studio, { params, body }) => {
      const now = await getList(studio.ctx, listsDir(studio), params.id!)
      return saveList(studio.ctx, listsDir(studio), listInput(memberKinds(studio.ctx.pack), body, params.id!, now.precheck ?? undefined))
    },
  },
  {
    method: 'POST',
    path: '/lists/:id/check',
    handle: async (studio, { params, body }) => markChecked(studio.ctx, listsDir(studio), params.id!, body.checked === false ? null : studio.today()),
  },
]
