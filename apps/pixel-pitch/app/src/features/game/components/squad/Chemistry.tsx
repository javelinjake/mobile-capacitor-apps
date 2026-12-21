import type { Fielded, LineupScore } from '@ld/pixel-pitch-core'
import { formatPercent } from '@ld/utils/number/format-number'
import { chemistryLinks, chemistryRule, flagOf, nationName } from '../../lib/chemistry'
import { useGameConfig } from '../../queries/use-game'

/** A nation's flag, pixel-sharp, with its name beside it when `named`. */
export function NationFlag({ nation, named = false, className = '' }: { nation: number, named?: boolean, className?: string }) {
  const src = flagOf(nation)
  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      {src ? <img src={src} alt={named ? '' : nationName(nation)} className="pixel inline-block h-2.5 w-3.5 shrink-0" /> : null}
      {named ? <span>{nationName(nation)}</span> : null}
    </span>
  )
}

/** A player's chemistry as pips: ●●○ for two of three. */
export function ChemPips({ pips, max, className = '' }: { pips: number, max: number, className?: string }) {
  return (
    <span className={`inline-flex gap-0.5 ${className}`} role="img" aria-label={`Chemistry ${pips} of ${max}`}>
      {Array.from({ length: max }, (_, index) => (
        <span key={index} className={`h-1.5 w-1.5 ${index < pips ? 'bg-success' : 'bg-base-300'}`} />
      ))}
    </span>
  )
}

/**
 * The line-up's chemistry, under the pitch: the total out of the most there can be, what it adds to the score, which
 * nations and album teams are linking up, and the rule in a sentence, so a lower-rated player lifting the score makes
 * sense.
 */
export function ChemistryPanel({ score, players }: { score: LineupScore, players: ReadonlyArray<Fielded | null> }) {
  const { chemistry: rules } = useGameConfig()
  const links = chemistryLinks(players)
  return (
    <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Chemistry">
      <div className="flex items-baseline justify-between">
        <span className="pp-label">Chemistry</span>
        <span className="tabular-nums">
          <span className="text-lg font-bold text-primary">{score.pips}</span>
          <span className="text-muted">{` / ${score.maxPips}`}</span>
          <span className={`ml-2 font-bold ${score.chemistry > 0 ? 'text-success' : 'text-muted'}`}>{`${formatPercent(score.chemistry, { decimals: 1, signed: true })}`}</span>
        </span>
      </div>
      <div className="flex h-2.5 gap-0.5" role="meter" aria-label="Chemistry" aria-valuenow={score.pips} aria-valuemin={0} aria-valuemax={score.maxPips}>
        {Array.from({ length: score.maxPips }, (_, index) => <span key={index} className={`flex-1 ${index < score.pips ? 'bg-success' : 'bg-base-200'}`} />)}
      </div>
      {links.length > 0
        ? (
            <ul className="flex flex-wrap gap-1.5" aria-label="Linking up">
              {links.map(link => (
                <li key={`${link.kind}-${link.label}`} className={`flex items-center gap-1 px-1.5 text-sm ${link.kind === 'team' ? 'bg-warning/20 text-warning' : 'bg-success/15 text-success'}`}>
                  {link.nation !== undefined ? <NationFlag nation={link.nation} /> : <span aria-hidden="true">★</span>}
                  {`${link.count} from ${link.label}`}
                </li>
              ))}
            </ul>
          )
        : <span className="text-sm text-muted">Nobody is linking up: your five are all from different nations.</span>}
      <span className="text-sm text-muted">{chemistryRule(rules)}</span>
    </section>
  )
}
