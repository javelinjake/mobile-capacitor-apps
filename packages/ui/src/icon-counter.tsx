import type { ReactNode } from 'react'

/**
 * A player's counter: a coloured disc with a small picture on it. The picture says who it is when colours look alike
 * (and to anyone who cannot tell colours apart), so a colour is never the only clue. Glyphs are drawn inline on a
 * 24 by 24 grid in one ink, so they take a theme with no files to load.
 */

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const solid = { fill: 'currentColor' } as const

const GLYPHS: Record<string, ReactNode> = {
  // Christmas
  'tree': (
    <>
      <path {...solid} d="M12 2 7 9h3l-4.500 6h13L14 9h3z" />
      <rect {...solid} x="10.5" y="17" width="3" height="4" />
    </>
  ),
  'star': <path {...solid} d="m12 2.5 2.8 6 6.5.8-4.8 4.4 1.3 6.4L12 17l-5.8 3.1 1.3-6.4L2.7 9.3l6.5-.8z" />,
  'bauble': (
    <>
      <rect {...solid} x="10" y="2.5" width="4" height="3" />
      <circle {...stroke} cx="12" cy="14" r="7" />
      <path {...stroke} d="M8 13.5c1.5-2 5-2 8 0" />
    </>
  ),
  'bell': (
    <>
      <path {...solid} d="M12 3c-3 0-5 2.5-5 6v5l-2 3v1h14v-1l-2-3V9c0-3.5-2-6-5-6z" />
      <circle {...solid} cx="12" cy="20.5" r="1.8" />
    </>
  ),
  'candy-cane': <path {...stroke} strokeWidth={3.5} d="M9 21V9a4.5 4.5 0 1 1 9 0v1" />,
  'gift': (
    <>
      <rect {...stroke} x="4" y="10" width="16" height="11" />
      <rect {...stroke} x="3" y="7" width="18" height="3.5" />
      <path {...stroke} d="M12 7v14M12 7c-3-4-6-3-5 0M12 7c3-4 6-3 5 0" />
    </>
  ),
  'snowman': (
    <>
      <circle {...stroke} cx="12" cy="7" r="3.5" />
      <circle {...stroke} cx="12" cy="16" r="5.5" />
      <path {...stroke} d="M10.5 6.5h.01M13.5 6.5h.01" />
    </>
  ),
  'reindeer': (
    <>
      <path {...stroke} d="M7 3 9 8M17 3l-2 5M5 6l4 3M19 6l-4 3" />
      <path {...solid} d="M8 9h8l-1.5 9L12 21l-2.5-3z" />
    </>
  ),
  'stocking': <path {...solid} d="M8 3h8v8l-3 1c-1 4 3 3 4 6 .8 2.5-2 3-4 3s-4.5-1-5-4c-.5-3 0-5 0-8z" />,
  'holly': (
    <>
      <path {...stroke} d="M3 14c4-6 8-2 9 0 1-2 5-6 9 0-4 6-8 2-9 0-1 2-5 6-9 0z" />
      <circle {...solid} cx="12" cy="14" r="2" />
    </>
  ),
  'gingerbread': <path {...solid} d="M12 2.5a3.5 3.5 0 0 0-1.5 6.7L5 8.5v3l5.5 1-2 8.5h3l.5-3 .5 3h3l-2-8.5 5.5-1v-3l-5.5.7A3.5 3.5 0 0 0 12 2.5z" />,
  'snowflake': <path {...stroke} d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5" />,
  // Sky
  'sun': (
    <>
      <circle {...solid} cx="12" cy="12" r="4.5" />
      <path {...stroke} d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" />
    </>
  ),
  'moon': <path {...solid} d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z" />,
  'cloud': <path {...solid} d="M7 18a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 9.5 4.2 4.2 0 0 1 17 18z" />,
  'bolt': <path {...solid} d="M13.5 2 5 13.5h6L10 22l9-12h-6.5z" />,
  'rainbow': <path {...stroke} strokeWidth={2.5} d="M3 19a9 9 0 0 1 18 0M7 19a5 5 0 0 1 10 0" />,
  'balloon': (
    <>
      <path {...solid} d="M12 2.5c4 0 6.5 3 6.5 6.5 0 3.5-2.8 6-6.5 7-3.7-1-6.5-3.5-6.5-7 0-3.5 2.5-6.5 6.5-6.5z" />
      <path {...stroke} d="M12 16v2.5c-1 1-1 2 0 3" />
    </>
  ),
  'plane': <path {...solid} d="M21 3 3 10.5l6 2.5 2.5 6zM9 13l12-10" />,
  'bird': <path {...solid} d="M3 14c3 .5 5-.5 6-3 1-2.5 4-4 7-3l3 1.5-2.5 1c.5 4-3 8-8 8-2 0-4-1-5.5-4.5z" />,
  'drop': <path {...solid} d="M12 2.5C8 8 5.5 11 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 11 16 8 12 2.5z" />,
  'leaf': <path {...solid} d="M20 3C9 3 4 9 4 15c0 2 .5 3.5 1.5 5C6 13 10 10 15 9c-4 2-7 5-8 9 8 .5 13-4 13-15z" />,
  'kite': (
    <>
      <path {...solid} d="M12 2 18 9.5 12 17 6 9.5z" />
      <path {...stroke} d="M12 17c0 2-1 3-2.5 3.5M12 17c0 2 1 3 2.5 3.5" />
    </>
  ),
  'rocket': (
    <>
      <path {...solid} d="M12 2c3 2.5 4.5 6 4 11l-2 2h-4l-2-2c-.5-5 1-8.5 4-11z" />
      <path {...stroke} d="M8 14l-3 4 4-1M16 14l3 4-4-1M12 18v4" />
    </>
  ),
}

