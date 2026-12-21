import { useEffect, useId, useRef, useState } from 'react'

const clipboardCopy = (value: string) => navigator.clipboard.writeText(value)

/**
 * A value to hand on, such as an invite link: shown read-only (tap to select it), with Copy and, when the app passes
 * `onShare`, Share. `copy` defaults to the web clipboard; a native app passes its own native clipboard.
 */
export function CopyField({
  label,
  value,
  copyLabel = 'Copy link',
  copiedLabel = 'Copied',
  shareLabel = 'Share',
  onShare,
  copy = clipboardCopy,
  onCopied,
  onCopyError,
}: {
  label: string
  value: string
  copyLabel?: string
  /** Shown on the button for a moment after copying, and announced. */
  copiedLabel?: string
  shareLabel?: string
  onShare?: () => void
  copy?: (value: string) => Promise<void>
  onCopied?: () => void
  /** Copying failed (no clipboard permission). The text stays selectable by hand. */
  onCopyError?: (error: unknown) => void
}) {
  const id = useId()
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const onCopy = async () => {
    try {
      await copy(value)
      setCopied(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 2000)
      onCopied?.()
    }
    catch (error) {
      onCopyError?.(error)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="ld-label text-sm text-base-content/70">{label}</label>
      <input
        id={id}
        type="text"
        readOnly
        value={value}
        className="input selectable w-full truncate font-semibold"
        onFocus={event => event.currentTarget.select()}
      />
      <div className={`grid gap-2 ${onShare ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {onShare
          ? <button type="button" className="btn btn-primary ld-display min-h-12 text-xl" onClick={onShare}>{shareLabel}</button>
          : null}
        <button type="button" className={`btn ld-display min-h-12 text-xl ${onShare ? 'btn-outline' : 'btn-primary'}`} onClick={() => void onCopy()}>
          {copied ? copiedLabel : copyLabel}
        </button>
      </div>
      <p className="sr-only" aria-live="polite">{copied ? copiedLabel : ''}</p>
    </div>
  )
}
