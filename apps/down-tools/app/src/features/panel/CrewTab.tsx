import type { Amount, CrewId, DigState } from '@ld/down-tools-core'
import { BALANCE, crewOffer, crewPower, crewShown, hurrySpeed, milestonesPassed, nextMilestone, priceNow } from '@ld/down-tools-core'
import { formatNumber } from '@ld/utils/number/format-number'
import { haptics } from '@/lib/feedback'
import { money, price } from '@/lib/game/display'
import { game } from '@/lib/game/game'
import { playSound } from '@/lib/sounds'
import { CREW_WORDS } from '@/lib/words/work'
import { BuyRow } from './BuyRow'

/** Everybody who digs for you, and who is next. */
export function CrewTab({ dig, amount, onHired }: { dig: DigState, amount: Amount, onHired: (id: CrewId) => void }) {
  const worth = priceNow(dig, BALANCE) * hurrySpeed(dig, BALANCE)

  const hire = (id: CrewId, from: number) => {
    const result = game.hire(id, from, amount)
    if (!result.ok)
      return false
    const fresh = from === 0
    const doubled = milestonesPassed(BALANCE, result.state.crew[id]) > milestonesPassed(BALANCE, from)
    playSound(fresh ? 'hire' : doubled ? 'double' : 'buy')
    haptics.tick(fresh || doubled ? 'heavy' : 'medium')
    if (fresh)
      onHired(id)
    return true
  }

  return (
    <ul className="flex flex-col gap-1.5">
      {crewShown(dig).map((id) => {
        const offer = crewOffer(dig, BALANCE, id, amount)
        const { level } = offer
        const next = nextMilestone(BALANCE, level)
        const last = [0, ...BALANCE.milestones.listed].findLast(at => at <= level)!
        const from = level >= BALANCE.milestones.listed.at(-1)! ? next - BALANCE.milestones.every : last
        return (
          <BuyRow
            key={id}
            id={id}
            picture={id}
            name={CREW_WORDS[id].name}
            level={level}
            line={level === 0 ? CREW_WORDS[id].line : `${money(crewPower(dig, BALANCE, id) * worth)} a second. Twice that at ${formatNumber(next)}`}
            price={price(offer.price)}
            near={dig.money / offer.price}
            canBuy={offer.canBuy}
            count={offer.count}
            towards={level === 0 ? undefined : (level - from) / (next - from)}
            onBuy={() => hire(id, level)}
          />
        )
      }).reverse()}
    </ul>
  )
}
