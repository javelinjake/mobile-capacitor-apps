import type { Save } from '@ld/little-fixing-core'
import { Icon } from '@/components/Icon'
import { roomFor, toChooseFrom } from './stall-words'

/** What is going on the table tonight. Everything is, until you say otherwise, and what you keep back stays kept back next week. */
export function LayingOut({ save, onChange }: { save: Save, onChange: (key: string) => void }) {
  return (
    <>
      <p className="text-lg">{roomFor(save)}</p>
      <ul aria-label="What’s in the box" className="flex flex-col gap-1.5">
        {toChooseFrom(save).map(({ key, name, words, isOut }) => (
          <li key={key}>
            <button type="button" className="lf-wanted lf-put-out" aria-pressed={isOut} onClick={() => onChange(key)}>
              <Icon id={key} />
              <span className="min-w-0 flex-1">
                <span className="block text-lg">{name}</span>
                <span className="block text-sm">{words}</span>
              </span>
              <span className="lf-put-out-says text-sm">{isOut ? 'Out' : 'Kept'}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
