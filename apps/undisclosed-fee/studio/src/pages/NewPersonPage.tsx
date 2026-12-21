import { useNavigate, useSearchParams } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { AddPerson } from '@/features/people/AddPerson'
import { useSport } from '@/hooks/useSport'

export function NewPersonPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const sport = useSport()
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Add a person">{sport.lookup ? `Someone the data is missing: look them up on Wikidata to bring their ${sport.career}, or add them by hand.` : 'Someone the data is missing: add them by hand.'}</PageHeader>
      <AddPerson initial={params.get('q') ?? ''} onCreated={id => navigate(`/people/${encodeURIComponent(id)}`)} />
    </div>
  )
}
