import type { CSSProperties } from 'react'
import type { PageProps } from '@/components/page-props'
import { onTheStep, village } from '@ld/little-fixing-core'
import { Icon } from '@/components/Icon'
import { Panel } from '@/components/Panel'
import { contents, spoolsIn } from '@/features/ordering/words'
import { useCalm } from '@/lib/use-calm'

/**
 * What was in the parcel, sliding out a spool at a time. It is all on the rack already by the time you see this, so there
 * is nothing to lose by closing it, or by closing the app.
 */
export function ParcelPanel({ page: { parcel }, shown: { save }, style, play }: PageProps<'parcel'>) {
  const isCalm = useCalm()
  const waiting = onTheStep(save).length
  return (
    <Panel
      title="From the van"
      style={style}
      onClose={play.closePage}
      footer={<button type="button" className="btn btn-primary flex-1" onClick={play.closePage}>Onto the rack</button>}
    >
      <p>{`${contents(village, parcel)}.`}</p>
      <ul className={`lf-parcel ${isCalm ? '' : 'lf-sliding'}`}>
        {spoolsIn(village, parcel).map(({ icon, name, prints }, index) => (
          <li key={index} style={{ '--lf-turn': index } as CSSProperties}>
            <Icon id={icon} times={4} />
            <span>{name}</span>
            <span className="text-sm">{`${prints} prints`}</span>
          </li>
        ))}
      </ul>
      <p>{waiting > 0 ? 'And there’s another on the step.' : 'That’s everything you asked for.'}</p>
    </Panel>
  )
}
