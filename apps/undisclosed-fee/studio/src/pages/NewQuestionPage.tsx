import { useNavigate } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { NewQuestionForm } from '@/features/questions/NewQuestionForm'

export function NewQuestionPage() {
  const navigate = useNavigate()
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Write a question">It starts as flagged with no answers. Add answers next, then approve it.</PageHeader>
      <NewQuestionForm onCreated={id => navigate(`/questions/${encodeURIComponent(id)}`)} />
    </div>
  )
}
