/**
 * Undisclosed Fee's artwork: logo I5, "Redacted fee". Each edition's `brand/build.ts` calls `buildEditionBrand` with
 * its sport, and `pnpm --filter <its app> brand:build` draws every logo, icon, favicon, store image and launch screen
 * with `tooling/brand`. The ball and the accent come from `src/config/sport.ts`, the same file the app's `Logo` draws
 * from, so the icons match the app.
 */
import type { IconArt, LogoArt } from '../../../../tooling/brand/index'
import type { Sport } from '../src/config/sport'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildBrand, ICON_UNITS, loadFont, textTile } from '../../../../tooling/brand/index'
import { GLYPH_STROKE, ICON, LOCKUP, LOGO_INK, LOGO_PAPER, SPORTS } from '../src/config/sport'

const here = path.dirname(fileURLToPath(import.meta.url))
const require = createRequire(path.resolve(here, '../package.json'))

// The app's display face, Barlow Condensed 800 italic (SIL Open Font Licence), turned into outlines.
const font = loadFont(path.join(path.dirname(require.resolve('@fontsource/barlow-condensed/package.json')), 'files/barlow-condensed-latin-800-italic.woff'))

const r = (value: number) => Number(value.toFixed(2))

/** A bar square on the left, its right edge cut `cut` in at the bottom. */
function bar(x: number, y: number, w: number, h: number, cut: number, fill: string) {
  return `<path d="M${r(x)} ${r(y)}H${r(x + w)}L${r(x + w - cut)} ${r(y + h)}H${r(x)}Z" fill="${fill}"/>`
}

/** The ball, `size` across with its top-left at (x, y), in ink. */
function glyph(sport: Sport, x: number, y: number, size: number) {
  const { rotate, parts } = SPORTS[sport].glyph
  const drawn = parts.map(part => part.solid
    ? `<path d="${part.d}" fill="${LOGO_INK}"/>`
    : `<path d="${part.d}" fill="none" stroke="${LOGO_INK}" stroke-width="${GLYPH_STROKE}" stroke-linecap="round" stroke-linejoin="round"/>`)
  return `<g transform="translate(${r(x)} ${r(y)}) scale(${r(size / 100)})"><g${rotate ? ` transform="rotate(${rotate} 50 50)"` : ''}>${drawn.join('')}</g></g>`
}

/** The blacked-out amount, leaning with the italic type about its middle. */
function redaction(x: number, y: number, w: number, h: number) {
  const cx = r(x + w / 2)
  const cy = r(y + h / 2)
  return `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" fill="${LOGO_INK}" transform="translate(${cx} ${cy}) skewX(${LOCKUP.skew}) translate(${-cx} ${-cy})"/>`
}

/**
 * The lockup, measured as the app's `Logo` lays it out in CSS: each bar is the type's line (line-height 1) plus its
 * padding. Without its accent (`logo-mono.svg`), the bottom bar is white too.
 */
