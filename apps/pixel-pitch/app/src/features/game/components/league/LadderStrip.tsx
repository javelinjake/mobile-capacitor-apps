import type { GameConfig } from '@ld/pixel-pitch-core'
import { generateRivals, leagueLabel, tierRating } from '@ld/pixel-pitch-core'

function range(tier: number, config: GameConfig) {
  const ratings = generateRivals(tier, config).map(rival => rival.rating)
  return `${Math.min(...ratings)}–${Math.max(...ratings)}`
}

/** A tier in small: P3, F1, S5, G, then G★1, G★2 for the titles won in the Grand League. */
function shortOf(tier: number, config: GameConfig) {
  const label = leagueLabel(tier, config)
  return label.titles > 0 ? `G★${label.titles}` : label.short
}

/** The next step up, in words: the next league, or the next Grand League title. */
function nextOf(tier: number, config: GameConfig) {
  const label = leagueLabel(tier + 1, config)
  return label.titles > 0 ? `Grand League title ${label.titles}` : label.name
}

/**
 * The ladder at a glance, bottom to top: six steps around the club's place, in short (P3 is Park League 3), with the
 * club marked and the next step named. Park, Floodlit and Stadium leagues count down to 1; the Grand League is the
 * top, and every step past it is another title won there. Underneath: what the next step is, and how strong its clubs
 * are.
 */
export function LadderStrip({ tier, config }: { tier: number, config: GameConfig }) {
  const first = Math.max(1, tier - 2)
  const steps = Array.from({ length: 6 }, (_, index) => first + index)
  const here = leagueLabel(tier, config)
  const levelling = tierRating(tier + 1, config) > tierRating(tier, config)
  return (
    <div className="flex flex-col gap-1">
      <ol className="grid grid-cols-6 gap-1" aria-label={`The ladder: you are in ${here.name}${here.titles > 0 ? ` with ${here.titles} ${here.titles === 1 ? 'title' : 'titles'}` : ''}, and ${nextOf(tier, config)} is next`}>
        {steps.map((step) => {
          const isHere = step === tier
          const passed = step < tier
          return (
            <li key={step} className={`flex flex-col items-center gap-0.5 py-1 ${isHere ? 'bg-raised shadow-[inset_0_0_0_3px_var(--color-primary)]' : passed ? 'bg-base-200' : 'bg-base-100 shadow-[inset_0_0_0_2px_var(--color-slate)]'}`}>
              <span className={`font-display text-xs ${isHere ? 'text-primary' : passed ? 'text-success' : 'text-muted'}`}>{shortOf(step, config)}</span>
              <span className={`text-[0.625rem] leading-none ${step === tier + 1 ? 'text-accent' : 'text-muted'}`}>{isHere ? 'YOU' : passed ? '✓' : step === tier + 1 ? 'next' : ''}</span>
            </li>
          )
        })}
      </ol>
      <span className="text-sm text-muted">
        {levelling
          ? `Next: ${nextOf(tier, config)}, clubs rated ${range(tier + 1, config)}. Park, Floodlit and Stadium leagues count down to 1; the Grand League is the top, and every title there is a star on your crest.`
          : `Next: ${nextOf(tier, config)}. Clubs from here up are as strong as they get (${range(tier, config)}): the climb is about your squad now.`}
      </span>
    </div>
  )
}
