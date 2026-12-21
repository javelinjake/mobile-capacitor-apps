import type { DoodleView } from '@ld/roomsnug-core'
import type { BotBrain } from './types'
import { scribble } from './scribble'

export const DOODLE_BOT = { drawMs: [1500, 6000], voteMs: [1500, 6000], doneMs: [1000, 4000] } as const

export const doodleBrain: BotBrain<DoodleView> = ({ game, me, playing, rng, config }) => {
  if (!playing)
    return null
  if (game.phase === 'draw' && game.yourChain && !game.submitted.includes(me)) {
    const chainId = game.yourChain.id
    return { key: `draw:${chainId}:${game.turn}`, waitMs: DOODLE_BOT.drawMs, message: () => ({ t: 'doodle.submit', chainId, strokes: scribble(rng, config.doodle) }) }
  }
  if (game.phase === 'vote' && game.yourVote !== null && !game.done.includes(me))
    return { key: `done:${game.chains[0]?.id}:${game.awardIndex}`, waitMs: DOODLE_BOT.doneMs, message: () => ({ t: 'doodle.done', awardIndex: game.awardIndex }) }
  if (game.phase === 'vote' && game.yourVote === null) {
    const others = game.chains.filter(chain => chain.starterId !== me)
    if (others.length === 0)
      return null
    return { key: `vote:${game.chains[0]?.id}:${game.awardIndex}`, waitMs: DOODLE_BOT.voteMs, message: () => ({ t: 'doodle.vote', awardIndex: game.awardIndex, chainId: rng.pick(others).id }) }
  }
  return null
}
