import type { KeyboardEvent } from 'react'
import { useRef } from 'react'

/**
 * A row of options that picks one value: a radio group drawn as segments. It is not a set of tabs: it has no tab
 * panels, it only sets a value, and the screen decides what that value shows. One option is in the Tab order (the
 * selected one); the arrow keys, Home and End move between the rest and select as they go, as radio buttons do.
 *
 * `pill` (default): a soft track with the selected option raised. `blocks`: equal square blocks, the selected one in
 * the primary colour.
 */
export function SegmentedControl({
  options,
  value,
  onChange,
  variant = 'pill',
  label,
  scroll = false,
}: {
  options: Array<{ value: string, label: string }>
  value: string
  onChange: (value: string) => void
  variant?: 'pill' | 'blocks'
  /** Accessible name for the group, e.g. "Table period". */
  label?: string
  /** Blocks only: each option is as wide as its label and the row scrolls sideways, for many or long options. */
  scroll?: boolean
}) {
  const buttons = useRef<Array<HTMLButtonElement | null>>([])
  const selectedIndex = Math.max(0, options.findIndex(option => option.value === value))

  const move = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = options.length - 1
    const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown'
    const back = event.key === 'ArrowLeft' || event.key === 'ArrowUp'
    const next = forward
      ? (index === last ? 0 : index + 1)
      : back
        ? (index === 0 ? last : index - 1)
        : event.key === 'Home' ? 0 : event.key === 'End' ? last : null
    if (next === null)
      return
    event.preventDefault()
    const option = options[next]
    if (!option)
      return
    buttons.current[next]?.focus()
    if (option.value !== value)
      onChange(option.value)
  }

  const blocks = variant === 'blocks'

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={blocks ? (scroll ? 'ld-no-scrollbar flex gap-1 overflow-x-auto' : 'grid gap-1') : 'flex rounded-box bg-base-200 p-1'}
      style={blocks && !scroll ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` } : undefined}
    >
      {options.map((option, index) => {
        const selected = option.value === value
        const className = blocks
          ? `ld-label min-h-11 text-base ${scroll ? 'shrink-0 whitespace-nowrap px-4' : 'px-2'} ${selected ? 'bg-primary text-primary-content' : 'bg-base-200 text-base-content'}`
          : `min-h-11 flex-1 rounded-box text-sm ${selected ? 'bg-base-100 font-semibold' : ''}`
        return (
          <button
            key={option.value}
            ref={(node) => {
              buttons.current[index] = node
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={index === selectedIndex ? 0 : -1}
            className={className}
            onClick={(event) => {
              if (scroll)
                event.currentTarget.scrollIntoView?.({ block: 'nearest', inline: 'center' })
              onChange(option.value)
            }}
            onKeyDown={event => move(event, index)}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
