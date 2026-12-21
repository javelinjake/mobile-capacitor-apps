import type { CollectionAfterChangeHook, Where } from 'payload'
import type { DayResultDoc, SigningDoc } from './play-store'
import { sendPushToUser } from '@ld/backend'
import { dayTotals, feeForShare, fillGaps, formatFee, validShares } from '@ld/undisclosed-fee-core'
import { APIError } from 'payload'
import { edition } from '../edition'
import { clearQuizCache, loadQuiz, questionOf } from './load'
import { ownerOf, toSigning } from './play-store'

// Accepting an answer report: the one time a fee changes after it was signed. The admin first adds the person to the
// question's answers (and to People if they were missing), then sets the report to accepted, with `acceptedPerson`
// when the player could not pick them. The signing is re-scored, the day's total corrected, and the player told.

const all = { depth: 0, pagination: false, overrideAccess: true } as const

interface ReportDoc { id: number, owner: number | { id: number }, day: string, index: number, questionId: string, status: string, acceptedPerson?: string | null }

export const acceptReport: CollectionAfterChangeHook = async ({ doc, previousDoc, req }) => {
  const report = doc as ReportDoc
  if (report.status !== 'accepted' || (previousDoc as ReportDoc | undefined)?.status === 'accepted')
    return doc
  const owner = ownerOf(report)
  clearQuizCache()
  const quiz = await loadQuiz(req.payload)
  const where: Where = { and: [{ owner: { equals: owner } }, { day: { equals: report.day } }] }
  const signings = (await req.payload.find({ collection: 'signings', where, ...all, limit: 50, req })).docs as unknown as SigningDoc[]
  const target = signings.find(s => s.index === report.index)
  if (!target)
    throw new APIError('That player has no signing for that question.', 400)
  const person = report.acceptedPerson || target.person
  const share = person ? validShares(questionOf(quiz, target.questionId)).get(person) : undefined
  if (!person || share === undefined)
    throw new APIError('Add the person to the question\'s answers first (and set acceptedPerson if the player could not pick them).', 400)
  const { band, fee } = feeForShare(share, quiz.config)
  await req.payload.update({ collection: 'signings', id: target.id, data: { person, band, fee, share, panic: null } as never, ...all, req })

  const after = signings.map(s => toSigning(s.id === target.id ? { ...s, person, band, fee, share, panic: null } : s))
  const totals = dayTotals({ dayKey: report.day, startedAt: 0, signings: after }, quiz.config)
  const result = (await req.payload.find({ collection: 'day-results', where, ...all, limit: 1, req })).docs[0] as unknown as DayResultDoc | undefined
  if (result)
    await req.payload.update({ collection: 'day-results', id: result.id, data: { totalSpend: totals.totalSpend, panicBuys: totals.panicBuys } as never, ...all, req })

  const words = edition().copy.push
  try {
    await sendPushToUser(req.payload, owner, { title: words.answerAcceptedTitle, body: fillGaps(words.answerAccepted, { question: report.index + 1, fee: formatFee(totals.totalSpend) }), data: { path: '/today' } }, { req })
  }
  catch {
    // The corrected total is what matters; they will see it next time they look.
  }
  return doc
}