function lockup(sport: Sport): LogoArt {
  const measure = (fontSize: number) => {
    const s = fontSize / LOCKUP.type
    const top = textTile(font, LOCKUP.top, fontSize, 0, 0)
    const bottom = textTile(font, LOCKUP.bottom, fontSize, 0, 0)
    const height = fontSize + 2 * LOCKUP.padY * s
    const topWidth = (LOCKUP.padLeft + LOCKUP.padRight) * s + top.w
    const bottomWidth = (LOCKUP.padLeft + LOCKUP.ball + LOCKUP.inner * 2 + LOCKUP.redaction.w + LOCKUP.padRight) * s + bottom.w
    return { s, top, bottom, height, topWidth, bottomWidth }
  }
  return {
    label: `Undisclosed Fee ${SPORTS[sport].label}`,
    widthPerEm: Math.max(measure(1).topWidth, measure(1).bottomWidth),
    draw(fontSize, { shadow }) {
      const { s, top, bottom, height, topWidth, bottomWidth } = measure(fontSize)
      const line = LOCKUP.padY * s
      const y2 = height + LOCKUP.gap * s
      const ballX = LOCKUP.padLeft * s
      const textX = ballX + (LOCKUP.ball + LOCKUP.inner) * s
      const blockX = textX + bottom.w + LOCKUP.inner * s
      const body = [
        bar(0, 0, topWidth, height, LOCKUP.cut * s, LOGO_PAPER),
        `<path transform="translate(${r(LOCKUP.padLeft * s)} ${r(line)})" d="${top.d}" fill="${LOGO_INK}"/>`,
        bar(0, y2, bottomWidth, height, LOCKUP.cut * s, shadow ? SPORTS[sport].accent : LOGO_PAPER),
        glyph(sport, ballX, y2 + line + (fontSize - LOCKUP.ball * s) / 2, LOCKUP.ball * s),
        `<path transform="translate(${r(textX)} ${r(y2 + line)})" d="${bottom.d}" fill="${LOGO_INK}"/>`,
        redaction(blockX, y2 + line + (fontSize - LOCKUP.redaction.h * s) / 2, LOCKUP.redaction.w * s, LOCKUP.redaction.h * s),
      ]
      return { body: body.join(''), bounds: { x: 0, y: 0, w: Math.ceil(Math.max(topWidth, bottomWidth)), h: Math.ceil(y2 + height) } }
    },
  }
}

/**
 * The icon: the lockup without its words, on ink. Square and full-bleed (the phones round the corners). Where a mask
 * cuts round it, the bars shrink until their corners sit inside the safe circle.
 */
function icon(sport: Sport): IconArt {
  return ({ safeRadius, ground }) => {
    const blockH = ICON.top.h + ICON.gap + ICON.bottom.h
    const full = ICON_UNITS / ICON.units
    const fit = safeRadius === null ? full : (safeRadius * ICON_UNITS) / (Math.hypot(ICON.width, blockH) / 2)
    const u = Math.min(full, fit)
    const x = ICON_UNITS / 2 - (ICON.width * u) / 2
    const y = ICON_UNITS / 2 - (blockH * u) / 2
    const y2 = y + (ICON.top.h + ICON.gap) * u
    const ballX = x + ICON.bottom.padLeft * u
    return [
      ground ? `<rect width="${ICON_UNITS}" height="${ICON_UNITS}" fill="${ground}"/>` : '',
      bar(x, y, ICON.top.w * u, ICON.top.h * u, ICON.top.cut * u, LOGO_PAPER),
      bar(x, y2, ICON.bottom.w * u, ICON.bottom.h * u, ICON.bottom.cut * u, SPORTS[sport].accent),
      glyph(sport, ballX, y2 + ((ICON.bottom.h - ICON.ball) / 2) * u, ICON.ball * u),
      redaction(ballX + (ICON.ball + ICON.inner) * u, y2 + ((ICON.bottom.h - ICON.redaction.h) / 2) * u, ICON.redaction.w * u, ICON.redaction.h * u),
    ].join('')
  }
}

export interface EditionBrand {
  sport: Sport
  /** The app's name and launch screen colour, from its `app.meta.ts`. */
  name: string
  backgroundColor: string
  /** The edition's `app` folder (icons go to its `public/` and native projects) and its `brand` folder. */
  appDir: string
  brandDir: string
}

/** Draws everything and returns the files written. */
export async function buildEditionBrand({ sport, name, backgroundColor, appDir, brandDir }: EditionBrand) {
  return buildBrand({
    appDir,
    brandDir,
    name,
    icon: icon(sport),
    iconGround: LOGO_INK,
    logo: lockup(sport),
    // The lockup is built for the dark ground, so the previews and the launch screen are ink too.
    banner: { ground: LOGO_INK, share: 0.6 },
    splash: { ground: backgroundColor },
  })
}
