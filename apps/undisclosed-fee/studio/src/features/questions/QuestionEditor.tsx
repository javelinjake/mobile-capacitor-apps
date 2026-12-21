import type { Change } from './queries'
import { EmptyState, ErrorState, LoadingState } from '@ld/ui'
import { useCallback } from 'react'
import { AnswerTable } from './AnswerTable'
import { DecisionBar } from './DecisionBar'
import { Problems } from './Problems'
import { PromptField } from './PromptField'
import { useChangeQuestion, useQuestion } from './queries'
import { QuestionHistory } from './QuestionHistory'
import { QuestionMeta } from './QuestionMeta'

/**
 * One question, all of it editable: wording, topic, difficulty, answers (add, take out, how strongly each belongs,
 * a share set by hand), and the decision. Every change saves at once and can be undone.
 */
export function QuestionEditor({ id, onDecided }: { id: string, onDecided?: () => void }) {
  const question = useQuestion(id)
  const mutation = useChangeQuestion(id)
  const { mutate } = mutation
  const change = useCallback((c: Change, after?: () => void) => mutate(c, { onSuccess: () => after?.() }), [mutate])

  if (question.isPending)
    return <LoadingState message="Opening the question..." inline />
  if (question.isError)
    return question.error.message.startsWith('There is no question') ? <EmptyState title="No such question" body={question.error.message} /> : <ErrorState title="Could not open the question" body={question.error.message} />
  const view = question.data
  const locked = view.question.status === 'used' || view.question.status === 'scheduled'
  const busy = mutation.isPending
  return (
    <article className="flex flex-col gap-5" aria-busy={busy}>
      <div className="flex flex-col gap-3">
        <PromptField key={view.question.id} prompt={view.question.prompt} change={change} busy={busy} locked={locked} />
        <QuestionMeta key={`${view.question.id}-meta`} view={view} change={change} busy={busy} locked={locked} />
      </div>
      <Problems view={view} />
      <AnswerTable view={view} change={change} busy={busy} locked={locked} />
      <QuestionHistory view={view} />
      <div className="sticky bottom-0 z-10 bg-base-100 pt-1 pb-3">
        <DecisionBar view={view} change={change} busy={busy} locked={locked} onDecided={onDecided} />
      </div>
    </article>
  )
}
