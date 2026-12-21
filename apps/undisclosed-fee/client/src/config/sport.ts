/**
 * The ball and accent colour of each sport Undisclosed Fee can be, and the logo's measures. The logo ("Redacted fee",
 * I5) never changes its words or layout: a sport swaps only the ball and the accent. An app is the sport its edition
 * names (`edition.id`); its theme's `--color-primary` and its `app.meta.ts` `themeColor` must be that sport's accent
 * (each app has a test that checks they agree).
 *
 * Plain data, no React: the app's `Logo` and the brand build (`brand/build.ts`) both draw from it, so the icons match.
 */
export type Sport = 'football' | 'americanFootball' | 'rugby' | 'aussieRules' | 'motorsport'

/** One stroke or solid patch of a ball, on a 100 × 100 grid. */
export interface GlyphPart {
  d: string
  /** Filled, with no stroke. Otherwise a round-capped line `GLYPH_STROKE` wide. */
  solid?: boolean
}

export interface SportTheme {
  label: string
  /** The bottom bar of the logo, and the app's one highlight colour. Ink text on it passes contrast. */
  accent: string
  glyph: { rotate?: number, parts: GlyphPart[] }
}

export const GLYPH_STROKE = 6

export const SPORTS: Record<Sport, SportTheme> = {
  football: {
    label: 'Football',
    accent: '#FFD600',
    glyph: {
      parts: [
        { d: 'M10 50A40 40 0 1 0 90 50A40 40 0 1 0 10 50Z' },
        { d: 'M50 35L64.3 45.4L58.8 62.1L41.2 62.1L35.7 45.4Z', solid: true },
        { d: 'M50 35V10M64.3 45.4L88 37.6M58.8 62.1L73.5 82.4M41.2 62.1L26.5 82.4M35.7 45.4L12 37.6' },
      ],
    },
  },
  americanFootball: {
    label: 'American football',
    accent: '#FF8A1F',
    glyph: {
      rotate: -30,
      parts: [
        { d: 'M6 50Q50 6 94 50Q50 94 6 50Z' },
        { d: 'M34 50H66M40 43V57M50 43V57M60 43V57' },
      ],
    },
  },
  rugby: {
    label: 'Rugby',
    accent: '#3DDC84',
    glyph: {
      rotate: -30,
      parts: [
        { d: 'M6 50A44 27 0 1 0 94 50A44 27 0 1 0 6 50Z' },
        { d: 'M6 50H94M28 28Q38 50 28 72M72 28Q62 50 72 72' },
      ],
    },
  },
  aussieRules: {
    label: 'Aussie rules',
    accent: '#4CC3FF',
    glyph: {
      rotate: -30,
      parts: [
        { d: 'M8 50A42 30 0 1 0 92 50A42 30 0 1 0 8 50Z' },
        { d: 'M38 34H62M44 28V40M50 28V40M56 28V40M18 36Q24 50 18 64M82 36Q76 50 82 64' },
      ],
    },
  },
  motorsport: {
    label: 'Motorsport',
    // Purple, the fastest sector on the timing screens. Red was too close to the theme's red for a panic buy.
    accent: '#B388FF',
    glyph: {
      parts: [
        { d: 'M24 12V92' },
        { d: 'M24 14H88V59H24Z' },
        { d: 'M24 14H40V29H24ZM56 14H72V29H56ZM40 29H56V44H40ZM72 29H88V44H72ZM24 44H40V59H24ZM56 44H72V59H56Z', solid: true },
      ],
    },
  },
}

/** The logo's fixed colours. In the app they are the theme's base-100, base-content and base-300. */
export const LOGO_INK = '#0E0E0E'
export const LOGO_PAPER = '#FFFFFF'

/**
 * The lockup at scale 1 (36px type): two left-aligned bars 5 apart, each square on the left and cut on the right.
 * Every measure scales with the type.
 */
export const LOCKUP = {
  type: 36,
  padY: 6,
  padLeft: 14,
  padRight: 30,
  cut: 16,
  gap: 5,
  inner: 8,
  ball: 34,
  redaction: { w: 52, h: 24 },
  /** The redaction block leans with the italic type. */
  skew: -10,
  top: 'UNDISCLOSED',
  bottom: 'FEE £',
} as const

/** The app icon at 120 units: the lockup without words, a short white bar over the accent bar. */
export const ICON = {
  units: 120,
  width: 94,
  gap: 7,
  top: { w: 60, h: 18, cut: 9 },
  bottom: { w: 94, h: 42, cut: 14, padLeft: 8 },
  ball: 30,
  inner: 6,
  redaction: { w: 28, h: 16 },
} as const
