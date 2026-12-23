import type { Fielded, FormationId, FormationOption, LineupScore, Odds, Rival } from '@ld/pixel-pitch-core'
import { describeSkill, FORMATIONS } from '@ld/pixel-pitch-core'
import { formatPercent } from '@ld/utils/number/format-number'
import { Link } from 'react-router'
import { useGameConfig } from '../../queries/use-game'
import { ChemistryPanel } from './Chemistry'
import { PitchKey } from './LineupPitch'

function Bar({ label, value, max, colour }: { label: string, value: number, max: number, colour: string }) {
  return (
    <>
      <span className="text-sm font-bold">{label}</span>
      <div className="h-2.5 bg-base-200" role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={max}>
        <div className="h-full" style={{ width: `${Math.min(100, (value / max) * 100)}%`, background: colour }} />
      </div>
      <span className="text-right tabular-nums">{Math.round(value)}</span>
    </>
  )
}

/**
 * The next match at a glance, above the pitch: your line-up's score against the rival's rating, the odds, and one
 * suggestion at most, a formation that would do better with your best five. What the score is made of is behind "Why
 * this score" (`WhyThisScore`), so the pitch is on the first screen.
 */
export function Matchup({ score, rival, odds, formation, best, gain, warmup, onSwitch, onWhy }: {
  score: LineupScore
  rival: Rival
  odds: Odds
  formation: FormationId
  best: FormationOption | undefined
  /** What switching to `best` changes (`visibleGain`), or null when the formation picked is as good. */
  gain: string | null
  warmup: number
  onSwitch: (option: FormationOption) => void
  onWhy: () => void
}) {
  return (
    <section className="flex flex-col gap-2.5 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Next match">
      <div className="flex items-end gap-3">
        <div className="flex flex-col gap-1">
          <span className="pp-label">Line-up score</span>
          <span className="text-3xl leading-none font-bold text-primary tabular-nums">{score.overall}</span>
        </div>
        <span className="pb-1 text-muted">v</span>
        <Link to={`/league/team/${rival.index}`} className="-mt-2 flex min-h-11 min-w-0 flex-1 flex-col justify-end gap-1" aria-label={`${rival.name}, rated ${rival.rating}: see their team`}>
          <span className="pp-label truncate underline decoration-slate-light underline-offset-2">{`${rival.name} · ${FORMATIONS[rival.formation].name}`}</span>
          <span className="text-3xl leading-none font-bold tabular-nums">{rival.rating}</span>
        </Link>
      </div>
      <div className="flex h-2.5 gap-0.5" aria-hidden="true">
        <span className="bg-success" style={{ width: formatPercent(odds.win) }} />
        <span className="bg-warning" style={{ width: formatPercent(odds.draw) }} />
        <span className="bg-error" style={{ width: formatPercent(odds.loss) }} />
      </div>
      <span className="text-sm tabular-nums">{`Win ${formatPercent(odds.win)} · Draw ${formatPercent(odds.draw)} · Loss ${formatPercent(odds.loss)}`}</span>
      {warmup > 0 ? <span className="text-sm text-success">{`Includes your warm-up: ${formatPercent(warmup, { signed: true })} attack.`}</span> : null}
      {best && gain !== null
        ? (
            <button type="button" data-sound="swap" className="btn btn-primary h-auto min-h-12 px-3 py-2 leading-snug whitespace-normal" onClick={() => onSwitch(best)}>
              {`Switch to ${FORMATIONS[best.formation].name} with your best five: ${gain}`}
            </button>
          )
        : best ? <span className="text-sm text-success">{`${FORMATIONS[formation].name} is your best formation against them.`}</span> : null}
      <button type="button" className="btn btn-outline min-h-11 justify-between px-3 text-base" aria-haspopup="dialog" onClick={onWhy}>
        <span className="whitespace-nowrap">Why this score</span>
        <span className="flex items-center gap-3 text-sm whitespace-nowrap text-muted tabular-nums">
          <span>{`ATT ${Math.round(score.att)}`}</span>
          <span>{`DEF ${Math.round(score.def)}`}</span>
          <span className="max-[359px]:hidden">{`Chem ${score.pips}/${score.maxPips}`}</span>
          <span aria-hidden="true">›</span>
        </span>
      </button>
    </section>
  )
}

