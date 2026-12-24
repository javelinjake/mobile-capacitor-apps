import type { ReactNode } from 'react'
import { useId } from 'react'

/** A group of settings: a small caps title over one panel of rows, and an optional note under it. */
export function SettingsGroup({ label, children, footer }: { label: string, children: ReactNode, footer?: ReactNode }) {
  const headingId = useId()
  return (
    <section className="flex flex-col gap-1.5" aria-labelledby={headingId}>
      <h2 id={headingId} className="ld-label px-1 text-sm text-base-content/70">{label}</h2>
      <ul className="flex flex-col divide-y divide-base-300 overflow-hidden rounded-box bg-base-200">{children}</ul>
      {footer ? <div className="px-1 text-sm text-base-content/70">{footer}</div> : null}
    </section>
  )
}

function RowText({ label, description, labelId, descriptionId }: { label: ReactNode, description?: ReactNode, labelId?: string, descriptionId?: string }) {
  return (
    <span className="flex min-w-0 flex-1 flex-col">
      <span id={labelId} className="text-base font-semibold">{label}</span>
      {description ? <span id={descriptionId} className="text-sm text-base-content/70">{description}</span> : null}
    </span>
  )
}

const LOOKS = { switch: 'toggle toggle-primary', tick: 'checkbox checkbox-primary checkbox-lg' } as const

/**
 * A setting that is on or off: a native checkbox styled as a switch, inside its label, so a tap anywhere on the row
 * flips it and a screen reader says "switch, on". `look="tick"` draws a tick box instead, for settings made to look
 * like a paper form. It still reads out as a switch.
 */
export function SwitchRow({
  label,
  description,
  checked,
  onChange,
  disabled = false,
  look = 'switch',
}: {
  label: string
  description?: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  look?: keyof typeof LOOKS
}) {
  const id = useId()
  const labelId = `${id}-label`
  const descriptionId = `${id}-description`
  return (
    <li>
      <label htmlFor={id} className={`flex min-h-14 items-center gap-3 px-4 py-2 ${disabled ? 'opacity-60' : 'cursor-pointer'}`}>
        <RowText label={label} description={description} labelId={labelId} descriptionId={descriptionId} />
        <input
          id={id}
          type="checkbox"
          role="switch"
          className={`shrink-0 ${LOOKS[look]}`}
          checked={checked}
          disabled={disabled}
          // Named by the label text alone; the description is read after it, not as part of the name.
          aria-labelledby={labelId}
          aria-describedby={description ? descriptionId : undefined}
          onChange={event => onChange(event.target.checked)}
        />
      </label>
    </li>
  )
}

/**
 * One setting that opens something (a sheet, a screen) or only shows a value. With `onClick` it is a button with
 * the current `value` and a ›.
 */
export function SettingsRow({
  label,
  description,
  value,
  onClick,
  destructive = false,
  disabled = false,
}: {
  label: string
  description?: string
  value?: ReactNode
  onClick?: () => void
  destructive?: boolean
  disabled?: boolean
}) {
  const inner = (
    <>
      <RowText label={label} description={description} />
      {value !== undefined ? <span className="shrink-0 text-base-content/70">{value}</span> : null}
      {onClick ? <span className="text-xl text-base-content/70" aria-hidden="true">›</span> : null}
    </>
  )
  if (!onClick)
    return <li className="flex min-h-14 items-center gap-3 px-4 py-2">{inner}</li>
  return (
    <li>
      <button
        type="button"
        disabled={disabled}
        className={`flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left disabled:opacity-60 ${destructive ? 'text-error' : ''}`}
        onClick={onClick}
      >
        {inner}
      </button>
    </li>
  )
}
