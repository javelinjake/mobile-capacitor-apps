import { ScreenContent } from '@ld/mobile-ui'
import { useSearchParams } from 'react-router'
import { CrewTab } from '@/features/game/components/crew/CrewTab'
import { LeagueCrewSwitch } from '@/features/game/components/crew/LeagueCrewSwitch'
import { LeagueTab } from '@/features/game/components/screens'

/** The Leagues tab: your league and its cups, or your crew, side by side under one switch (the bar has five tabs already). */
export function LeaguePage() {
  const [search, setSearch] = useSearchParams()
  const view = search.get('view') === 'crew' ? 'crew' : 'league'
  return (
    <ScreenContent>
      <div className="flex flex-col gap-3">
        <LeagueCrewSwitch view={view} onChange={next => setSearch(next === 'crew' ? { view: 'crew' } : {}, { replace: true })} />
        {view === 'crew' ? <CrewTab /> : <LeagueTab />}
      </div>
    </ScreenContent>
  )
}
