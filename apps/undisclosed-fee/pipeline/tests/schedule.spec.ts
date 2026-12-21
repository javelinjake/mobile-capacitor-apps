import type { QuestionRow } from '../src/steps/questions'
import { describe, expect, it } from 'vitest'
import config from '../src/packs/football/config'
import { pickDay } from '../src/steps/schedule'

const question = (id: string, extra: Partial<QuestionRow> = {}): QuestionRow => ({ id, templateId: 't', slotValues: {}, slotEntities: [`club-${id}`], prompt: id, topic: ['england', 'managers', 'cult-heroes'][Number(id) % 3]!, answerKind: 'player', difficulty: 'easy', status: 'approved', decidedBy: null, listBased: false, flags: [], sources: [], notes: null, ...extra })
// Stricter than the shipped settings, so the limits have something to bite on whatever those are tuned to.
const rules = { ...config.schedule, maxMedium: 1, cooldownDays: 21 }
const pool = Array.from({ length: 30 }, (_, i) => question(String(i)))

describe('a matchday', () => {
  it('is five questions from at least three topics, the same each time', () => {
    const day = pickDay('2027-01-02', pool, [], rules)!
    expect(day).toHaveLength(5)
    expect(new Set(day.map(q => q.topic)).size).toBeGreaterThanOrEqual(3)
    expect(pickDay('2027-01-02', pool, [], rules)).toEqual(day)
  })

  it('takes at most one list and one medium question', () => {
    const hard = pool.map((q, i) => ({ ...q, listBased: i % 2 === 0, difficulty: i % 2 === 1 && i > 3 ? 'medium' as const : 'easy' as const }))
    const day = pickDay('2027-01-02', hard, [], rules)
    expect(day?.filter(q => q.listBased).length ?? 0).toBeLessThanOrEqual(1)
    expect(day?.filter(q => q.difficulty === 'medium').length ?? 0).toBeLessThanOrEqual(1)
  })

  it('never names one club twice in a day', () => {
    expect(pickDay('2027-01-02', pool.map(q => ({ ...q, slotEntities: ['same'] })), [], rules)).toBeNull()
  })

  it('holds a club back for three weeks', () => {
    const history = [{ day: '2027-01-01', questions: pool.slice(0, 26) }]
    expect(pickDay('2027-01-21', pool, history, rules)).toBeNull()
    expect(pickDay('2027-01-22', pool, history, rules)).toHaveLength(5)
  })
})
