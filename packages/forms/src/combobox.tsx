import type { KeyboardEvent } from 'react'
import { useState } from 'react'
import { foldText, highlightMatches } from './highlight'

/**
 * The shadow over the page when the list opens above a docked field. Black, not a theme token, on purpose: a shadow
 * reads as depth only when it darkens, and the nearest token (`neutral`) is white in some themes.
 */
const SHADOW_ABOVE = 'shadow-[0_-12px_24px_-8px_rgb(0_0_0/0.5)]'

export interface ComboboxOption {
  id: string
  label: string
  /** A second line, e.g. a club or a year. */
  hint?: string
}

function Highlighted({ label, query }: { label: string, query: string }) {
  return (
    <>
      {highlightMatches(label, query).map((part, index) => part.match
        // Parts have no identity beyond their position in the label.
        ? <mark key={index} className="bg-transparent text-primary">{part.text}</mark>
        : <span key={index}>{part.text}</span>)}
    </>
  )
}

/**
 * A text field with a list of suggestions (WAI-ARIA 1.2 combobox, list autocomplete). The caller filters and ranks:
 * this shows `options` as they come, once the query has `minChars` characters. Up and Down move through them, Enter
 * picks one, Escape closes the list. The typed text is highlighted in each suggestion, ignoring case and accents,
 * and the number of suggestions is announced.
 *
 * `placement`: `below` (default) lists them under the field, in the page. `above` opens them over whatever is above
 * the field, best match nearest it, and changes nothing's position: for a field docked at the bottom of the screen,
 * just above a phone's keyboard, where a list underneath would be hidden. Up and Down follow the list as drawn.
 */
export function Combobox({
  id,
  label,
  query,
  onQueryChange,
  options,
  onSelect,
  minChars = 3,
  placeholder,
  emptyText,
  disabled = false,
  autoFocus = false,
  className = '',
  inputClassName = '',
  placement = 'below',
}: {
  id: string
  label: string
  query: string
  onQueryChange: (query: string) => void
  options: ComboboxOption[]
  onSelect: (option: ComboboxOption) => void
  minChars?: number
  placeholder?: string
  /** Shown (and announced) when the query is long enough and nothing matches. Without it the list just stays shut. */
  emptyText?: string
  disabled?: boolean
  autoFocus?: boolean
  className?: string
  /** Extra classes for the input, e.g. a display face for a game's answer box. */
  inputClassName?: string
  placement?: 'below' | 'above'
}) {
  const above = placement === 'above'
  const [active, setActive] = useState(-1)
  const [dismissed, setDismissed] = useState(false)
  const listId = `${id}-listbox`
  const optionId = (index: number) => `${id}-option-${index}`

  const longEnough = foldText(query.trim()).length >= minChars
  const showEmpty = longEnough && options.length === 0 && Boolean(emptyText)
  const open = !disabled && !dismissed && longEnough && (options.length > 0 || showEmpty)
  const current = open && active >= 0 && active < options.length ? active : -1

  const choose = (option: ComboboxOption) => {
    onSelect(option)
    setDismissed(true)
    setActive(-1)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const count = options.length
    // Drawn upwards, the list's first option is the one nearest the field: Up moves away from it.
    const key = above && event.key === 'ArrowUp' ? 'ArrowDown' : above && event.key === 'ArrowDown' ? 'ArrowUp' : event.key
    switch (key) {
      case 'ArrowDown':
        event.preventDefault()
        if (!longEnough || count === 0)
          return
        setDismissed(false)
        setActive(open ? (current + 1) % count : 0)
        return
      case 'ArrowUp':
        event.preventDefault()
        if (!longEnough || count === 0)
          return
        setDismissed(false)
        setActive(open ? (current <= 0 ? count - 1 : current - 1) : count - 1)
        return
      case 'Enter': {
        const option = current >= 0 ? options[current] : undefined
        if (option) {
          event.preventDefault()
          choose(option)
        }
        return
      }
      case 'Escape':
        if (open) {
          event.preventDefault()
          setDismissed(true)
          setActive(-1)
        }
    }
  }

  const announcement = !open
    ? ''
    : options.length === 0
      ? emptyText ?? ''
      : `${options.length} ${options.length === 1 ? 'suggestion' : 'suggestions'}`

  return (
    <div className={`relative flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="ld-label text-sm text-base-content/70">{label}</label>
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={current >= 0 ? optionId(current) : undefined}
        autoComplete="off"
        autoCapitalize="words"
        autoCorrect="off"
        spellCheck={false}
        // An answer box on a timed question focuses itself; the caller decides.
        autoFocus={autoFocus}
        disabled={disabled}
        placeholder={placeholder}
        value={query}
        className={`input w-full ${inputClassName}`}
        onChange={(event) => {
          onQueryChange(event.target.value)
          setDismissed(false)
          setActive(-1)
        }}
        onKeyDown={onKeyDown}
        onBlur={() => setActive(-1)}
      />
      <ul
        id={listId}
        role="listbox"
        aria-label={label}
        hidden={!open}
        className={above
          ? `absolute inset-x-0 bottom-full z-20 mb-1.5 flex flex-col-reverse gap-1 bg-base-100 pt-2 ${SHADOW_ABOVE}`
          : 'flex flex-col gap-1'}
      >
        {options.map((option, index) => (
          <li
            key={option.id}
            id={optionId(index)}
            role="option"
            aria-selected={index === current}
            data-press
            className={`flex min-h-12 cursor-pointer flex-col justify-center px-4 py-1 text-lg font-semibold ${index === current ? 'bg-base-300 shadow-[inset_4px_0_0_var(--color-primary)]' : 'bg-base-200'}`}
            // Keep focus in the input, so the keyboard stays up on a phone.
            onMouseDown={event => event.preventDefault()}
            onClick={() => choose(option)}
          >
            <span><Highlighted label={option.label} query={query} /></span>
            {option.hint ? <span className="text-sm font-normal text-base-content/70">{option.hint}</span> : null}
          </li>
        ))}
        {showEmpty ? <li role="presentation" className="px-4 py-2 text-base-content/70">{emptyText}</li> : null}
      </ul>
      <p className="sr-only" aria-live="polite" aria-atomic="true">{announcement}</p>
    </div>
  )
}
