import type { FullContext } from '../src/context'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { validateContent } from '@ld/undisclosed-fee-core'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { footballPack } from '../src/packs/football'
import { addAnswer, createQuestion, decide, editQuestion, pinShare, refreshQuestion, removeAnswer, restoreAnswer, setRelevance } from '../src/review/edit'
import { ReviewError } from '../src/review/log'
import { getQuestion, listQuestions, searchEntities } from '../src/review/read'
import { undo } from '../src/review/undo'
import { exportContent } from '../src/steps/export'
import { run } from '../src/steps/run'
import { LIST, SCOPE, SEED, worldContext } from './world'

const BOTH = 'played-for-both-northtown-southport-rovers'
const again = (ctx: FullContext) => run(ctx, { scope: SCOPE, lists: [LIST] })
const names = async (ctx: FullContext, id: string) => (await getQuestion(ctx, id)).answers.map(a => a.name).sort()

/** Someone the data never names as an answer, to add by hand. */
async function outsider(ctx: FullContext, name = 'Hand Pickington'): Promise<string> {
  const id = name.toLowerCase().replace(/ /g, '-')
  await ctx.db.query(`insert into pipeline.entities (id, kind, name, fame, meta) values ($1, 'person', $2, 80, '{"role":"player"}')`, [id, name])
  return id
}

