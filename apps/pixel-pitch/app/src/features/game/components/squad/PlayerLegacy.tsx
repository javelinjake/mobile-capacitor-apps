import type { Career, CareerStat, OwnedCard, Player, ShirtId } from '@ld/pixel-pitch-core'
import { development, milestoneWords, SHIRT_IDS, SHIRT_NAMES, shirtRule, shirtWorn, unlockedShirts } from '@ld/pixel-pitch-core'
import { useGameConfig } from '../../queries/use-game'
import { PlayerSprite } from '../sprites'
import { PlayerHighlights } from './PlayerHighlights'

/** "goals:25" as words. */
function reachedWords(mark: string): string {
  const [stat, count] = mark.split(':')
  return milestoneWords({ stat: stat as CareerStat, count: Number(count) })
}

/**
 * What a footballer has left at the club: how far they have developed, the milestones they have reached and their
 * special shirts. A shirt is earned once they are fully developed; each one is trim on the club's own kit and changes
 * nothing else. Tapping an earned shirt wears it; tapping the one worn takes it off.
 */
export function PlayerLegacy({ card, player, career, kit, busy, onShirt }: { card: OwnedCard, player: Player, career: Career | undefined, kit: readonly [string, string], busy: boolean, onShirt: (shirt: ShirtId | null) => void }) {
  const config = useGameConfig()
  const grown = development(card, player, config)
  const earned = unlockedShirts(card, player, career, config)
  const worn = shirtWorn(card, player, career, config)
  const honours = [
    ...(grown.firstSkill ? ['Skill unlocked'] : []),
    ...(grown.maxSkill ? ['Skill at its best'] : []),
    ...(grown.full ? ['Fully developed'] : []),
    ...(career?.reached ?? []).map(reachedWords),
  ]
  return (
    <div className="flex flex-col gap-3">
      <section className="flex flex-col gap-1.5" aria-label="Honours">
        <h3 className="font-display text-xs text-muted">Honours</h3>
        {honours.length > 0
          ? <ul className="flex flex-wrap gap-1">{honours.map(item => <li key={item} className="bg-raised px-2 py-1 text-sm text-warning">{item}</li>)}</ul>
          : <p className="text-muted">None yet. Matches, milestones and development all count.</p>}
      </section>
      <PlayerHighlights playerId={player.id} />
      <section className="flex flex-col gap-1.5" aria-label="Special shirts">
        <h3 className="font-display text-xs text-muted">Special shirts</h3>
        {!grown.full ? <p className="text-sm text-muted">Shirts unlock once a footballer is fully developed: the top star and every training session.</p> : null}
        <ul className="grid grid-cols-2 gap-1.5">
          {SHIRT_IDS.map((shirt) => {
            const open = earned.includes(shirt)
            const wearing = worn === shirt
            return (
              <li key={shirt}>
                <button
                  type="button"
                  className={`flex min-h-20 w-full items-center gap-2 px-2 text-left ${wearing ? 'bg-raised shadow-[inset_0_0_0_3px_var(--color-warning)]' : 'bg-base-200 shadow-[inset_0_0_0_2px_var(--color-slate)]'} ${open ? '' : 'opacity-60'}`}
                  aria-pressed={open ? wearing : undefined}
                  aria-label={open ? `${SHIRT_NAMES[shirt]}${wearing ? ', worn. Tap to take it off' : '. Tap to wear it'}` : `${SHIRT_NAMES[shirt]}, locked: ${shirtRule(shirt, config)}`}
                  disabled={!open || busy}
                  onClick={() => onShirt(wearing ? null : shirt)}
                >
                  <span className={open ? '' : 'grayscale'}><PlayerSprite player={player} kit={kit} scale={2} shirt={shirt} /></span>
                  <span className="flex min-w-0 flex-col leading-tight">
                    <span className="text-sm">{SHIRT_NAMES[shirt]}</span>
                    <span className="text-xs text-muted">{wearing ? 'Worn' : open ? 'Earned' : shirtRule(shirt, config)}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