/**
 * Everything behind the score, in a sheet: the line-up against the best one there is for this match, what the colours
 * on the pitch mean, chemistry, attack and defence, and the skills in play.
 */
export function WhyThisScore({ score, odds, rival, formation, best, gain, players, album }: {
  score: LineupScore
  odds: Odds
  rival: Rival
  formation: FormationId
  best: FormationOption | undefined
  gain: string | null
  players: ReadonlyArray<Fielded | null>
  album: number
}) {
  return (
    <div className="flex flex-col gap-3 pb-2">
      {best && gain !== null
        ? (
            <table className="w-full text-right text-base tabular-nums [&_td]:border-t-2 [&_td]:border-slate [&_td]:py-2 [&_tbody_th]:border-t-2 [&_tbody_th]:border-slate [&_tbody_th]:text-left [&_th]:font-normal">
              <caption className="pb-1.5 text-left text-sm text-muted">{`Against ${rival.name}`}</caption>
              <thead className="text-sm text-muted">
                <tr>
                  <th scope="col" className="text-left">Five</th>
                  <th scope="col">ATT</th>
                  <th scope="col">DEF</th>
                  <th scope="col">Win</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">{`Now · ${FORMATIONS[formation].name}`}</th>
                  <td>{Math.round(score.att)}</td>
                  <td>{Math.round(score.def)}</td>
                  <td>{formatPercent(odds.win)}</td>
                </tr>
                <tr>
                  <th scope="row">{`Best · ${FORMATIONS[best.formation].name}`}</th>
                  <td>{Math.round(best.att)}</td>
                  <td>{Math.round(best.def)}</td>
                  <td>{formatPercent(best.odds.win)}</td>
                </tr>
              </tbody>
            </table>
          )
        : null}
      <LineupDetail score={score} album={album} />
      <ChemistryPanel score={score} players={players} />
      <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="On the pitch">
        <span className="pp-label">The numbers on the pitch</span>
        <PitchKey />
      </section>
    </div>
  )
}

/** What the lineup is made of: attack and defence, and the album's bonus on top (chemistry has its own panel). */
function LineupDetail({ score, album }: { score: LineupScore, album: number }) {
  const config = useGameConfig()
  return (
    <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Line-up strength">
      <div className="grid grid-cols-[2.75rem_1fr_2rem] items-center gap-x-2.5 gap-y-1.5">
        <Bar label="ATT" value={score.att} max={120} colour="var(--color-error)" />
        <Bar label="DEF" value={score.def} max={120} colour="var(--color-accent)" />
      </div>
      {album > 0 ? <span className="text-sm text-success">{`Album ${formatPercent(album, { signed: true })} team power, for every album team you have finished`}</span> : null}
      <div className="flex flex-col gap-1" aria-label="Skills in the line-up">
        <span className="pp-label">Skills in the line-up</span>
        {score.skills.length > 0
          ? (
              <ul className="flex flex-col gap-0.5">
                {score.skills.map(skill => (
                  <li key={skill.id} className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="text-warning">{`${config.skills.defs[skill.id].name} ${skill.level}`}</span>
                    <span className="text-right text-muted">{describeSkill(skill.id, skill.level, config)}</span>
                  </li>
                ))}
              </ul>
            )
          : <span className="text-sm text-muted">{`None yet. A player's skill unlocks when his card reaches ${'★'.repeat(config.skills.unlockStars)}. The same skill twice counts once.`}</span>}
      </div>
    </section>
  )
}