describe('hand edits', () => {
  let ctx: FullContext
  beforeAll(async () => {
    ctx = await worldContext()
    await again(ctx)
  })
  afterAll(() => ctx.db.close())

  it('keeps an added answer, a removed one and a pinned share through a full run', async () => {
    const hand = await outsider(ctx)
    const before = await getQuestion(ctx, BOTH)
    const dropped = before.answers.at(-1)!
    const kept = before.answers[0]!
    await addAnswer(ctx, BOTH, hand, { relevance: 4, note: 'Played one cup game for each' })
    await removeAnswer(ctx, BOTH, dropped.entityId, 'never played a league game')
    await pinShare(ctx, BOTH, kept.entityId, 0.2)
    await again(ctx)

    const after = await getQuestion(ctx, BOTH)
    expect(after.question.decidedBy).toBe('review')
    const added = after.answers.find(a => a.entityId === hand)!
    expect(added).toMatchObject({ manual: true, backedBy: ['editor'], verified: true, note: 'Played one cup game for each', relevance: 4 })
    expect(after.answers.some(a => a.entityId === dropped.entityId)).toBe(false)
    expect(after.excluded).toEqual([{ entityId: dropped.entityId, name: dropped.name, reason: 'never played a league game' }])
    expect(after.answers.find(a => a.entityId === kept.entityId)).toMatchObject({ share: 0.2, shareSource: 'manual' })
    expect(after.totalShare).toBeLessThanOrEqual(1)
  })

  it('does not let a later run judge a decided question again', async () => {
    await decide(ctx, BOTH, 'rejected', 'too easy')
    await again(ctx)
    const view = await getQuestion(ctx, BOTH)
    expect(view.question.status).toBe('rejected')
    expect(view.question.flags).toContain('rejected:too easy')
    await decide(ctx, BOTH, 'approved')
    expect((await getQuestion(ctx, BOTH)).question.flags.some(f => f.startsWith('rejected:'))).toBe(false)
  })

  it('refreshes from the data, keeping what a person did', async () => {
    const view = await getQuestion(ctx, BOTH)
    const lost = view.answers.find(a => !a.manual && a.shareSource !== 'manual')!
    // As if the data had gained an answer since the question was decided.
    await ctx.db.query('delete from pipeline.question_answers where question_id = $1 and entity_id = $2', [BOTH, lost.entityId])
    await refreshQuestion(ctx, BOTH)
    const after = await getQuestion(ctx, BOTH)
    expect(after.answers.some(a => a.entityId === lost.entityId)).toBe(true)
    expect(after.answers.some(a => a.manual)).toBe(true)
    expect(after.excluded).toHaveLength(1)
  })

  it('puts back an answer taken out, with what backs it', async () => {
    const [out] = (await getQuestion(ctx, BOTH)).excluded
    await restoreAnswer(ctx, BOTH, out!.entityId)
    const view = await getQuestion(ctx, BOTH)
    expect(view.excluded).toEqual([])
    expect(view.answers.find(a => a.entityId === out!.entityId)).toMatchObject({ manual: false })
    expect(view.answers.find(a => a.entityId === out!.entityId)!.factIds.length).toBeGreaterThan(0)
    await expect(restoreAnswer(ctx, BOTH, out!.entityId)).rejects.toThrow(/not taken out/)
    await removeAnswer(ctx, BOTH, out!.entityId, 'never played a league game')
  })

  it('undoes the latest change exactly, and only the latest', async () => {
    const before = await names(ctx, BOTH)
    const prompt = (await getQuestion(ctx, BOTH)).question.prompt
    await editQuestion(ctx, BOTH, { prompt: 'Name anyone who turned out for both clubs' })
    await setRelevance(ctx, BOTH, (await getQuestion(ctx, BOTH)).answers[0]!.entityId, 1)
    const [relevance, edit] = (await getQuestion(ctx, BOTH)).history
    await expect(undo(ctx, edit!.id)).rejects.toThrow(ReviewError)
    await undo(ctx, relevance!.id)
    await undo(ctx)
    const after = await getQuestion(ctx, BOTH)
    expect(after.question.prompt).toBe(prompt)
    expect(await names(ctx, BOTH)).toEqual(before)
    expect(after.history.slice(0, 2).every(h => h.undone)).toBe(true)
  })

  it('writes a question by hand that runs leave alone and the game takes', async () => {
    const hand = await outsider(ctx, 'Cult Heroton')
    const id = await createQuestion(ctx, { prompt: 'Name a cult hero of the 1990s', topic: 'cult-heroes', answerKind: 'player' })
    expect(id).toBe('manual-name-a-cult-hero-of-the-1990s')
    await expect(decide(ctx, id, 'approved')).rejects.toThrow(/at least one answer/)
    const someone = (await searchEntities(ctx, 'Aington', { kind: 'person' }))[0]!
    await addAnswer(ctx, id, someone.id)
    await addAnswer(ctx, id, hand, { relevance: 5 })
    await expect(addAnswer(ctx, id, hand)).rejects.toThrow(/already an answer/)
    await decide(ctx, id, 'approved')
    await again(ctx)
    const view = await getQuestion(ctx, id)
    expect(view.question).toMatchObject({ status: 'approved', templateId: 'manual', answerKind: 'player' })
    expect(view.answers.map(a => a.name).sort()).toEqual(['Cult Heroton', 'Player Aington'])
    expect(view.answers.every(a => a.share! > 0)).toBe(true)

    const out = mkdtempSync(join(tmpdir(), 'fee-'))
    await exportContent(ctx, { out, seed: SEED })
    const read = (key: string) => JSON.parse(readFileSync(join(out, `${key}.json`), 'utf8'))[key]
    const bundle = { people: read('people'), questions: read('questions'), matchdays: read('matchdays') }
    expect(validateContent(bundle, footballPack.edition)).toEqual([])
    expect(bundle.questions.find((q: { id: string }) => q.id === id).answers).toHaveLength(2)
    expect(bundle.people.find((p: { name: string }) => p.name === 'Cult Heroton').kind).toBe('player')
  })

  it('refuses answers of the wrong kind and edits to a played question', async () => {
    const [club] = await searchEntities(ctx, 'Northtown', { kind: 'club' })
    await expect(addAnswer(ctx, BOTH, club!.id)).rejects.toThrow(/wants a person/)
    await ctx.db.query(`update pipeline.questions set status = 'used' where id = $1`, [BOTH])
    await expect(editQuestion(ctx, BOTH, { topic: 'england' })).rejects.toThrow(/already been played/)
    await ctx.db.query(`update pipeline.questions set status = 'approved' where id = $1`, [BOTH])
  })

  it('lists and filters questions for the review screens', async () => {
    const all = await listQuestions(ctx)
    expect(all.total).toBeGreaterThan(1)
    const decided = await listQuestions(ctx, { decided: true, search: 'cult hero' })
    expect(decided.rows.map(r => r.id)).toEqual(['manual-name-a-cult-hero-of-the-1990s'])
    expect(decided.rows[0]!.top).toHaveLength(2)
  })
})
