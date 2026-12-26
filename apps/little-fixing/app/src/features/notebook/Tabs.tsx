import { haptics } from '@/lib/feedback'

export const TABS = ['people', 'days', 'orders', 'map'] as const
export type Tab = typeof TABS[number]
const TAB_WORDS: Record<Tab, string> = { people: 'People', days: 'Days', orders: 'Orders', map: 'Map' }

/** The pages of the notebook. They stay in sight while the page under them scrolls. */
export function Tabs({ value, onChange }: { value: Tab, onChange: (tab: Tab) => void }) {
  return (
    <fieldset className="lf-tabs">
      <legend className="sr-only">Page</legend>
      {TABS.map(tab => (
        <label key={tab} className="lf-choice px-1 text-lg">
          <input
            type="radio"
            name="notebook"
            className="sr-only"
            checked={tab === value}
            onChange={() => {
              haptics.tick()
              onChange(tab)
            }}
          />
          <span>{TAB_WORDS[tab]}</span>
        </label>
      ))}
    </fieldset>
  )
}
