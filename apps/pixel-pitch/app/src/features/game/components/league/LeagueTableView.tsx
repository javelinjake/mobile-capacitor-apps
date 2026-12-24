import type { TableRow } from '@ld/pixel-pitch-core'
import { Link } from 'react-router'
import { RivalShield } from '../RivalShield'

const gd = (row: TableRow) => row.goalsFor - row.goalsAgainst
const signed = (value: number) => (value > 0 ? `+${value}` : String(value))

/** Who is ahead in the race for the title, in a line. */
function titleRace(rows: readonly TableRow[]): string {
  const club = rows.findIndex(row => row.isClub)
  if (club < 0 || rows.length < 2)
    return ''
  if (club === 0) {
    const gap = rows[0].points - rows[1].points
    return gap > 0 ? `You lead by ${gap} ${gap === 1 ? 'point' : 'points'}. Go up from the top to be champions.` : `Level at the top with ${rows[1].name}. Stay ahead to go up as champions.`
  }
  const gap = rows[0].points - rows[club].points
  return `${rows[0].name} lead, ${gap} ${gap === 1 ? 'point' : 'points'} ahead of you. Be top when you go up to be champions.`
}

/**
 * The league table: place, club, played, won, drawn, lost, goal difference and points, the club's own row picked
 * out. Each rival's row opens their team page.
 */
export function LeagueTableView({ rows }: { rows: readonly TableRow[] }) {
  return (
    <section className="flex flex-col gap-1.5" aria-label="League table">
      <div className="bg-base-100 shadow-[inset_0_0_0_2px_var(--color-slate)]">
        <table className="w-full table-fixed text-left text-sm">
          <thead>
            <tr className="pp-label">
              <th className="w-6 py-2 pl-2 font-semibold">#</th>
              <th className="py-2 font-semibold">Club</th>
              <th className="w-6 py-2 text-right font-semibold" title="Played">P</th>
              <th className="w-6 py-2 text-right font-semibold" title="Won">W</th>
              <th className="w-6 py-2 text-right font-semibold" title="Drawn">D</th>
              <th className="w-6 py-2 text-right font-semibold" title="Lost">L</th>
              <th className="w-9 py-2 text-right font-semibold" title="Goal difference">GD</th>
              <th className="w-10 py-2 pr-2 text-right font-semibold" title="Points">Pts</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, place) => (
              <tr key={row.isClub ? 'club' : `rival-${row.index}`} className={row.isClub ? 'bg-raised font-bold text-primary shadow-[inset_4px_0_0_var(--color-primary)]' : 'border-t-2 border-slate'}>
                <td className="py-2 pl-2 tabular-nums">{place + 1}</td>
                <td className="truncate py-1">
                  {row.isClub
                    ? <span className="block truncate py-1">{row.name}</span>
                    : (
                        <Link to={`/league/team/${row.index}`} className="flex min-h-11 items-center gap-1.5" aria-label={`${row.name}: see their team`}>
                          <RivalShield index={row.index} size={14} />
                          <span className="truncate underline decoration-slate-light underline-offset-2">{row.name}</span>
                        </Link>
                      )}
                </td>
                <td className="py-2 text-right tabular-nums">{row.played}</td>
                <td className="py-2 text-right tabular-nums">{row.won}</td>
                <td className="py-2 text-right tabular-nums">{row.drawn}</td>
                <td className="py-2 text-right tabular-nums">{row.lost}</td>
                <td className="py-2 text-right tabular-nums">{signed(gd(row))}</td>
                <td className="py-2 pr-2 text-right font-bold tabular-nums">{row.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <span className="text-sm text-muted" role="status">{titleRace(rows)}</span>
    </section>
  )
}
