import type { Topic } from '@ld/undisclosed-fee-core'
import type { Route } from '../api'
import type { QuestionFilter } from '../read'
import { topicIds } from '../../pack'
import { DIFFICULTIES } from '../../rules'
import { addAnswer, createQuestion, decide, editQuestion, pinShare, refreshQuestion, removeAnswer, restoreAnswer, setAnswerNote, setRelevance, writableKinds } from '../edit'
import { maybeNumber, maybeText, maybeTexts, nullableNumber, nullableText, oneOf, queryNumber, queryText, text } from '../input'
import { ReviewError } from '../log'
import { getQuestion, listQuestions } from '../read'

const DECISIONS = ['approved', 'rejected', 'retired'] as const

export const questionRoutes: Route[] = [
  {
    method: 'GET',
    path: '/questions',
    handle: ({ ctx }, { query }) => {
      const decided = query.get('decided')
      const filter: QuestionFilter = {
        status: queryText(query, 'status')?.split(',').filter(Boolean),
        topic: queryText(query, 'topic'),
        difficulty: queryText(query, 'difficulty'),
        kind: queryText(query, 'kind'),
        template: queryText(query, 'template'),
        flag: queryText(query, 'flag'),
        search: queryText(query, 'search'),
        decided: decided === 'yes' ? true : decided === 'no' ? false : undefined,
        limit: queryNumber(query, 'limit'),
        offset: queryNumber(query, 'offset'),
      }
      return listQuestions(ctx, filter)
    },
  },
  {
    method: 'POST',
    path: '/questions',
    handle: async ({ ctx }, { body }) => {
      const id = await createQuestion(ctx, {
        prompt: text(body, 'prompt'),
        topic: oneOf(text(body, 'topic'), topicIds(ctx.pack), 'topic') as Topic,
        answerKind: oneOf(text(body, 'answerKind'), writableKinds(ctx.pack), 'answerKind')!,
        difficulty: oneOf(maybeText(body, 'difficulty'), DIFFICULTIES, 'difficulty'),
        notes: maybeText(body, 'notes'),
        slotEntities: maybeTexts(body, 'slotEntities'),
      })
      return { id }
    },
  },
  { method: 'GET', path: '/questions/:id', handle: ({ ctx }, { params }) => getQuestion(ctx, params.id!) },
  {
    method: 'PATCH',
    path: '/questions/:id',
    handle: async ({ ctx }, { params, body }) => {
      await editQuestion(ctx, params.id!, {
        prompt: maybeText(body, 'prompt'),
        topic: oneOf(maybeText(body, 'topic'), topicIds(ctx.pack), 'topic') as Topic | undefined,
        difficulty: oneOf(maybeText(body, 'difficulty'), DIFFICULTIES, 'difficulty'),
        notes: nullableText(body, 'notes'),
        slotEntities: maybeTexts(body, 'slotEntities'),
      })
      return getQuestion(ctx, params.id!)
    },
  },
  {
    method: 'POST',
    path: '/questions/:id/answers',
    handle: async ({ ctx }, { params, body }) => {
      await addAnswer(ctx, params.id!, text(body, 'entityId'), { relevance: maybeNumber(body, 'relevance'), note: maybeText(body, 'note') })
      return getQuestion(ctx, params.id!)
    },
  },
  {
    method: 'PATCH',
    path: '/questions/:id/answers/:entityId',
    handle: async ({ ctx }, { params, body }) => {
      const { id, entityId } = params as { id: string, entityId: string }
      const relevance = maybeNumber(body, 'relevance')
      const share = nullableNumber(body, 'share')
      const note = nullableText(body, 'note')
      if (relevance === undefined && share === undefined && note === undefined)
        throw new ReviewError('Send relevance, share or note.')
      if (relevance !== undefined)
        await setRelevance(ctx, id, entityId, relevance)
      if (share !== undefined)
        await pinShare(ctx, id, entityId, share)
      if (note !== undefined)
        await setAnswerNote(ctx, id, entityId, note)
      return getQuestion(ctx, id)
    },
  },
  {
    method: 'DELETE',
    path: '/questions/:id/answers/:entityId',
    handle: async ({ ctx }, { params, query, body }) => {
      await removeAnswer(ctx, params.id!, params.entityId!, maybeText(body, 'reason') ?? queryText(query, 'reason'))
      return getQuestion(ctx, params.id!)
    },
  },
  {
    method: 'POST',
    path: '/questions/:id/exclusions/:entityId/restore',
    handle: async ({ ctx }, { params }) => {
      await restoreAnswer(ctx, params.id!, params.entityId!)
      return getQuestion(ctx, params.id!)
    },
  },
  {
    method: 'POST',
    path: '/questions/:id/decision',
    handle: async ({ ctx }, { params, body }) => {
      await decide(ctx, params.id!, oneOf(text(body, 'decision'), DECISIONS, 'decision')!, maybeText(body, 'reason'))
      return getQuestion(ctx, params.id!)
    },
  },
  {
    method: 'POST',
    path: '/questions/:id/refresh',
    handle: async ({ ctx }, { params }) => {
      await refreshQuestion(ctx, params.id!)
      return getQuestion(ctx, params.id!)
    },
  },
]
