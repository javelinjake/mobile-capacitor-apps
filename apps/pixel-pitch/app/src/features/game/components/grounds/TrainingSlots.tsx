import type { GameResponse } from '@ld/pixel-pitch-core'
import { cardRating, MAX_RATING, sessionCost, toFielded, trainingCost, trainingGround } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { useState } from 'react'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../../api/game-api'
import { kitOf } from '../../lib/club'
import { useServerNow } from '../../lib/server-clock'
import { useGameAction } from '../../mutations/use-game-action'
import { useCatalogue, useGameConfig } from '../../queries/use-game'
import { Countdown } from '../Countdown'
import { Icon } from '../sprites'
import { SquadRow } from '../squad/SquadRow'

const amount = (value: number) => value.toLocaleString('en-GB')

/**
 * The Training Ground's sessions: who is training and how long to go, a Collect button once any have ended, and the
 * players who could take a free slot, each at the ground's discounted price. Nothing is gained until collected.
 */
export function TrainingSlots({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const toast = useToast()
  const now = useServerNow(game)
  const { lookup } = useCatalogue()
  const [choosing, setChoosing] = useState(false)
  const start = useGameAction((cardId: string) => gameApi.startTraining(cardId))
  const collect = useGameAction(() => gameApi.collectTraining())
  const { state } = game.club
  const kit = kitOf(game)
  const ground = trainingGround(state, config)
  if (ground.slots === 0)
    return null
  const onError = (error: unknown) => toast.push(formatError(error), 'error')
  const sessions = state.grounds.training
  const name = (cardId: string) => {
    const card = game.cards.find(entry => entry.id === cardId)
    return (card && lookup(card.playerId)?.name) ?? 'A player'
  }
  const ready = sessions.filter(session => session.readyAt <= now)
  const training = new Set(sessions.map(session => session.cardId))
  const free = ground.slots - sessions.length
  // Who could train: not already here, not fully trained, best first.
  const options = game.cards.flatMap((card) => {
    const player = lookup(card.playerId)
    if (!player || training.has(card.id))
      return []
    const price = trainingCost(card, player, config)
    if ('blocked' in price)
      return []
    const rating = cardRating(card, player, config)
    const after = Math.min(MAX_RATING, cardRating({ ...card, trained: card.trained + 1 }, player, config))
    return [{ card, player, rating, after, fielded: toFielded(card, player, config), cost: sessionCost(price.cost, ground.discount) }]
  }).sort((a, b) => b.rating - a.rating)

  return (
    <div className="flex flex-col gap-1.5" role="group" aria-label="Training sessions">
      {sessions.map(session => (
        <div key={session.cardId} className="flex items-center justify-between gap-2 bg-base-200 px-3 py-2 text-sm">
          <span>{name(session.cardId)}</span>
          {session.readyAt <= now
            ? <span className="font-bold text-success">Ready</span>
            : <span className="font-bold text-warning"><Countdown to={session.readyAt} now={now} /></span>}
        </div>
      ))}
      {ready.length > 0
        ? (
            <button
              type="button"
              data-sound="coin"
              className="btn btn-primary min-h-11"
              disabled={collect.isPending}
              onClick={() => collect.mutate(undefined, {
                onSuccess: result => toast.push(result.collected.length > 0 ? `${result.collected.map(entry => name(entry.cardId)).join(', ')}: +1 trained` : 'Session over', 'success'),
                onError,
              })}
            >
              {ready.length === 1 ? `Collect ${name(ready[0].cardId)}` : `Collect ${ready.length} players`}
            </button>
          )
        : null}
      {free > 0
        ? (
            <button type="button" className="btn btn-outline min-h-11" aria-expanded={choosing} onClick={() => setChoosing(open => !open)}>
              {`${free === 1 ? 'A slot' : `${free} slots`} free · choose a player`}
            </button>
          )
        : <span className="text-sm text-muted">Every slot is in use.</span>}
      {choosing && free > 0
        ? (
            <ul className="flex max-h-96 flex-col gap-1 overflow-y-auto" aria-label="Players who can train">
              {options.length === 0 ? <li className="text-sm text-muted">Every player is fully trained.</li> : null}
              {options.map(option => (
                <li key={option.card.id}>
                  {/* The squad's own row: who they are, rarity, stars, starting or not; then the session's gain, how many
                      sessions they have had of their rarity's cap, and its price. */}
                  <SquadRow
                    entry={option}
                    kit={kit}
                    starter={state.lineup.includes(option.card.id)}
                    fresh={false}
                    trainable={false}
                    selecting={false}
                    selected={false}
                    label={`Train ${option.player.name} for ${amount(option.cost)} coins`}
                    disabled={start.isPending || state.coins < option.cost}
                    note={<span className="text-muted tabular-nums">{`Trained ${option.card.trained} of ${config.cards.trainingCap[option.player.rarity]}`}</span>}
                    aside={(
                      <span className="flex flex-col items-end gap-0.5">
                        <span className="font-bold whitespace-nowrap tabular-nums">
                          <span className="text-muted">{option.rating}</span>
                          <span className="text-success">{` → ${option.after}`}</span>
                        </span>
                        <span className="flex items-center gap-1 text-sm whitespace-nowrap">
                          <Icon path="icons/currency_coin.png" />
                          {amount(option.cost)}
                        </span>
                      </span>
                    )}
                    onPress={() => start.mutate(option.card.id, {
                      onSuccess: () => {
                        setChoosing(false)
                        toast.push(`${option.player.name} is training: back in ${ground.minutes} min`, 'success')
                      },
                      onError,
                    })}
                  />
                </li>
              ))}
            </ul>
          )
        : null}
    </div>
  )
}
