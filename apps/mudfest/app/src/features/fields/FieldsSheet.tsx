import type { FieldIndex } from '@ld/mudfest-core'
import { FIELDS, hiring, isOver } from '@ld/mudfest-core'
import { ConfirmDialog } from '@ld/ui'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { playSound } from '@/lib/audio'
import { festival } from '@/lib/game/game'
import { useFestival } from '@/lib/game/use-festival'
import { cash, DAY_NAMES, FIELD_WORDS } from '@/lib/words'

const ALL = [0, 1, 2] as const

/** Three fields: what each one does to you, the best you have done there, and what the next one costs. */
export function FieldsSheet() {
  const { career, weekend } = useFestival()
  const navigate = useNavigate()
  const [asking, setAsking] = useState<FieldIndex | null>(null)
  const on = weekend && !isOver(weekend) ? weekend : null

  const start = (field: FieldIndex) => {
    setAsking(null)
    festival.startOver(field)
    playSound('sent')
    void navigate('/', { replace: true })
  }

  return (
    <div className="flex flex-col gap-3 pb-[var(--safe-bottom)]">
      {ALL.map((field) => {
        const how = hiring(career, field)
        const { price, stars } = FIELDS[field]
        const best = career.best[field]
        const { name, about } = FIELD_WORDS[field]
        const wants = `${stars} stars and ${cash(price)} from one weekend`
        return (
          <section key={name} className="mf-ticket flex flex-col gap-2 bg-base-200 px-4 py-3">
            <div>
              <h3 className={`mf-title text-2xl ${how === 'yours' ? 'text-primary' : ''}`}>{name}</h3>
              <p className="text-base">{about}</p>
              <p className="text-base text-base-content/80">{how === 'yours' ? (best < 0 ? 'No weekend finished here yet' : `Best weekend, ${best} out of 9 stars`) : `Wants ${wants}`}</p>
            </div>
            {how === 'yours'
              ? <button type="button" className="btn min-h-12 bg-base-300 text-base" onClick={() => on ? setAsking(field) : start(field)}>Start a weekend here</button>
              : how === 'yes'
                ? <button type="button" className="btn btn-primary min-h-12 text-base" onClick={() => festival.hire(field) && playSound('gates')}>{`Hire it, ${cash(price)}`}</button>
                : <p className="text-base font-semibold">{career.last ? `Last weekend you had ${career.last.stars} and ${cash(career.last.money)}` : 'Finish a weekend first'}</p>}
          </section>
        )
      })}
      <ConfirmDialog
        open={asking !== null}
        title={`Leave ${on ? DAY_NAMES[on.day] : 'it'} behind?`}
        body="There’s a weekend on. Starting another one ends it, and its stars are lost."
        confirmLabel="Start again"
        onCancel={() => setAsking(null)}
        onConfirm={() => asking !== null && start(asking)}
      />
    </div>
  )
}
