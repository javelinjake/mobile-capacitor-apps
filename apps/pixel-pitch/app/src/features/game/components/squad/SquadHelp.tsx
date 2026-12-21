import { copiesToUpgrade, MAX_RATING, RARITIES } from '@ld/pixel-pitch-core'
import { formatPercent } from '@ld/utils/number/format-number'
import { chemistryRule } from '../../lib/chemistry'
import { RARITY_LABEL } from '../../lib/packs'
import { useGameConfig } from '../../queries/use-game'

/** The squad's rules in a few lines, from the live numbers: chemistry, copies, stars, training and the bench. */
export function SquadHelp() {
  const config = useGameConfig()
  const { cards, shop } = config
  const steps = Array.from({ length: cards.maxStars - 1 }, (_, index) => copiesToUpgrade(index + 1, config))
  return (
    <div className="flex flex-col gap-3 pb-2">
      <section className="flex flex-col gap-1">
        <h3 className="text-primary">Chemistry</h3>
        <span>{`Players play better beside their own. ${chemistryRule(config.chemistry)} Five from one nation is ${formatPercent(config.chemistry.bonusPerPip * 5 * (config.chemistry.nationPips.at(-1) ?? 0), { signed: true })}; the most, ${5 * config.chemistry.maxPips} pips, is ${formatPercent(config.chemistry.bonusPerPip * 5 * config.chemistry.maxPips, { signed: true })}.`}</span>
        <span className="text-muted">So a lower-rated player can lift the line-up score when they link with more of the five. Every player shows their nation's flag and their album team.</span>
      </section>
      <section className="flex flex-col gap-1">
        <h3 className="text-primary">One card per player</h3>
        <span>Signing a player you already have adds a spare copy to their card. Copies never take a bench place.</span>
      </section>
      <section className="flex flex-col gap-1">
        <h3 className="text-primary">Stars</h3>
        <span>{`Spare copies merge into the next star, and each star adds ${cards.mergeBonus} rating, up to ${MAX_RATING}. It takes ${steps.join(', then ')} copies to climb from ★ to ${'★'.repeat(cards.maxStars)}. A player already at ${MAX_RATING} gains no rating from a star, but their copies still add to what they sell for.`}</span>
      </section>
      <section className="flex flex-col gap-1">
        <h3 className="text-primary">Training</h3>
        <span>{`Coins add +1 rating a session, each dearer than the last, up to a limit by rarity: ${RARITIES.map(rarity => `${RARITY_LABEL[rarity]} ${cards.trainingCap[rarity]}`).join(', ')}. Nobody goes past ${MAX_RATING}.`}</span>
      </section>
      <section className="flex flex-col gap-1">
        <h3 className="text-primary">The bench</h3>
        <span>{`Your starting five do not count. The bench holds ${cards.benchSize} to begin with: +${shop.benchSlotsEach} places for ${shop.gems.benchSlots} gems, up to ${shop.benchSlotsMaxBuys} times, and +${shop.licenceBenchSlots} with the Chairman's Licence.`}</span>
      </section>
      <section className="flex flex-col gap-1">
        <h3 className="text-primary">Selling</h3>
        <span>Selling pays for the card and every spare copy on it. A starter has to come out of the lineup first.</span>
      </section>
    </div>
  )
}
