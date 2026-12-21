/**
 * Muddle Club's artwork. `pnpm --filter @ld/app-roomsnug brand:build` draws every logo, icon, favicon and store image
 * from it with `tooling/brand`. The measures are the logo spec's, the same ones the app's `Logo` draws in CSS. See
 * README.md for what each file is for. (The folder and packages keep the app's first name, `roomsnug`.)
 */
import type { Box, IconArt, LogoArt } from '../../../tooling/brand/index'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildBrand, ICON_UNITS, placeholderFont, svgDocument, textTile, turnedBounds } from '../../../tooling/brand/index'
import { appMeta } from '../app/app.meta'

const here = path.dirname(fileURLToPath(import.meta.url))

/** The top tile and its letters never change; only the bottom tile follows a theme. */
const COLOUR = {
  ink: '#161616',
  white: '#FFFFFF',
  orange: '#F26B3A',
  christmas: '#D7262B',
  sky: '#9ED8EC',
}

/** Shares of the font size (em). */
const TOP = { padY: 0.17, padX: 0.29, degrees: -4 }
const BOTTOM = { padY: 0.11, padX: 0.26, border: 0.07, left: 1.6, up: 0.14, degrees: 3 }
/** The second d of "muddle". */
const LEAN = { gap: 0.08, degrees: -8, lift: 0.05 }

// Archivo Black, the same face as the app's display font.
const font = placeholderFont()
const [topWord, bottomWord] = appMeta.name.toLowerCase().split(' ') as [string, string]
const split = topWord.indexOf('dd') + 1
const advance = (text: string, size: number) => textTile(font, text, size, 0, 0).w
const r = (value: number) => Number(value.toFixed(2))

/** A word's outline with its pen at (x, y), the top-left of its line box. */
const word = (text: string, size: number, x: number, y: number, fill: string) =>
  `<path transform="translate(0 ${r(y)})" d="${textTile(font, text, size, 0, x).d}" fill="${fill}"/>`

/** The leaning d, its line box at (x, y): turned about the middle of its foot, then lifted. */
function leaningD(size: number, x: number, y: number, fill: string) {
  const cx = r(x + advance('d', size) / 2)
  const cy = r(y + size)
  return `<g transform="translate(${cx} ${cy}) rotate(${LEAN.degrees}) translate(0 ${r(-LEAN.lift * size)}) translate(${-cx} ${-cy})">${word('d', size, x, y, fill)}</g>`
}

/** "mud", the leaning d and "le", set as the app sets them: three runs of text, so no kerning across them. */
function topLetters(size: number, x: number, y: number, fill: string) {
  const before = topWord.slice(0, split)
  const leanAt = x + advance(before, size) + LEAN.gap * size
  return word(before, size, x, y, fill) + leaningD(size, leanAt, y, fill) + word(topWord.slice(split + 1), size, leanAt + advance('d', size), y, fill)
}

function measure(size: number) {
  const topW = (2 * TOP.padX + LEAN.gap) * size + advance(topWord.slice(0, split), size) + advance('d', size) + advance(topWord.slice(split + 1), size)
  const topH = (1 + 2 * TOP.padY) * size
  const border = BOTTOM.border * size
  const bottom = {
    x: BOTTOM.left * size,
    y: topH - BOTTOM.up * size,
    w: advance(bottomWord, size) + 2 * BOTTOM.padX * size + 2 * border,
    h: (1 + 2 * BOTTOM.padY) * size + 2 * border,
  }
  return { top: { x: 0, y: 0, w: topW, h: topH }, bottom, border }
}

const turned = (box: Box, degrees: number) => turnedBounds([box], box.x + box.w / 2, box.y + box.h / 2, degrees)
const turn = (box: Box, degrees: number) => `rotate(${degrees} ${r(box.x + box.w / 2)} ${r(box.y + box.h / 2)})`
const rect = (box: Box, fill: string) => `<rect x="${r(box.x)}" y="${r(box.y)}" width="${r(box.w)}" height="${r(box.h)}" fill="${fill}"/>`

/**
 * The two tiles. `accent` fills the bottom one inside its ink border; with none (`logo-mono.svg`) both tiles are ink
 * and every letter white.
 */
function logoArt(accent: string, onAccent: string): LogoArt {
  return {
    label: appMeta.name,
    widthPerEm: Math.max(measure(1).top.w, measure(1).bottom.x + measure(1).bottom.w),
    draw(size, { shadow: colour }) {
      const { top, bottom, border } = measure(size)
      const inner = { x: bottom.x + border, y: bottom.y + border, w: bottom.w - 2 * border, h: bottom.h - 2 * border }
      const body = [
        `<g transform="${turn(top, TOP.degrees)}">${rect(top, COLOUR.ink)}${topLetters(size, TOP.padX * size, TOP.padY * size, COLOUR.white)}</g>`,
        `<g transform="${turn(bottom, BOTTOM.degrees)}">${rect(bottom, COLOUR.ink)}${colour ? rect(inner, accent) : ''}${word(bottomWord, size, inner.x + BOTTOM.padX * size, inner.y + BOTTOM.padY * size, colour ? onAccent : COLOUR.white)}</g>`,
      ].join('')
      const boxes = [turned(top, TOP.degrees), turned(bottom, BOTTOM.degrees)]
      const x = Math.min(...boxes.map(box => box.x))
      const y = Math.min(...boxes.map(box => box.y))
      return { body, bounds: { x, y, w: Math.max(...boxes.map(box => box.x + box.w)) - x, h: Math.max(...boxes.map(box => box.y + box.h)) - y } }
    },
  }
}

/** The icon: the leaning dd pair. Measured at a font size of 100, where its middle is at (69.45, 47.75). */
const PAIR = { size: 100, cx: 69.45, cy: 47.75, w: 131.7, h: 73.7, scale: 4 }

const icon: IconArt = ({ safeRadius, ground }) => {
  const fit = safeRadius === null ? PAIR.scale : (safeRadius * ICON_UNITS) / (Math.hypot(PAIR.w, PAIR.h) / 2)
  const scale = Math.min(PAIR.scale, fit)
  // Ink on orange; white on the Christmas red, where ink is hard to read.
  const fill = ground === COLOUR.christmas ? COLOUR.white : COLOUR.ink
  const letters = word('d', PAIR.size, 0, 0, fill) + leaningD(PAIR.size, advance('d', PAIR.size) + LEAN.gap * PAIR.size, 0, fill)
  return `${ground ? `<rect width="${ICON_UNITS}" height="${ICON_UNITS}" fill="${ground}"/>` : ''
  }<g transform="translate(${ICON_UNITS / 2} ${ICON_UNITS / 2}) scale(${r(scale)}) translate(${-PAIR.cx} ${-PAIR.cy})">${letters}</g>`
}

const written = await buildBrand({
  appDir: path.resolve(here, '../app'),
  brandDir: here,
  name: appMeta.name,
  icon,
  iconGround: COLOUR.orange,
  logo: logoArt(COLOUR.orange, COLOUR.ink),
  banner: { ground: COLOUR.sky, share: 0.59 },
  // The app's own background, which the web view fades in from.
  splash: { ground: appMeta.backgroundColor },
  alternateIcons: [{ id: 'christmas', ground: COLOUR.christmas }],
})

// The Christmas logo: a red bottom tile with white letters, and no emblem (the app adds that itself).
const christmas = logoArt(COLOUR.christmas, COLOUR.white).draw(58, { shadow: true })
writeFileSync(path.join(here, 'logo-christmas.svg'), svgDocument(christmas.bounds, christmas.body, appMeta.name))
console.log(`Wrote ${written.length + 1} brand files.`)
