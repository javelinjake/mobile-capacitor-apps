import type { Chance } from '@ld/pixel-pitch-core'
import { leagueName } from '@ld/pixel-pitch-core'
import { EmptyState, LoadingState } from '@ld/ui'
import { useState } from 'react'
import { Link } from 'react-router'
import { CHANCE_NAME } from '../lib/chances'

import { useClub, useGameConfig } from '../queries/use-game'
import { ChancePlay } from './ChancePlay'
import { ChanceStakes } from './ChanceStakes'

/**
 * Big Chances: one playable moment banked from each league match the player missed that ended level or a goal down.
 * They are played in order, the oldest first; each is one try. The rest wait below.
 */
export function ChancesScreen() {
  const club = useClub()
  const config = useGameConfig()
  const game = club.data
  // The chance on screen stays there until the player has seen how it went, though it has left the bank.
  const [held, setHeld] = useState<Chance | null>(null)
  // One the player chose from the list to play next, instead of the oldest.
  const [picked, setPicked] = useState<number | null>(null)
  if (!game)
    return club.isPending ? <LoadingState message="Loading your club…" /> : <EmptyState title="No club yet" />

  const { chances, ticket } = game.club.state
  // A moment started and not finished (the app closed mid-kick) comes first: its try is already used.
  const started = ticket?.kind === 'chance' && ticket.chance && !ticket.chance.live ? ticket.chance : null
  const current = held ?? started ?? chances.find(chance => chance.fixtureNo === picked) ?? chances[0]

  if (!current) {
    return (
      <div className="flex flex-col gap-3">
        <EmptyState title="No Big Chances waiting" body="A league match you miss that ends level or a goal down banks one. Score it to move the result up." />
        <Link to="/club" className="btn btn-primary min-h-12">Back to the club</Link>
      </div>
    )
  }

  const rest = chances.filter(chance => chance.fixtureNo !== current.fixtureNo)
  return (
    <div className="flex flex-col gap-4">
      <span className="text-muted">{`${held ? rest.length : rest.length + 1} waiting. Scoring one moves that match's result up a step and pays the difference.`}</span>
      <span className="text-sm text-muted">{`Each comes from a league match you missed that ended level or a goal down; a win leaves none. Up to ${config.moments.bank} wait at once, the oldest making way.`}</span>
      <section className="bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-primary)]" aria-label="Big Chance">
        {/* Keyed on the try as well as the match: a miss taken again comes back with the same match, and must start
            afresh rather than keep showing the miss. */}
        <ChancePlay
          key={`${current.fixtureNo}:${current.retried ? 'again' : 'first'}`}
          game={game}
          chance={current}
          onStart={() => setHeld(current)}
          onDone={() => {
            setHeld(null)
            setPicked(null)
          }}
        />
      </section>
      {rest.length > 0
        ? (
            <ul className="flex flex-col gap-2" aria-label="Also waiting">
              {rest.map(chance => (
                <li key={chance.fixtureNo}>
                  {/* Any one can be played next, once the one above is not mid-kick. */}
                  <button
                    type="button"
                    className="flex w-full flex-col bg-base-100 px-3 py-2 text-left shadow-[inset_0_0_0_2px_var(--color-slate)] disabled:opacity-60"
                    disabled={Boolean(started)}
                    aria-label={`Play this one next: ${CHANCE_NAME[chance.kind]}, ${leagueName(chance.tier, config)} match ${chance.fixtureNo + 1}`}
                    onClick={() => {
                      setHeld(null)
                      setPicked(chance.fixtureNo)
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                  >
                    <span className="flex w-full items-baseline justify-between gap-2">
                      <span className="font-bold">{`${CHANCE_NAME[chance.kind]} · ${leagueName(chance.tier, config)} match ${chance.fixtureNo + 1}`}</span>
                      <span className="shrink-0 text-sm text-accent">Play ›</span>
                    </span>
                    <ChanceStakes chance={chance} state={game.club.state} size="small" />
                  </button>
                </li>
              ))}
            </ul>
          )
        : null}
    </div>
  )
}
