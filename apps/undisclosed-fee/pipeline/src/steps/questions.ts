import type { Queryable } from '@ld/ingest'
import type { Difficulty } from '../rules'

export type Status = 'draft' | 'flagged' | 'approved' | 'scheduled' | 'used' | 'rejected' | 'retired'

export interface QuestionRow {
  id: string
  templateId: string
  slotValues: Record<string, string | number>
  slotEntities: string[]
  prompt: string
  topic: string
  answerKind: string
  difficulty: Difficulty | null
  status: Status
  decidedBy: string | null
  listBased: boolean
  flags: string[]
  sources: string[]
  notes: string | null
}

export interface AnswerRow {
  questionId: string
  entityId: string
  name: string
  fame: number | null
  factIds: number[]
  listId: string | null
  backedBy: string[]
  verified: boolean
  relevance: number | null
  relevanceSource: string | null
  share: number | null
  /** 'manual' when a person set the share: it is then pinned. */
  shareSource: string | null
  /** Added by a person, not by the data. */
  manual: boolean
  note: string | null
}

export async function questionsWhere(db: Queryable, where = 'true', params: unknown[] = []): Promise<QuestionRow[]> {
  return db.query<QuestionRow>(`select id, template_id as "templateId", slot_values as "slotValues", slot_entities as "slotEntities", prompt, topic,
    answer_kind as "answerKind", difficulty, status, decided_by as "decidedBy", list_based as "listBased", flags, sources, notes
    from pipeline.questions q where ${where} order by id`, params)
}

/** Answers of the questions the same `where` (on `q`) picks, by question id, best known first. */
export async function answersWhere(db: Queryable, where = 'true', params: unknown[] = []): Promise<Map<string, AnswerRow[]>> {
  const rows = await db.query<AnswerRow & { share: string | null }>(`select a.question_id as "questionId", a.entity_id as "entityId", e.name,
    coalesce(e.fame_override, e.fame) as fame, array(select unnest(a.fact_ids)::int) as "factIds", a.list_id as "listId", a.backed_by as "backedBy", a.verified,
    a.relevance, a.relevance_source as "relevanceSource", a.share, a.share_source as "shareSource", a.manual, a.note
    from pipeline.question_answers a join pipeline.questions q on q.id = a.question_id join pipeline.entities e on e.id = a.entity_id
    where ${where} order by a.question_id, a.share desc nulls last, coalesce(e.fame_override, e.fame) desc nulls last, a.entity_id`, params)
  const out = new Map<string, AnswerRow[]>()
  for (const row of rows) {
    const answer = { ...row, share: row.share === null ? null : Number(row.share) }
    const list = out.get(row.questionId)
    if (list)
      list.push(answer)
    else
      out.set(row.questionId, [answer])
  }
  return out
}

export async function setStatus(db: Queryable, id: string, status: Status, flags: string[], decidedBy: string | null = null): Promise<void> {
  await db.query(`update pipeline.questions set status = $2, flags = array(select jsonb_array_elements_text($3::jsonb)), decided_by = $4, checked_at = now() where id = $1`, [id, status, JSON.stringify(flags), decidedBy])
}
