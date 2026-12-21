/**
 * A search field that filters a list already on the page. Use it instead of `Combobox` when the page itself is the
 * list of results: suggestions over the page would repeat the rows underneath and cover them (docs/mobile-ux.md).
 *
 * The caller filters the page and brings the first match into view. Enter calls `onSubmit` (choose the first match),
 * Escape clears the query, and `status` (for example "6 found") is announced politely as it changes, so a screen
 * reader hears the same count the page shows. Focus stays in the field, so a phone's keyboard stays up.
 */
export function FilterField({
  id,
  label,
  query,
  onQueryChange,
  onSubmit,
  status,
  placeholder,
  disabled = false,
  className = '',
  inputClassName = '',
}: {
  id: string
  label: string
  query: string
  onQueryChange: (query: string) => void
  /** Enter in the field. Usually picks the first visible match. */
  onSubmit?: () => void
  /** Announced when it changes. Keep it the same words as the count drawn on the page. */
  status?: string
  placeholder?: string
  disabled?: boolean
  className?: string
  inputClassName?: string
}) {
  const statusId = `${id}-status`
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="ld-label text-sm text-base-content/70">{label}</label>
      <input
        id={id}
        type="search"
        enterKeyHint="go"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        aria-describedby={status === undefined ? undefined : statusId}
        disabled={disabled}
        placeholder={placeholder}
        value={query}
        className={`input w-full ${inputClassName}`}
        onChange={event => onQueryChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && onSubmit) {
            event.preventDefault()
            onSubmit()
          }
          else if (event.key === 'Escape' && query) {
            event.preventDefault()
            onQueryChange('')
          }
        }}
      />
      {status !== undefined && <p id={statusId} className="sr-only" aria-live="polite" aria-atomic="true">{status}</p>}
    </div>
  )
}
