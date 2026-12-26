import type { PlasticId, Save, ToLay } from '@ld/little-fixing-core'
import type { CSSProperties, ReactNode } from 'react'
import { countInTheBox, findItem, village } from '@ld/little-fixing-core'
import { Icon } from '@/components/Icon'
import { Panel } from '@/components/Panel'
import { forWhom } from './words'

/**
 * What else could share the plate: a repair that is waiting for a printer, or something for the stall. Choosing one goes
 * back to the plate with it on, and so does having every gap filled at once.
 */
export function MoreToAdd({ save, plastic, repairs, forTheStall, style, onAdd, onFill, onBack }: {
  save: Save
  plastic: PlasticId
  repairs: readonly ToLay[]
  forTheStall: readonly ToLay[]
  style: CSSProperties
  onAdd: (thing: ToLay) => void
  onFill: () => void
  onBack: () => void
}) {
  const row = (thing: ToLay, under: string) => (
    <li key={`${thing.for ?? ''} ${thing.item}`}>
      <button type="button" className="lf-wanted" onClick={() => onAdd(thing)}>
        <Icon id={thing.item} />
        <span className="min-w-0 flex-1">
          <span className="block text-lg">{findItem(village, thing.item).name}</span>
          <span className="block text-sm">{under}</span>
        </span>
      </button>
    </li>
  )
  return (
    <Panel
      title="Room for one more"
      style={style}
      onClose={onBack}
      footer={(
        <>
          <button type="button" className={`btn btn-outline ${forTheStall.length > 0 ? 'px-4' : 'flex-1'}`} onClick={onBack}>Back</button>
          {forTheStall.length > 0 ? <button type="button" className="btn btn-primary flex-1" onClick={onFill}>Fill the gaps</button> : null}
        </>
      )}
    >
      {repairs.length > 0 ? <Group title="Somebody asked">{repairs.map(thing => row(thing, forWhom(village, save, thing.item, plastic)))}</Group> : null}
      {forTheStall.length > 0 ? <Group title="For the stall">{forTheStall.map(thing => row(thing, `${countInTheBox(save, thing.item) || 'None'} in the box`))}</Group> : null}
    </Panel>
  )
}

function Group({ title, children }: { title: string, children: ReactNode }) {
  return (
    <section className="flex flex-col gap-1.5">
      <h2 className="text-xl text-primary">{title}</h2>
      <ul className="flex flex-col gap-1.5">{children}</ul>
    </section>
  )
}
