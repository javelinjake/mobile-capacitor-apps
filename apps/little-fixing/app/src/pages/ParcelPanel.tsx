import type { CSSProperties } from 'react'
import type { PageProps } from '@/components/page-props'
import { broughtBy, onTheStep, village } from '@ld/little-fixing-core'
import { Icon } from '@/components/Icon'
import { Panel } from '@/components/Panel'
import { contents, spoolsIn } from '@/features/ordering/words'
import { useCalm } from '@/lib/use-calm'

/** The ones you did not order. */
const FROM: Record<string, { title: string, words: string } | undefined> = {
  'maize': { title: 'From Fitz', words: 'There’s a note. “It was taller than the shed. I’ve still got a lot of it.”' },
  'night-boats': { title: 'From the boats', words: 'There’s a note, a bit damp. “Saw your light. Thanks.”' },
}

/**
 * What was in the parcel, sliding out a spool at a time. It is all on the rack already by the time you see this, so there
 * is nothing to lose by closing it, or by closing the app. All of the words come first: a big parcel is longer than the page.
 */
export function ParcelPanel({ page: { parcel }, shown: { save }, style, play }: PageProps<'parcel'>) {
  const isCalm = useCalm()
  const waiting = onTheStep(save).length
  const from = FROM[broughtBy(save, parcel)?.reward ?? '']
  return (
    <Panel
      title={from?.title ?? 'From the van'}
      style={style}
      onClose={play.closePage}
      footer={<button type="button" className="btn btn-primary flex-1" onClick={play.closePage}>Onto the rack</button>}
    >
      <p>
        {`${contents(village, save, parcel)}. `}
        <span className="inline-block">{waiting > 0 ? 'There’s another on the step.' : from?.words ?? 'That’s everything you asked for.'}</span>
      </p>
      <ul className={`lf-parcel ${isCalm ? '' : 'lf-sliding'}`}>
        {spoolsIn(village, save, parcel).map(({ id, icon, name, prints }, index) => (
          <li key={id} style={{ '--lf-turn': index } as CSSProperties}>
            <Icon id={icon} />
            <span>{name}</span>
            <span className="text-sm">{`${prints} prints`}</span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
