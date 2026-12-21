import type { CSSProperties } from 'react'
import type { Sport } from '../../config/sport'
import { sport as appSport, sportTheme } from '../../config/client'
import { GLYPH_STROKE, LOCKUP, SPORTS } from '../../config/sport'

/** A bar square on the left, its right edge cut `px` in at the bottom. */
const cut = (px: number) => `polygon(0 0, 100% 0, calc(100% - ${px}px) 100%, 0 100%)`

/** The sport's ball as a line drawing, in the current text colour. */
export function SportGlyph({ sport, size }: { sport?: Sport, size: number }) {
  const { glyph } = SPORTS[sport ?? appSport()]
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" className="flex-none">
      <g transform={glyph.rotate ? `rotate(${glyph.rotate} 50 50)` : undefined}>
        {glyph.parts.map(part => part.solid
          ? <path key={part.d} d={part.d} fill="currentColor" />
          : <path key={part.d} d={part.d} fill="none" stroke="currentColor" strokeWidth={GLYPH_STROKE} strokeLinecap="round" strokeLinejoin="round" />)}
      </g>
    </svg>
  )
}

/**
 * The logo: UNDISCLOSED on a white bar over the sport's ball, FEE £ and a blacked-out amount on the accent bar. Built
 * for the dark ground. `scale` 1 is 36px type, about 214 × 101; keep it at 0.5 or more. Drawn from `config/sport.ts`,
 * the same measures as the icons.
 */
export function Logo({ scale = 1, className }: { scale?: number, className?: string }) {
  const s = (value: number) => value * scale
  const { label } = sportTheme()
  const bar: CSSProperties = {
    color: 'var(--color-base-100)',
    fontFamily: 'var(--font-display)',
    fontStyle: 'italic',
    fontWeight: 800,
    fontSize: s(LOCKUP.type),
    lineHeight: 1,
    padding: `${s(LOCKUP.padY)}px ${s(LOCKUP.padRight)}px ${s(LOCKUP.padY)}px ${s(LOCKUP.padLeft)}px`,
    display: 'flex',
    alignItems: 'center',
    gap: s(LOCKUP.inner),
    clipPath: cut(s(LOCKUP.cut)),
  }
  return (
    <div role="img" aria-label={`Undisclosed Fee ${label}`} className={className} style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start', gap: s(LOCKUP.gap) }}>
      <div aria-hidden="true" style={{ ...bar, background: 'var(--color-base-content)' }}>{LOCKUP.top}</div>
      <div aria-hidden="true" style={{ ...bar, background: 'var(--color-primary)' }}>
        <SportGlyph size={s(LOCKUP.ball)} />
        <span>{LOCKUP.bottom}</span>
        <span style={{ display: 'block', width: s(LOCKUP.redaction.w), height: s(LOCKUP.redaction.h), background: 'var(--color-base-100)', transform: `skewX(${LOCKUP.skew}deg)` }} />
      </div>
    </div>
  )
}
