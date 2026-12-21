import { useNavigate } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { NewListForm } from '@/features/lists/NewListForm'

export function NewListPage() {
  const navigate = useNavigate()
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="New list">A hand-kept list makes one question, such as a squad, a final's line-ups or an award's winners. It is saved as a file in the repository.</PageHeader>
      <NewListForm onCreated={id => navigate(`/lists/${id}`)} />
    </div>
  )
}
