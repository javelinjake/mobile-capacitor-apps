import * as v from 'valibot'
import penFile from '../pens.json' with { type: 'json' }
import christmas from '../themes/christmas.json' with { type: 'json' }
import skyOrange from '../themes/sky-orange.json' with { type: 'json' }

/**
 * A theme is one data file. It can change the colours, the pattern, the emblem and one line of copy. It cannot change
 * ink, the surface, layout, type or rules. Adding a theme is a new file here and a line in `files` below: no component
 * changes. `tests/themes.spec.ts` refuses a theme that would be hard to read.
 */

/** Fixed for every theme. */
export const INK = '#161616'
export const SURFACE = '#FFFFFF'

const hex = v.pipe(v.string(), v.regex(/^#[0-9A-F]{6}$/i, 'Use a six-digit hex colour.'))
const isoDate = v.pipe(v.string(), v.isoDate())

export const EMBLEMS = ['santa-hat'] as const

export const themeSchema = v.object({
  id: v.pipe(v.string(), v.regex(/^[a-z0-9-]+$/)),
  name: v.pipe(v.string(), v.minLength(1)),
  /** The theme used when no schedule covers today. Exactly one theme has it. */
  default: v.optional(v.boolean()),
  ground: hex,
  pattern: v.variant('kind', [
    v.object({ kind: v.literal('none') }),
    v.object({ kind: v.literal('dots'), color: hex, dot: v.pipe(v.number(), v.minValue(1), v.maxValue(8)), gap: v.pipe(v.number(), v.minValue(12), v.maxValue(80)) }),
  ]),
  accent: hex,
  /** Text on the accent: ink or white, whichever can be read. */
  onAccent: v.picklist([INK, SURFACE]),
  tile1: hex,
  tile2: hex,
  tile3: hex,
  /** The twelve counter icons: each can be held by one player in a room. `id` names a glyph the app draws. */
  icons: v.pipe(v.array(v.object({ id: v.pipe(v.string(), v.regex(/^[a-z-]+$/)), name: v.pipe(v.string(), v.minLength(1), v.maxLength(14)) })), v.length(12)),
  /** The twelve counter colours: any number of players can share one. */
  swatches: v.pipe(v.array(v.object({ name: v.pipe(v.string(), v.minLength(1), v.maxLength(10)), color: hex })), v.length(12)),
  /** A named emblem drawn by the app. A theme file never carries markup. */
  emblem: v.nullable(v.picklist(EMBLEMS)),
  copy: v.object({ award3: v.pipe(v.string(), v.minLength(1), v.maxLength(20)) }),
  featuredOffers: v.array(v.string()),
  schedule: v.optional(v.object({ start: isoDate, end: isoDate })),
})

export type Theme = v.InferOutput<typeof themeSchema>

const files: unknown[] = [christmas, skyOrange]

export const themes: Theme[] = files.map(file => v.parse(themeSchema, file))

export const defaultTheme: Theme = themes.find(theme => theme.default) ?? themes[0]

export function getTheme(id: string | null | undefined): Theme {
  return themes.find(theme => theme.id === id) ?? defaultTheme
}

/** The theme a new room gets: one whose schedule covers that day (both ends included, UTC), else the default. */
export function themeIdFor(now: number): string {
  const day = new Date(now).toISOString().slice(0, 10)
  const scheduled = themes.find(theme => theme.schedule && theme.schedule.start <= day && day <= theme.schedule.end)
  return (scheduled ?? defaultTheme).id
}

/**
 * The drawing pens. The same on every phone and in every theme, so a drawing looks the way its artist saw it. Sizes
 * are on the drawing grid (1000 wide), not in pixels.
 */
export const pens: { name: string, color: string }[] = penFile.pens
export const penWidths: { name: string, size: number }[] = penFile.widths
