import type { Balance, EconomyState, MovingOffer } from '@ld/skirting-board-gp-core'
import { SegmentedControl, SettingsGroup, SettingsRow } from '@ld/mobile-ui'
import { hasPerk, movingOffer, perkOf, placeFor, placeOf, ROOM_IDS, roomWon, yearsWon } from '@ld/skirting-board-gp-core'
import { ConfirmDialog } from '@ld/ui'
import { formatCompact, formatNumber } from '@ld/utils/number/format-number'
import { useState } from 'react'
import { perkWords, ROOM_LABEL } from '@/lib/career/words'
import { haptics } from '@/lib/feedback'
import { game } from '@/lib/game/game'
import { useHouse } from '@/lib/house-context'
import { playSound } from '@/lib/sounds'
import { Shelf } from './Shelf'

const sharesOf = ({ crewShares }: Balance) => crewShares.map(share => ({ value: String(share), label: share === 0 ? 'Off' : `${formatNumber(share)}%` }))

/** What the medals have done: the crew's shopping, moving day, the houses won on tour and every perk so far. */
export function HouseTab({ economy }: { economy: EconomyState }) {
  const { showSeason, showYear } = useHouse()
  const { house, balance } = placeOf(economy)
  const offer = movingOffer(economy, balance)
  // As they were won: a house on tour mixes its own rules into its perks, and says so on its own card.
  const home = placeFor(0).balance
  return (
    <>
      {hasPerk(economy, balance, 'crew-buy')
        ? (
            <section aria-label="Crew shopping" className="flex flex-col gap-1">
              <h3 className="text-lg font-bold">Crew shopping</h3>
              <SegmentedControl label="What the crew may spend" variant="blocks" options={sharesOf(balance)} value={String(economy.crewShare)} onChange={value => game.setCrewShare(Number(value))} />
              <p className="text-sm leading-snug text-base-content/80">The crew buy the cheapest part while you play, when it costs no more than this much of your coins.</p>
            </section>
          )
        : null}

      {offer ? <MovingDay economy={economy} offer={offer} /> : null}

      {house > 0 ? <Shelf economy={economy} /> : null}

      <section aria-label="Won so far">
        <h3 className="text-lg font-bold">{house > 0 ? 'Won at home' : 'Won so far'}</h3>
        <ul className="mt-1 flex flex-col gap-1">
          {ROOM_IDS.filter(room => roomWon(economy, room)).map((room) => {
            const { label, detail } = perkWords(home, perkOf(home, room))
            return (
              <li key={room} className="border-2 border-construction px-3 py-2">
                <p className="flex items-baseline justify-between gap-2">
                  <span className="text-lg font-bold leading-tight">{label}</span>
                  <span className="text-sm text-base-content/80">{ROOM_LABEL[room]}</span>
                </p>
                <p className="text-sm leading-snug text-base-content/80">{`${detail}.`}</p>
              </li>
            )
          })}
        </ul>
      </section>

      {roomWon(economy, 'cup')
        ? (
            <SettingsGroup label="The story so far">
              <SettingsRow label="How the season went" onClick={showSeason} />
              {Array.from({ length: yearsWon(economy) }, (_, index) => <SettingsRow key={index} label={`How year ${formatNumber(index + 1)} went`} onClick={() => showYear(index + 1)} />)}
            </SettingsGroup>
          )
        : null}
    </>
  )
}

/** Starting the parts again for blueprints: what it earns, what goes and what stays, before anything happens. */
function MovingDay({ economy, offer }: { economy: EconomyState, offer: MovingOffer }) {
  // What was on screen when the player asked: more laps may go by while they read.
  const [asked, setAsked] = useState<MovingOffer | null>(null)
  const { earned, percentNow, percentAfter, lapsToNext } = offer
  return (
    <section aria-label="Moving day" className="flex flex-col gap-2 border-2 border-keyline p-3" data-testid="moving-day">
      <h3 className="text-lg font-bold leading-none">Moving day</h3>
      <p className="text-sm leading-snug text-base-content/80">Pack up and start the parts again. Your coins, parts and extra cars go. Rooms, medals, your car and what you have won stay. Laps become blueprints, and each one makes everything pay more, for good.</p>
      <dl className="grid grid-cols-2 gap-2">
        <div className="border border-keyline/60 p-2">
          <dt className="text-xs text-base-content/70">Blueprints now</dt>
          <dd className="sb-num text-lg">{`${formatNumber(economy.blueprints)}  +${formatNumber(percentNow)}%`}</dd>
        </div>
        <div className="border border-keyline/60 p-2">
          <dt className="text-xs text-base-content/70">After moving</dt>
          <dd className="sb-num text-lg">{`${formatNumber(economy.blueprints + earned)}  +${formatNumber(percentAfter)}%`}</dd>
        </div>
      </dl>
      {earned > 0
        ? <button type="button" className="btn btn-outline min-h-12 text-lg" onClick={() => setAsked(offer)}>{`Move for ${formatNumber(earned)} ${earned === 1 ? 'blueprint' : 'blueprints'}`}</button>
        : null}
      <p className="text-sm text-base-content/80">{`${formatCompact(lapsToNext)} more laps for ${earned > 0 ? 'one more' : 'the next one'}.`}</p>
      <ConfirmDialog
        open={asked !== null}
        title="Move house?"
        body={asked ? `Your coins, parts and extra cars go, and cannot be brought back. Rooms, medals and your car stay. Everything will pay ${formatNumber(asked.percentAfter)}% more instead of ${formatNumber(asked.percentNow)}%.` : ''}
        confirmLabel="Move house"
        onCancel={() => setAsked(null)}
        onConfirm={() => {
          const moved = asked && game.moveHouse(asked.earned)
          setAsked(null)
          if (!moved?.ok)
            return
          playSound('build')
          haptics.buzz('success')
        }}
      />
    </section>
  )
}
