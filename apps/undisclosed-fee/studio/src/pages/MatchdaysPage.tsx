import { PageHeader } from '@/components/PageHeader'
import { MatchdayCalendar } from '@/features/matchdays/MatchdayCalendar'

export function MatchdaysPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Matchdays">Five questions a day. Days up to today are played and locked; change any day after it.</PageHeader>
      <MatchdayCalendar />
    </div>
  )
}
