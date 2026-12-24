import type { MadeDay } from '../src'
import { cornersOf, kindFor } from '@ld/one-lap-core'

const ACROSS = 7
const CELL = { width: 200, height: 236 }
const MAP = 180

/** Every map of a season on one sheet, a row to a week, to look at before any of them is raced. */
export function contactSheet(title: string, tracks: MadeDay[]): string {
  const height = Math.ceil(tracks.length / ACROSS) * CELL.height + 60
  const cells = tracks.map((track, i) => {
    const { feel, kind } = kindFor(track.day)
    const scale = MAP / kind.field
    const points = track.points.filter((_, at) => at % 4 === 0).map(([x, y]) => `${(x * scale).toFixed(1)} ${(y * scale).toFixed(1)}`)
    const path = `M${points.join('L')}Z`
    return `<g transform="translate(${10 + (i % ACROSS) * CELL.width} ${50 + Math.floor(i / ACROSS) * CELL.height})">`
      + `<rect width="${MAP + 10}" height="${MAP + 10}" rx="10" fill="#FF6A13"/>`
      + `<g transform="translate(5 5)"><path d="${path}" fill="none" stroke="#fff" stroke-width="10"/><path d="${path}" fill="none" stroke="#14323C" stroke-width="6"/>`
      + `<circle cx="${track.points[0]![0] * scale}" cy="${track.points[0]![1] * scale}" r="5" fill="#FFD84A"/></g>`
      + `<text y="${MAP + 26}" font-size="15" font-weight="700">${track.name}</text>`
      + `<text y="${MAP + 42}" font-size="12">${track.day.slice(5)} ${feel}, ${cornersOf(track).length} corners</text></g>`
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ACROSS * CELL.width + 10} ${height}" font-family="sans-serif" fill="#14323C">`
    + `<rect width="100%" height="100%" fill="#FFF3E8"/><text x="10" y="32" font-size="24" font-weight="700">${title}</text>${cells.join('\n')}</svg>\n`
}
