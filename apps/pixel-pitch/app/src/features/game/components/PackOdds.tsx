import type { GameConfig } from '@ld/pixel-pitch-core'
import { BottomSheet } from '@ld/mobile-ui'
import { leagueName, oddsForTier, topLeagueTier } from '@ld/pixel-pitch-core'
import { ordinal } from '@ld/utils/string/ordinal'

import { formatOdds, oddsRows } from '../lib/packs'

/** The ⓘ in the corner of Your packs: the odds, kept off the screen until asked for. */
export function OddsButton({ onOpen }: { onOpen: () => void }) {
  return (
    <button type="button" className="btn btn-ghost btn-sm -my-2 -mr-2 min-h-11 gap-1 px-2 text-sm text-muted" aria-label="Pack odds" onClick={onOpen}>
      <span aria-hidden="true" className="flex size-5 items-center justify-center rounded-full border-2 border-current font-display text-[0.6rem]">i</span>
      Odds
    </button>
  )
}

/**
 * The odds for every kind of pack, worked out from the config the server rolls with. Every pack (the shelf and the daily
 * free pack) rolls at the league's odds; a Star pack changes one thing, and says what. Player offers are not random
 * (their players are shown before buying), so they have no odds and say so.
 */
export function PackOdds({ open, onClose, tier, pity, config }: { open: boolean, onClose: () => void, tier: number, pity: number, config: GameConfig }) {
  const odds = oddsRows(tier, config)
  const hasOdds = oddsForTier(tier, config).length > 0
  const perPack = config.shelf.playersPerPack
  const toGo = config.packs.pityPlayers - pity
  return (
    <BottomSheet open={open} title={`Odds in ${leagueName(tier, config)}`} onClose={onClose}>
      <div className="flex flex-col gap-1.5">
        <span className="text-sm text-muted">{`Every pack holds ${perPack} ${perPack === 1 ? 'player' : 'players'}. These are the odds for each player in it: from the shelf or the daily free pack.`}</span>
        <span className="text-sm text-muted">{`Stars and Legends get a little likelier with every league you go up, until ${tier >= config.packs.oddsByLeague.length ? 'here: these are the best odds' : `the Grand League's ${ordinal(config.packs.oddsByLeague.length - topLeagueTier(config))} title`}.`}</span>
        {hasOdds
          ? (
              <ul className="grid grid-cols-3 gap-1 text-center">
                {odds.map(row => (
                  <li key={row.rarity} className="flex flex-col bg-base-200 py-1">
                    <span className="text-xs text-muted">{row.label}</span>
                    <span className="text-sm font-bold tabular-nums">{formatOdds(row.percent)}</span>
                  </li>
                ))}
              </ul>
            )
          : null}
        <span className="text-sm text-muted">{`A Star or better is guaranteed within ${config.packs.pityPlayers} players. ${toGo} to go.`}</span>
        <span className="text-sm text-muted">Star pack: one Star or better guaranteed; the other players at the odds above.</span>
        <span className="text-sm text-muted">Player offers in the shop are not packs: you see their three players before you pay, and they do not count towards the guarantee.</span>
      </div>
    </BottomSheet>
  )
}
