import type { Queryable } from '@ld/ingest'

export interface Thing {
  id: string
  kind: string
  name: string
  fame: number | null
  meta: Record<string, unknown>
}

export interface Fact {
  id: number
  subject: string
  relation: string
  object: string
  start: number | null
  end: number | null
  qualifiers: Record<string, unknown>
}

/** Every fact and entity, held in memory: a run asks about thousands of combinations. */
export interface Facts {
  get: (id: string) => Thing
  things: (kind: string) => Thing[]
  about: (relation: string, subject: string) => Fact[]
  naming: (relation: string, object: string) => Fact[]
}

export function indexFacts(things: Thing[], facts: Fact[]): Facts {
  const byId = new Map(things.map(t => [t.id, t]))
  const bySubject = new Map<string, Fact[]>()
  const byObject = new Map<string, Fact[]>()
  const push = (map: Map<string, Fact[]>, key: string, fact: Fact) => {
    const list = map.get(key)
    if (list)
      list.push(fact)
    else
      map.set(key, [fact])
  }
  for (const fact of facts) {
    push(bySubject, `${fact.relation}\n${fact.subject}`, fact)
    push(byObject, `${fact.relation}\n${fact.object}`, fact)
  }
  return {
    get: (id) => {
      const thing = byId.get(id)
      if (!thing)
        throw new Error(`No entity ${id}`)
      return thing
    },
    things: kind => things.filter(t => t.kind === kind),
    about: (relation, subject) => bySubject.get(`${relation}\n${subject}`) ?? [],
    naming: (relation, object) => byObject.get(`${relation}\n${object}`) ?? [],
  }
}

export async function loadFacts(db: Queryable): Promise<Facts> {
  const things = await db.query<Thing>('select id, kind, name, coalesce(fame_override, fame) as fame, meta from pipeline.entities')
  const facts = await db.query<Fact & { id: string }>('select id, subject_id as subject, relation, object_id as object, start_year as start, end_year as end, qualifiers from pipeline.facts')
  return indexFacts(things, facts.map(f => ({ ...f, id: Number(f.id) })))
}
