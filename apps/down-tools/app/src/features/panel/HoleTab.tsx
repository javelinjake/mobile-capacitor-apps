import type { DigState, PerkId } from '@ld/down-tools-core'
import { BALANCE, depthAt, isThrough, knowHowFor, PERK_IDS, perkOffer, SITES, sitesOpen } from '@ld/down-tools-core'
import { SegmentedControl } from '@ld/mobile-ui'
import { ConfirmDialog } from '@ld/ui'
import { formatLarge } from '@ld/utils/number/format-large'
import { formatPercent } from '@ld/utils/number/format-number'
import { useState } from 'react'
import { haptics } from '@/lib/feedback'
import { duration, metres } from '@/lib/game/display'
import { game } from '@/lib/game/game'
import { playSound } from '@/lib/sounds'
import { SITE_WORDS } from '@/lib/words/places'
import { PERK_WORDS } from '@/lib/words/work'
import { BuyRow } from './BuyRow'

const { knowHow, perks, away } = BALANCE

/** What a level of a perk does, and where it has got to. */
function does(id: PerkId, level: number): string {
  const { step } = perks[id]
  const { line } = PERK_WORDS[id]
  switch (id) {
    case 'arms':
    case 'prices':
    case 'eye': return `${line}: ${formatPercent(level * step)} now`
    case 'mates': return `${line}: ${formatPercent(1 - step ** level)} off now`
    case 'start': return `${line}: ${metres(depthAt(BALANCE, level * step))} now`
    case 'nights': return `${line}: ${formatPercent(away.rate + level * step)} speed now`
    case 'hours': return `${line}: ${duration(away.capMs + level * step)} now`
    case 'rhythm': return `${line}: ${formatPercent(level * step, { decimals: 1 })} now`
  }
}

/** Filling the hole in and starting another: what it teaches you, and what that is good for. */
export function HoleTab({ dig, onFilled }: { dig: DigState, onFilled: () => void }) {
  const gain = knowHowFor(dig, BALANCE)
  const open = sitesOpen(dig.through + (isThrough(dig, BALANCE) ? 1 : 0))
  const [site, setSite] = useState(dig.site)
  const [asked, setAsked] = useState<number | null>(null)

  const fill = (expected: number) => {
    setAsked(null)
    if (!game.fillIn(expected, open.includes(site) ? site : 0).ok)
      return
    playSound('fill')
    haptics.buzz('success')
    onFilled()
  }
  const learn = (id: PerkId, level: number) => {
    if (!game.learn(id, level).ok)
      return false
    playSound('double')
    haptics.tick('heavy')
    return true
  }

  return (
    <div className="flex flex-col gap-2">
      <section className="flex flex-col gap-2 rounded-2xl bg-base-200 p-3">
        <h3 className="text-xl font-extrabold leading-tight">Fill it in and start again</h3>
        <p className="text-base leading-snug text-base-content/85">
          {`You will know what you are doing next time. Each bit of know-how makes everybody dig ${formatPercent(knowHow.each)} faster, for good. The shelf stays. The money, the crew and the kit go.`}
        </p>
        {open.length > 1
          ? <SegmentedControl label="Where to dig next" variant="blocks" options={open.map(index => ({ value: String(index), label: SITE_WORDS[SITES[index]!.id].name }))} value={String(site)} onChange={value => setSite(Number(value))} />
          : null}
        {gain > 0
          ? (
              <button type="button" data-press data-testid="fill-in" className="dt-key min-h-14 px-3 text-xl font-extrabold" onClick={() => setAsked(gain)}>
                {`Fill it in for ${formatLarge(gain)} know-how`}
              </button>
            )
          : <p className="dt-key-off px-3 py-3 text-center text-lg font-bold">{`Get down to ${metres(depthAt(BALANCE, knowHow.from))} first`}</p>}
      </section>
      {dig.learned > 0 || gain > 0
        ? (
            <section aria-label="What you have learned" className="flex flex-col gap-1.5">
              <p className="dt-num flex justify-between px-1 text-lg font-bold" data-testid="know-how">
                <span>{`${formatLarge(dig.knowHow)} know-how to spend`}</span>
                {dig.learned > 0 ? <span className="text-success">{`Digging ${formatPercent(Math.min(1e6, dig.learned * knowHow.each), { signed: true })}`}</span> : null}
              </p>
              <ul className="flex flex-col gap-1.5">
                {PERK_IDS.map((id) => {
                  const offer = perkOffer(dig, BALANCE, id)
                  return (
                    <BuyRow
                      key={id}
                      id={id}
                      picture={PERK_WORDS[id].picture}
                      name={PERK_WORDS[id].name}
                      level={offer.level || undefined}
                      line={does(id, offer.level)}
                      price={formatLarge(offer.price, { round: 'up' })}
                      near={dig.knowHow / offer.price}
                      canBuy={offer.canBuy}
                      full={offer.full}
                      onBuy={() => learn(id, offer.level)}
                    />
                  )
                })}
              </ul>
              <p className="px-1 text-sm text-base-content/75">Spending know-how does not slow anybody down.</p>
            </section>
          )
        : null}
      <ConfirmDialog
        open={asked !== null}
        title="Fill the hole in?"
        body={`You learn ${formatLarge(asked ?? 0)} know-how. The money, the crew and the kit go, and you start again at the top.`}
        confirmLabel="Fill it in"
        onCancel={() => setAsked(null)}
        onConfirm={() => fill(asked ?? 0)}
      />
    </div>
  )
}