/** The glyph names that can be drawn. A theme's icon ids must be among them. */
export const COUNTER_ICONS = Object.keys(GLYPHS)

/**
 * The two inks a glyph can take. Real colours, not theme tokens, on purpose: the disc is the player's own colour in
 * every theme, so the ink has to contrast with that colour, and a token such as base-content turns pale in a dark
 * theme and would vanish on a pale disc.
 */
const INK_ON_LIGHT = '#161616'
const INK_ON_DARK = '#FFFFFF'

/** Ink or white, whichever reads better on this hex colour. Anything else gets the theme's text colour. */
function glyphOn(color: string | undefined): string {
  const match = color ? /^#([0-9a-f]{6})$/i.exec(color) : null
  if (!match)
    return 'var(--color-base-content)'
  const [r, g, b] = [0, 2, 4].map((at) => {
    const channel = Number.parseInt(match[1].slice(at, at + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3 ? INK_ON_LIGHT : INK_ON_DARK
}

/**
 * The counter. `icon` is a glyph name and `color` a hex colour (so the picture can be drawn in whichever of ink or
 * white shows better). `label` is for a screen reader; leave it out when the player's name is beside it. `hollow` is
 * a seat nobody has filled, `dashed` someone away.
 */
export function IconCounter({ icon, color, size = 28, label, hollow = false, dashed = false, className = '' }: {
  icon: string
  color: string
  size?: number
  label?: string
  hollow?: boolean
  dashed?: boolean
  className?: string
}) {
  const glyph = GLYPHS[icon]
  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-icon={icon}
      className={`inline-flex shrink-0 items-center justify-center rounded-full border-base-content ${dashed ? 'border-dashed' : 'border-solid'} ${className}`}
      style={{ width: size, height: size, borderWidth: size >= 32 ? 3 : 2, backgroundColor: hollow || dashed ? 'transparent' : color, color: hollow || dashed ? 'var(--color-base-content)' : glyphOn(color) }}
    >
      {glyph && !hollow
        ? (
            <svg viewBox="0 0 24 24" width={size * 0.62} height={size * 0.62} aria-hidden="true" focusable="false">
              {glyph}
            </svg>
          )
        : null}
    </span>
  )
}
