import type { Facts } from '../../../templates/facts'
import type { AnswerKind, SlotValues, Template } from '../../../templates/types'
import { bySubject, factIds, thingFor } from '../../../templates/types'

// Awards, finals and hosts. Each honour Wikipedia's pages give is one question, worded by the reader that found it.

interface Honour { answers: AnswerKind, prompt: string, topic: ReturnType<Template['topic']>, replaces: string | null, missing: string[] }

const honour = (values: SlotValues, facts: Facts) => thingFor(values, 'honour', facts).meta as unknown as Honour

/** How strongly someone is tied to an honour, by the years they hold it: whoever won it again and again comes to mind first. */
const relevanceOf = (years: number) => (years >= 3 ? 5 : years === 2 ? 4 : 3)

function honourTemplate(answers: AnswerKind): Template {
  return {
    id: `honour-${answers}`,
    completeList: true,
    answerKind: answers,
    slots: { honour: { kind: 'honour', minFame: 0 } },
    // Only an honour whose every row was understood.
    allow: (v, f) => honour(v, f).answers === answers && honour(v, f).missing.length === 0,
    prompt: (v, f) => honour(v, f).prompt,
    topic: (v, _, f) => honour(v, f).topic,
    answers: (f, v) => [...bySubject(f.naming('honoured', String(v.honour)))].map(([entity, facts]) => ({ entityId: entity, factIds: factIds(facts), relevance: relevanceOf(facts.length) })),
    notes: 'From the table on Wikipedia\'s page, as it was when last read.',
    replacedBy: replacedList,
  }
}

export const honourTemplates: Template[] = (['player', 'manager', 'club', 'stadium', 'country'] as const).map(honourTemplate)

/** The list a person keeps by hand that asks the same as this question's honour, if there is one. */
export function replacedList(values: SlotValues, facts: Facts): string | null {
  return values.honour === undefined ? null : honour(values, facts).replaces
}
