import type { ButtonHTMLAttributes, CSSProperties, ElementType, HTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'

/**
 * Components for the boxed look (see `boxed.css`): thick outlines, hard shadows, square corners. They are DaisyUI
 * classes with the outline and shadow on top, and take every colour from the theme.
 */

/** A surface with the outline. `shadow` is for the one main panel of a screen; `dashed` for an empty or closed thing. */
export function BoxPanel({ as: Tag = 'div', shadow = false, dashed = false, className = '', children, ...rest }: {
  as?: ElementType
  shadow?: boolean
  dashed?: boolean
} & HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={`ld-box ${dashed ? 'ld-box-dashed' : ''} ${shadow && !dashed ? 'ld-box-shadow' : ''} ${className}`} {...rest}>
      {children}
    </Tag>
  )
}

export type BoxButtonTone = 'ink' | 'accent' | 'plain'
export type BoxButtonSize = 'lg' | 'md' | 'sm'

const TONE: Record<BoxButtonTone, string> = {
  // The one main action of a screen: dark, with the shadow in the theme's accent.
  ink: 'btn-neutral border-neutral',
  // Buying and joining: the accent itself.
  accent: 'btn-primary border-base-content',
  plain: 'bg-base-100 text-base-content border-base-content',
}

const SIZE: Record<BoxButtonSize, string> = {
  lg: 'min-h-[54px] ld-display text-xl px-4',
  md: 'min-h-12 text-[15px] font-bold px-4',
  sm: 'min-h-11 text-sm font-bold px-3.5',
}

/**
 * A button. `disabled` keeps it focusable and says so to a screen reader (`aria-disabled`), with a dashed outline and
 * no shadow, so someone can find it and learn why it will not go. `busyLabel` replaces the label while `busy`, and the
 * button keeps its size.
 */
export function BoxButton({ tone = 'plain', size = 'md', shadow, block = true, disabled = false, busy = false, busyLabel, className = '', children, onClick, type = 'button', ...rest }: {
  tone?: BoxButtonTone
  size?: BoxButtonSize
  /** Default: on for `lg`, off otherwise. */
  shadow?: boolean
  block?: boolean
  busy?: boolean
  busyLabel?: string
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  const off = disabled || busy
  const shadowed = (shadow ?? size === 'lg') && !disabled
  const style = tone === 'ink' ? { '--ld-box-shadow-color': 'var(--color-primary)' } as CSSProperties : undefined
  return (
    <button
      {...rest}
      type={type}
      aria-disabled={off || undefined}
      data-tone={tone}
      className={`btn h-auto rounded-none border-[length:var(--ld-box-border,3px)] ld-box-press ld-box-focus ${block ? 'btn-block' : ''} ${SIZE[size]} ${disabled ? 'ld-box-dashed border-dashed border-base-content bg-transparent text-base-content' : TONE[tone]} ${shadowed ? 'ld-box-shadow' : 'shadow-none'} ${className}`}
      style={{ ...style, ...rest.style }}
      onClick={(event) => {
        if (off)
          event.preventDefault()
        else
          onClick?.(event)
      }}
    >
      {busy && busyLabel ? busyLabel : children}
    </button>
  )
}

/** A short word in a small box: HOST, LOCKED IN, a price. `tilt` leans it. */
export function Tag({ tone = 'ink', tilt = false, className = '', children }: {
  tone?: 'ink' | 'accent' | 'plain'
  tilt?: boolean | number
  className?: string
  children: ReactNode
}) {
  const colours = tone === 'ink'
    ? 'bg-neutral text-neutral-content'
    : tone === 'accent' ? 'bg-primary text-primary-content border-[length:var(--ld-box-border,3px)] border-base-content' : 'ld-box'
  const style = typeof tilt === 'number' ? { '--ld-tilt': `${tilt}deg` } as CSSProperties : undefined
  return (
    <span className={`inline-block shrink-0 px-1.5 py-0.5 text-[11px] font-bold uppercase leading-tight ${colours} ${tilt !== false ? 'ld-tilt' : ''} ${className}`} style={style}>
      {children}
    </span>
  )
}

/**
 * A round playing piece in one colour, always outlined so it shows on any ground. `label` names it for a screen
 * reader; leave it out when the name is beside it. `hollow` is a seat nobody has filled; `dashed` someone away.
 */
export function Token({ color, size = 20, label, hollow = false, dashed = false, className = '' }: {
  /** Any CSS colour, usually a theme variable. */
  color?: string
  size?: number
  label?: string
  hollow?: boolean
  dashed?: boolean
  className?: string
}) {
  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`inline-block shrink-0 rounded-full border-base-content ${dashed ? 'border-dashed' : 'border-solid'} ${className}`}
      style={{ width: size, height: size, borderWidth: size >= 26 ? 3 : 2, backgroundColor: hollow || dashed ? 'transparent' : color }}
    />
  )
}

