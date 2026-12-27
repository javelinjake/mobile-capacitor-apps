import type { Save } from '@ld/little-fixing-core'
import { heardAbout, village, whoMinds } from '@ld/little-fixing-core'
import { Icon } from '@/components/Icon'
import { toPutAtTheFront } from './stall-words'

/** What whoever minds the stall has heard about tonight, and everything that could go where people see it first. */
export function AtTheFront({ save, onChoose }: { save: Save, onChoose: (key: string) => void }) {
  return (
    <>
      <p className="text-lg">
        <span className="text-primary">{`${whoMinds(save)}: `}</span>
        {`“${heardAbout(village, save)}”`}
      </p>
      <ul aria-label="What could go at the front" className="flex flex-col gap-1.5">
        {toPutAtTheFront(save).map(({ key, name, words }) => (
          <li key={key}>
            <button type="button" className="lf-wanted" onClick={() => onChoose(key)}>
              <Icon id={key} />
              <span className="min-w-0 flex-1 text-left">
                <span className="block text-lg">{name}</span>
                <span className="block text-sm">{words}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
