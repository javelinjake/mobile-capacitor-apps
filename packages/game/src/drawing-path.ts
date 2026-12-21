import { getStroke } from 'perfect-freehand'

/** One pen stroke on a drawing grid: where it went, in what colour, how wide. */
export interface DrawnStroke {
  /** `[x, y]` pairs on the grid (not pixels), in the order drawn. */
  points: readonly (readonly [number, number])[]
  /** Any CSS colour. */
  color: string
  /** Width on the grid. */
  width: number
}

/** The outline of a stroke as an SVG path, to fill. A single point is a dot. Empty for no points. */
export function strokePath(points: DrawnStroke['points'], width: number): string {
  if (points.length === 0)
    return ''
  const outline = getStroke(points.map(([x, y]) => [x, y]), { size: width, thinning: 0, smoothing: 0.6, streamline: 0.4, simulatePressure: false })
  if (outline.length === 0)
    return ''
  const round = (value: number) => Math.round(value * 10) / 10
  return `${outline.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${round(x)} ${round(y)}`).join('')}Z`
}

/** A pointer position inside an element, as a point on the grid, kept inside it. */
export function toGridPoint(
  client: { x: number, y: number },
  box: { left: number, top: number, width: number, height: number },
  grid: { width: number, height: number },
): [number, number] {
  const x = box.width > 0 ? ((client.x - box.left) / box.width) * grid.width : 0
  const y = box.height > 0 ? ((client.y - box.top) / box.height) * grid.height : 0
  return [Math.round(Math.min(grid.width, Math.max(0, x))), Math.round(Math.min(grid.height, Math.max(0, y)))]
}
