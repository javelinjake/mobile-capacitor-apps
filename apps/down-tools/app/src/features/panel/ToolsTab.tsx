import type { Amount, DigState, GearId } from '@ld/down-tools-core'
import { BALANCE, bucketPower, crewTotal, gearOffer, hurrySpeed, priceNow, tapPower, tapShare, toolPower } from '@ld/down-tools-core'
import { formatNumber, formatPercent } from '@ld/utils/number/format-number'
import { haptics } from '@/lib/feedback'
import { money, price, times } from '@/lib/game/display'
import { game } from '@/lib/game/game'
import { playSound } from '@/lib/sounds'
import { GEAR_WORDS, TOOL_NAMES } from '@/lib/words/work'
import { BuyRow } from './BuyRow'

/** What you dig with yourself, the bucket, and how much of the crew a tap brings. */
export function ToolsTab({ dig, amount }: { dig: DigState, amount: Amount }) {
  const { levels } = BALANCE.tool
  const level = dig.gear.tool
  const tool = Math.floor(level / levels)
  const left = levels - level % levels
  const next = TOOL_NAMES[tool + 1]
  const tapEarns = tapPower(dig, BALANCE) * hurrySpeed(dig, BALANCE) * priceNow(dig, BALANCE)

  const buy = (id: GearId, from: number) => {
    const result = game.buyGear(id, from, amount)
    if (!result.ok)
      return false
    const jumped = Math.floor(result.state.gear[id] / levels) > Math.floor(from / levels) && id !== 'grease'
    playSound(jumped ? 'double' : 'buy')
    haptics.tick(jumped ? 'heavy' : 'medium')
    return true
  }
  const row = (id: GearId) => {
    const offer = gearOffer(dig, BALANCE, id, amount)
    return { id, level: offer.level, price: price(offer.price), near: dig.money / offer.price, canBuy: offer.canBuy, full: offer.full, count: offer.count, onBuy: () => buy(id, offer.level) }
  }
  const bucket = dig.gear.bucket
  const better = bucketPower(BALANCE, bucket + 1) / bucketPower(BALANCE, bucket) - 1

  return (
    <ul className="flex flex-col gap-1.5">
      <BuyRow
        {...row('tool')}
        picture={`tool${Math.min(TOOL_NAMES.length - 1, tool)}`}
        name={TOOL_NAMES[tool] ?? TOOL_NAMES.at(-1)!}
        level={level + 1}
        line={`${money(tapEarns)} a tap. ${next ? `${next} in ${formatNumber(left)} more` : `${times(toolPower(BALANCE, (tool + 1) * levels) / toolPower(BALANCE, tool * levels))} in ${formatNumber(left)} more`}`}
        towards={(level % levels) / levels}
      />
      <BuyRow {...row('bucket')} picture="bucket" name={GEAR_WORDS.bucket.name} line={`${GEAR_WORDS.bucket.line}: ${formatPercent(better, { signed: true })}`} towards={(bucket % BALANCE.bucket.levels) / BALANCE.bucket.levels} />
      {crewTotal(dig, BALANCE) > 0
        ? <BuyRow {...row('grease')} picture="find_kettle" name={GEAR_WORDS.grease.name} line={tapShare(dig, BALANCE) > 0 ? `Every tap brings in ${formatPercent(tapShare(dig, BALANCE))} of a second of the crew too` : GEAR_WORDS.grease.line} />
        : null}
    </ul>
  )
}
