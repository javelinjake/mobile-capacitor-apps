import { useEffect, useRef } from 'react'

export interface SubTab<T extends string> {
  value: T
  label: string
  /** Something is waiting under this tab: a dot beside its name. */
  waiting?: boolean
}

/**
 * Tabs inside a screen (the League's Fixtures, Table, Cups and Trophies; the Crew's own five), so a long page becomes
 * a few short ones. They scroll sideways if they do not fit, and the chosen one is always brought into view.
 */
export function SubTabs<T extends string>({ tabs, value, onChange, label }: { tabs: ReadonlyArray<SubTab<T>>, value: T, onChange: (value: T) => void, label: string }) {
  const strip = useRef<HTMLDivElement>(null)
  useEffect(() => {
    strip.current?.querySelector<HTMLElement>('[aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [value])
  return (
    <div ref={strip} role="tablist" aria-label={label} className="-mx-4 flex gap-1 overflow-x-auto px-4">
      {tabs.map(tab => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          data-hint={`tab:${tab.value}`}
          aria-selected={tab.value === value}
          aria-label={tab.waiting ? `${tab.label}, something waiting` : tab.label}
          className={`relative min-h-11 flex-1 shrink-0 px-3 text-sm font-semibold whitespace-nowrap ${tab.value === value ? 'bg-raised text-primary shadow-[inset_0_-3px_0_var(--color-primary)]' : 'bg-base-100 text-muted shadow-[inset_0_0_0_2px_var(--color-slate)]'}`}
          onClick={() => onChange(tab.value)}
        >
          {/* Wide enough that the shortest label ("All") is still a full-size target. */}
          <span className="inline-block min-w-5">{tab.label}</span>
          {tab.waiting ? <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-error" aria-hidden="true" /> : null}
        </button>
      ))}
    </div>
  )
}
