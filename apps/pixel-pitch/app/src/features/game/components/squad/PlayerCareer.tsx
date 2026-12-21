import type { Career, CareerStat, Position } from '@ld/pixel-pitch-core'
import { emptyCareer, milestoneWords, trophiesOf } from '@ld/pixel-pitch-core'
import { useGameConfig } from '../../queries/use-game'

const day = (at: number) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

/** One figure in the record: always the same size, so the grid never moves as numbers grow. */
function Figure({ label, value }: { label: string, value: number }) {
  return (
    <div className="flex flex-col items-center bg-base-200 px-1 py-2">
      <span className="text-2xl font-bold text-primary tabular-nums">{value.toLocaleString('en-GB')}</span>
      <span className="text-xs text-muted">{label}</span>
    </div>
  )
}

/**
 * A footballer's record for this club: league, cup and Gauntlet matches (friendlies apart), the keeper's and
 * defenders' figures where they matter, trophies, and how far to each next milestone.
 */
export function PlayerCareer({ career: saved, position }: { career: Career | undefined, position: Position }) {
  const config = useGameConfig()
  const career = saved ?? emptyCareer()
  const { stats } = career
  const back = position === 'GK' || position === 'DEF'
  const values: Record<CareerStat, number> = { apps: stats.apps, goals: stats.goals, saves: stats.saves, cleanSheets: stats.cleanSheets, trophies: trophiesOf(stats) }
  const shown: CareerStat[] = position === 'GK' ? ['apps', 'saves', 'cleanSheets', 'trophies'] : back ? ['apps', 'cleanSheets', 'goals', 'trophies'] : ['apps', 'goals', 'trophies']
  const next = shown.flatMap((stat) => {
    const count = config.matchday.milestones[stat].find(mark => mark > values[stat])
    return count ? [{ stat, count, have: values[stat] }] : []
  })
  if (!saved || stats.apps + career.friendly.apps === 0)
    return <p className="text-muted">No matches for the club yet. Their record starts with their first match from now on.</p>
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-4 gap-1" aria-label="Record">
        <Figure label="Apps" value={stats.apps} />
        {position === 'GK' ? <Figure label="Saves" value={stats.saves} /> : <Figure label="Goals" value={stats.goals} />}
        {back ? <Figure label="Clean sheets" value={stats.cleanSheets} /> : <Figure label="Wins" value={stats.wins} />}
        <Figure label="Trophies" value={trophiesOf(stats)} />
      </div>
      <ul className="flex flex-col gap-0.5 bg-base-200 px-3 py-2 text-sm">
        <li className="flex justify-between">
          <span className="text-muted">Wins</span>
          <span className="tabular-nums">{stats.wins}</span>
        </li>
        <li className="flex justify-between">
          <span className="text-muted">Cup matches</span>
          <span className="tabular-nums">{stats.cupApps}</span>
        </li>
        <li className="flex justify-between">
          <span className="text-muted">Gauntlet matches</span>
          <span className="tabular-nums">{stats.gauntletApps}</span>
        </li>
        <li className="flex justify-between">
          <span className="text-muted">Titles · cups</span>
          <span className="tabular-nums">{`${stats.titles} · ${stats.cups}`}</span>
        </li>
        <li className="flex justify-between">
          <span className="text-muted">Friendlies (not counted)</span>
          <span className="tabular-nums">{`${career.friendly.apps} apps, ${career.friendly.goals} goals`}</span>
        </li>
        {career.first !== null
          ? (
              <li className="flex justify-between">
                <span className="text-muted">First · latest match</span>
                <span>{`${day(career.first)} · ${day(career.last ?? career.first)}`}</span>
              </li>
            )
          : null}
      </ul>
      {next.length > 0
        ? (
            <section className="flex flex-col gap-1.5" aria-label="Next milestones">
              <h3 className="font-display text-xs text-muted">Next milestones</h3>
              {next.map(item => (
                <div key={item.stat} className="flex flex-col gap-1">
                  <div className="flex justify-between text-sm">
                    <span>{milestoneWords(item)}</span>
                    <span className="text-muted tabular-nums">{`${item.have} / ${item.count}`}</span>
                  </div>
                  <div className="h-2 bg-base-200" role="progressbar" aria-label={milestoneWords(item)} aria-valuenow={item.have} aria-valuemin={0} aria-valuemax={item.count}>
                    <div className="h-2 bg-primary" style={{ width: `${Math.min(100, (item.have / item.count) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </section>
          )
        : null}
    </div>
  )
}
