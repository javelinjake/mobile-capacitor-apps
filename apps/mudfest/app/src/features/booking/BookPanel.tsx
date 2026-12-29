import type { FestivalView } from '@/lib/game/festival'
import { BANDS, billCost } from '@ld/mudfest-core'
import { Panel, Pull, Title } from '@/components/poster'
import { playSound } from '@/lib/audio'
import { festival } from '@/lib/game/game'
import { cash, DAY_NAMES, forecastWords, SLOT_WORDS, twistWords } from '@/lib/words'

/** Three slots, two bands for each. The money, the weather and the total are always in view. */
export function BookPanel({ view }: { view: FestivalView }) {
  const { weekend, picks } = view
  if (!weekend)
    return null
  const cost = billCost(weekend, picks)
  const short = cost - weekend.money
  return (
    <Panel className="min-h-0">
      <header>
        <Title>{`${DAY_NAMES[weekend.day]}’s bands`}</Title>
        <p className="mt-1 text-base">
          <b className="text-primary">{cash(weekend.money)}</b>
          {` in the tin. ${forecastWords(weekend.day)}`}
        </p>
      </header>
      <div className="-mx-4 flex min-h-0 flex-col gap-2.5 overflow-y-auto px-4">
        {weekend.offers.map((two, slot) => (
          <fieldset key={SLOT_WORDS[slot]} className="min-w-0">
            <legend className="mb-1 text-sm font-semibold text-base-content/70">{SLOT_WORDS[slot]}</legend>
            <div className="grid grid-cols-2 gap-2">
              {two.map((id, which) => {
                const band = BANDS[id]!
                const on = picks[slot] === which
                return (
                  <button
                    key={band.id}
                    type="button"
                    aria-pressed={on}
                    data-press=""
                    aria-label={`${band.name}. Pulls ${band.pull} out of 5. ${cash(band.cost)}. ${twistWords(band.twist)}`}
                    className={`mf-ticket flex min-h-24 flex-col items-start gap-1 px-3 py-2 text-left ${on ? 'bg-primary text-primary-content' : 'bg-base-200'}`}
                    onClick={() => {
                      festival.pick(slot as 0 | 1 | 2, which as 0 | 1)
                      playSound('board')
                    }}
                  >
                    <span className="mf-title text-lg leading-tight">{band.name}</span>
                    <span className="flex w-full items-center justify-between gap-2">
                      <Pull of={band.pull} />
                      <span className="font-bold">{cash(band.cost)}</span>
                    </span>
                    <span className="mt-auto text-sm leading-tight opacity-85">{twistWords(band.twist)}</span>
                  </button>
                )
              })}
            </div>
          </fieldset>
        ))}
      </div>
      <button
        type="button"
        className="btn btn-primary mf-big"
        disabled={short > 0}
        onClick={() => {
          festival.book()
          playSound('done')
        }}
      >
        {short > 0 ? `You’re ${cash(short)} short` : `Book them, ${cash(cost)}`}
      </button>
    </Panel>
  )
}