/**
 * A whole row that is one radio or checkbox: a real input inside its label, so it works with a keyboard and a screen
 * reader. `selected` adds the hard shadow. `end` sits at the right (a price).
 */
export function ChoiceRow({ type, selected = false, end, className = '', children, ...input }: {
  type: 'radio' | 'checkbox'
  selected?: boolean
  end?: ReactNode
  className?: string
  children: ReactNode
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'className' | 'children'>) {
  return (
    <label className={`ld-box ld-box-focus flex min-h-12 cursor-pointer items-center gap-3 px-3 py-2 ${selected ? 'ld-box-shadow' : ''} ${className}`}>
      <input {...input} type={type} className={`${type === 'radio' ? 'radio' : 'checkbox rounded-none'} h-7 w-7 shrink-0 border-[length:var(--ld-box-border,3px)] border-base-content text-base-content`} />
      <span className="min-w-0 flex-1">{children}</span>
      {end}
    </label>
  )
}

/** Letters as separate tiles: a room code to read out. Read by a screen reader as `label`, letter by letter. */
export function LetterTiles({ text, label, className = '' }: { text: string, label: string, className?: string }) {
  return (
    <span role="img" aria-label={`${label}: ${[...text].join(' ')}`} className={`inline-flex gap-[5px] ${className}`}>
      {[...text].map((letter, index) => (
        // eslint-disable-next-line react/no-array-index-key -- letters repeat; position is the identity
        <span key={index} aria-hidden="true" className="ld-display flex h-12 w-9 items-center justify-center border-[length:var(--ld-box-border,3px)] border-base-content bg-base-200 text-2xl">
          {letter}
        </span>
      ))}
    </span>
  )
}

/** Seconds as "45s", or as "2:05" for a timer that runs longer than a minute. */
function timerText(seconds: number, totalMs: number): string {
  if (totalMs <= 60_000)
    return `${seconds}s`
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

/**
 * A timer as a draining bar with the seconds as a number beside it: never a bar alone. Presentational; the parent
 * owns the clock. A screen reader hears `label` with the time ("12 of 20 seconds left").
 */
export function TimerStrip({ totalMs, remainingMs, label = 'seconds left', className = '' }: {
  totalMs: number
  remainingMs: number
  label?: string
  className?: string
}) {
  const remaining = Math.max(0, Math.min(totalMs, remainingMs))
  const seconds = Math.ceil(remaining / 1000)
  const fraction = totalMs > 0 ? remaining / totalMs : 0
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div role="img" aria-label={`${seconds} of ${Math.round(totalMs / 1000)} ${label}`} className="ld-box h-[26px] flex-1 overflow-hidden">
        <div
          className="h-full border-r-[length:var(--ld-box-border,3px)] border-base-content bg-primary transition-[width] duration-200 ease-linear"
          style={{ width: `${fraction * 100}%`, borderRightWidth: fraction > 0 && fraction < 1 ? undefined : 0 }}
        />
      </div>
      <span aria-hidden="true" className="ld-display ld-tabular min-w-[3.4ch] text-right text-[22px] leading-none">{timerText(seconds, totalMs)}</span>
    </div>
  )
}
